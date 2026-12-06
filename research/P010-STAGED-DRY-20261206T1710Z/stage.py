"""P009 staged offline runner: fit, read-only diagnostics, calibrate. No ID/OOD command."""
import argparse,csv,gzip,hashlib,json,resource,time
from fractions import Fraction as F
from pathlib import Path
import numpy as np
from source_sim import Tape,Rule
from rl import Agent,episode,SOFT,SHAPE
from actor import Actor,batch
from mix_exact import points_from_counts,calibrate,apply_frozen

HERE=Path(__file__).resolve().parent
PLAN=json.loads((HERE/"plan.json").read_text())
MODES=tuple(PLAN["training_episodes_per_batch_by_arm"])
SEEDS=tuple(PLAN["training_seed_ids"])
ID=tuple(PLAN["regimes"]["id"])
B,T=PLAN["hard_budget_ticks"],PLAN["horizon"]
R={k:tuple(v) for k,v in PLAN["rates"].items()}
RULES=dict(zip(PLAN["rule_library"],(Rule("never"),Rule("belief",.8),
    Rule("belief",.8,.5),Rule("alarm"),Rule("belief",0)),strict=True))
SRC=("stage.py","rl.py","actor.py","source_sim.py","mix_exact.py","plan.json","tuning-summary.json")

def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def dumps(a): return json.dumps(a,sort_keys=True,indent=2)+"\n"
def write(p,a): p.write_text(dumps(a))
def source():
    if digest(HERE/"tuning-summary.json")!=PLAN["tuning_summary_sha256"]:
        raise ValueError("tuning summary hash")
    if json.loads((HERE/"tuning-summary.json").read_text())["selected"]!=PLAN["selected"]:
        raise ValueError("selected mismatch")
    return {n:digest(HERE/n) for n in SRC}
def seal(out,stage,dry,files,upstream=None):
    s={"stage":stage,"dry":dry,"source":source(),"artifacts":{f:digest(out/f) for f in files},"upstream":upstream}
    write(out/"seal.json",s)
def open_seal(out,stage,dry,expected):
    if not expected or digest(out/"seal.json")!=expected: raise ValueError("seal digest")
    s=json.loads((out/"seal.json").read_text())
    if s["stage"]!=stage or s["dry"] is not dry or s["source"]!=source():
        raise ValueError("stage, mode or source")
    if any(digest(out/f)!=h for f,h in s["artifacts"].items()): raise ValueError("artifact hash")
    return s
def choices(dry): return SEEDS[:2] if dry else SEEDS

class Bank:
    def __init__(self,phase,dry):
        self.phase,self.dry=phase,dry
        self.keys={}
    def rng(self,split,block,env,ch,seed=None):
        if split not in {"fit":("train","dual_probe","learning_diagnostic"),"cal":("calibration",)}[self.phase] or env not in ID:
            raise PermissionError("partition forbidden")
        a=PLAN["partitions"][split]
        expected=seed in choices(self.dry) if split in ("train","dual_probe") or ch=="actor-action" else seed is None
        if not expected or not 0<=block<a["blocks"]: raise ValueError("key scope")
        if ch not in {"initial","alarm","transition","duration","actor-init","actor-action","q-explore"}:
            raise ValueError("unknown channel")
        domain=("p010-dry-no-registration:" if self.dry else "")+a["domain"]
        token=hashlib.sha256(json.dumps([domain,block,env,ch,seed],separators=(",",":")).encode()).hexdigest()
        self.keys.setdefault(split,set()).add(token)
        return np.random.default_rng(int(token,16))
    def tape(self,split,block,env,n,seed=None):
        vals=[self.rng(split,block,env,ch,seed).random(sh) for ch,sh in zip(
            ("initial","alarm","transition","duration"),((n,),)+( (T,n),)*3,strict=True)]
        for a in vals:a.flags.writeable=False
        return Tape(*vals)
    def dump(self,out):
        vs=list(self.keys.values())
        if any(a&b for i,a in enumerate(vs) for b in vs[:i]): raise ValueError("key overlap")
        write(out/"keys.json",{k:sorted(v) for k,v in self.keys.items()})

class Ledger:
    def __init__(self):
        self.rows=[]
        self.raw=bytearray()
        self.ns=[]
    def call(self,split,name,seed,env,block,tape,f,detail=False,checkpoint=None):
        t=time.perf_counter_ns()
        ans=f()
        self.ns.append(time.perf_counter_ns()-t)
        arr=ans[0] if isinstance(ans,tuple) else ans
        n=tape.alarm.shape[1]
        if arr.shape!=(n,8 if detail else 3) or np.any(arr<0) or np.any(arr[:,0]>T) or np.any(arr[:,1]>B):
            raise AssertionError("output contract")
        if detail and (np.any(arr[:,6]+arr[:,7]!=T) or np.any(arr[:,4]>arr[:,6]) or np.any(arr[:,5]>arr[:,7]) or np.any(arr[:,3]>arr[:,2])):
            raise ValueError("confusion denominators")
        data=arr.astype(np.uint8).tobytes()
        self.rows.append({"partition":split,"model":name,"seed":seed,"env":env,"block":block,"n":n,
            "columns":arr.shape[1],"offset":len(self.raw),"checkpoint":checkpoint,
            "sums":list(map(int,arr.sum(axis=0)))})
        self.raw.extend(data)
        return ans
    def dump(self,out):
        write(out/"events.json",self.rows)
        (out/"raw.gz").write_bytes(gzip.compress(self.raw,mtime=0))
        with (out/"timing.csv").open("w",newline="") as f:
            cw=csv.writer(f);cw.writerow(("event","elapsed_ns"))
            cw.writerows(enumerate(self.ns))
        write(out/"resources.json",{"ru_maxrss_kib":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
             "rollout_seconds":sum(self.ns)/1e9})
    def totals(self):
        x={}
        for z in self.rows:x[z["partition"]]=x.get(z["partition"],0)+z["n"]
        return x

def choose_eval(m,bank,split,env,block,tape,seed,detail):
    if isinstance(m,Actor):
        uniforms=bank.rng(split,block,env,"actor-action",seed).random(tape.alarm.shape)
        return batch(tape,R[env],m,uniforms,detail=detail)
    return episode(tape,R[env],m,detail=detail)
def fit(out,dry):
    source()
    out.mkdir(exist_ok=False)
    book=Ledger(); bank=Bank("fit",dry)
    nb=3 if dry else PLAN["training_batches"]
    cps=(1,2,3) if dry else tuple(PLAN["partitions"]["learning_diagnostic"]["checkpoints"])
    models={}
    stream=bytearray()
    for name in MODES:
        param=PLAN["selected"][name]
        learn,probe=(12,8 if name=="greedy_probe_q" else 0) if dry else PLAN["training_episodes_per_batch_by_arm"][name]
        for seed in choices(dry):
            m=Actor.make(bank.rng("train",0,ID[0],"actor-init",seed)) if name=="shielded_actor" else Agent.make("adaptive" if probe else "fixed")
            baseline=np.zeros(T)
            if name=="fixed_q": m.dual=param
            for b in range(nb):
                env=ID[b%len(ID)]
                t=bank.tape("train",b,env,learn,seed)
                if probe:
                    p=bank.tape("dual_probe",b,env,probe,seed)
                    prior=m.q.copy()
                    diag=book.call("dual_probe",name,seed,env,b,p,lambda:episode(p,R[env],m))
                    if not np.array_equal(m.q,prior): raise ValueError("probe mutated Q")
                if name=="shielded_actor":
                    u=bank.rng("train",b,env,"actor-action",seed).random((T,learn))
                    _,baseline,_=book.call("train",name,seed,env,b,t,lambda:batch(t,R[env],m,u,baseline,lr=param))
                else:
                    rng=bank.rng("train",b,env,"q-explore",seed)
                    eps=max(.1,.65-.55*b/max(1,nb-1))
                    book.call("train",name,seed,env,b,t,lambda:episode(t,R[env],m,rng=rng,epsilon=eps))
                    if probe:m.dual=float(np.clip(m.dual+param*(diag[:,1].mean()-SOFT),0,8))
                if b+1 in cps:
                    split="learning_diagnostic"
                    for k,v in enumerate(ID):
                        dd=bank.tape(split,k,v,8 if dry else PLAN["partitions"][split]["paths_per_block"])
                        book.call(split,name,seed,v,k,dd,lambda:choose_eval(m,bank,split,v,k,dd,seed,True),True,b+1)
            arr=m.theta if name=="shielded_actor" else m.q
            if not np.isfinite(arr).all(): raise ValueError("model nonfinite")
            model_bytes=arr.astype("<f8").tobytes()
            models[f"{name}:{seed}"]={"offset":len(stream),"length":len(model_bytes),
                       "shape":list(arr.shape),"price":getattr(m,"dual",None)}
            stream.extend(model_bytes)
    t=book.totals()
    expected=(3*2*3*12+2*3*8 if dry else 276480)
    if t["train"]+t["dual_probe"]!=expected: raise ValueError("training count")
    (out/"models.gz").write_bytes(gzip.compress(stream,mtime=0))
    write(out/"models.json",models)
    book.dump(out);bank.dump(out)
    write(out/"summary.json",{"dry":dry,"models":len(models),"counts":t})
    seal(out,"fit",dry,("models.gz","models.json","events.json","raw.gz","keys.json","summary.json"))
def read_models(out):
    xs=gzip.decompress((out/"models.gz").read_bytes())
    meta=json.loads((out/"models.json").read_text())
    models={}
    for ref,z in meta.items():
        name,seed=ref.split(":")
        a=np.frombuffer(xs[z["offset"]:z["offset"]+z["length"]],dtype="<f8").reshape(z["shape"]).copy()
        if name=="shielded_actor" and a.shape==(8,): o=Actor(a)
        elif name in ("fixed_q","greedy_probe_q") and a.shape==SHAPE: o=Agent(a,"fixed" if name=="fixed_q" else "adaptive",z["price"])
        else: raise ValueError("shape or name")
        models[name,int(seed)]=o
    return models

def cal(out,fitdir,token,dry):
    open_seal(fitdir,"fit",dry,token)
    out.mkdir(exist_ok=False)
    models=read_models(fitdir)
    if set(models)!={(m,s) for m in MODES for s in choices(dry)}: raise ValueError("missing model")
    book=Ledger();bank=Bank("cal",dry)
    ids={f"{m}:{s}":0 for m,s in models}
    rr={k:[0,0,0] for k in RULES}
    split="calibration";cfg=PLAN["partitions"][split]
    n=16 if dry else cfg["paths_per_block"];blocks=2 if dry else cfg["blocks"]
    for env in ID:
        for i in range(blocks):
            tape=bank.tape(split,i,env,n)
            for label,r in RULES.items():
                x=book.call(split,label,None,env,i,tape,lambda:episode(tape,R[env],r,detail=True),True)
                rr[label][0]+=len(x);rr[label][1]+=int(x[:,1].sum());rr[label][2]+=int(x[:,0].sum())
            for (m,s),o in models.items():
                x=book.call(split,m,s,env,i,tape,lambda:choose_eval(o,bank,split,env,i,tape,s,True),True)
                ids[f"{m}:{s}"]+=int(x[:,1].sum())
    total=n*blocks*len(ID)
    points=points_from_counts(tuple(RULES),rr)
    matches={}
    for key,v in ids.items():
        match=calibrate("calibration",points,F(v,total))
        if match is None:matches[key]=None;continue
        if apply_frozen(match,points).down!=F(v,total): raise ValueError("calibration not exact")
        matches[key]={k:str(w) if isinstance(w,F) else w for k,w in match.__dict__.items()}
    if book.totals()[split]!=(len(models)+len(RULES))*total:raise ValueError("calibration count")
    book.dump(out);bank.dump(out)
    fitkeys=json.loads((fitdir/"keys.json").read_text())
    if any(set(x)&bank.keys[split] for x in fitkeys.values()): raise ValueError("fit-cal overlap")
    write(out/"weights.json",matches)
    write(out/"summary.json",{"dry":dry,"counts":book.totals(),"models":len(models),"matches":sum(x is not None for x in matches.values())})
    seal(out,"cal",dry,("weights.json","events.json","raw.gz","keys.json","summary.json"),token)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("phase",choices=("fit","cal"))
    p.add_argument("mode",choices=("dry","formal"))
    p.add_argument("out",type=Path)
    p.add_argument("--fitdir",type=Path)
    p.add_argument("--fit-token")
    a=p.parse_args()
    if a.phase=="fit":fit(a.out,a.mode=="dry")
    else:cal(a.out,a.fitdir,a.fit_token,a.mode=="dry")
if __name__=="__main__": main()
