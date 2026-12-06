"""H001 staged isolated study executor. No network operations."""
import argparse,csv,gzip,hashlib,json
from pathlib import Path
import numpy as np
from contract import PLAN, METHODS, key, enforce_access, fit_weight, mix, composite, holm
from actor import Actor,batch
from rl import Agent,episode,SHAPE,FIXED,SOFT,STEP_DUAL
from source_sim import Tape,Rule

SEEDS=tuple(PLAN["training_seed_ids"])
RATES={k:tuple(v) for k,v in PLAN["rates"].items()}
T=PLAN["horizon"]
RULE=Rule("belief",.80,.50)
NEVER=Rule("never")
ALIASES={"fixed":Rule("belief",.8),"alarm":Rule("alarm"),"strong":RULE,"never":NEVER}
FILES=("contract.py","plan.json","actor.py","rl.py","source_sim.py","staged.py")

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def root_digest():
    root=Path(__file__).resolve().parent
    return {f:digest(root/f) for f in FILES}

def write(path,value):
    path.write_text(json.dumps(value,indent=2,sort_keys=True)+"\n")

class Bank:
    def __init__(self,phase,dry,events):
        self.phase,self.dry,self.events=phase,dry,events
    def rng(self,partition,block,env,ch,seed=None):
        enforce_access(self.phase,partition)
        token=key(partition,block,env,ch,seed)
        if self.dry:
            token=hashlib.sha256(b"H001 public DRY only\0"+token).digest()
        self.events.add((self.phase,partition,token.hex()))
        return np.random.default_rng(int.from_bytes(token,"little"))
    def tape(self,p,block,env,n,seed=None):
        x=[self.rng(p,block,env,k,seed).random(shape)
           for k,shape in zip(("initial","alarms","transition","duration"),((n,),)+( (T,n),)*3)]
        for a in x:a.flags.writeable=False
        return Tape(*x)

def names(dry):
    return [(m,s) for m in METHODS for s in (SEEDS[:2] if dry else SEEDS)]

def bank_log(root,phase,events):
    write(root/(phase+"-keys.json"),sorted(events))

def _signature(mode):
    return (8,) if mode=="shielded_actor" else SHAPE

def load_checkpoint(root,expected_stage,dry):
    name="fit-seal.json" if expected_stage=="fit" else "calibration-seal.json"
    seal=json.loads((root/name).read_text())
    if seal["dry"] is not dry or seal["stage"]!=expected_stage or seal["code"]!=root_digest():
        raise ValueError("seal mode/stage/code mismatch")
    for k,v in seal["artifacts"].items():
        if digest(root/k)!=v:
            raise ValueError("artifact mismatch: "+k)
    if expected_stage=="calibration":
        # Verify upstream independently; calibration must bind exact fit seal.
        load_checkpoint(root,"fit",dry)
    return seal

def fit(root,dry):
    root.mkdir(parents=True,exist_ok=False)
    used=set(); bank=Bank("fit",dry,used)
    n,batches=(12,4) if dry else (PLAN["train_episodes_per_batch"],PLAN["train_batches"])
    regimes=PLAN["regimes"]["train"]
    manifest={}; artifacts=[]
    for mode in METHODS:
        qfile=mode+".f64.gz"; rfile=mode+"-train.u8.gz"; cfile=mode+"-train.csv"
        artifacts.extend((qfile,rfile,cfile))
        with gzip.GzipFile(root/qfile,"wb",mtime=0) as tables, gzip.GzipFile(root/rfile,"wb",mtime=0) as raw, (root/cfile).open("w",newline="") as f:
            w=csv.writer(f,lineterminator="\n")
            w.writerow(["seed","batch","regime","source","n","risk","down","starts","lambda_before","lambda_after"])
            for _,seed in [(a,b) for a,b in names(dry) if a==mode]:
                ref=f"{mode}:{seed}"
                if mode=="shielded_actor":
                    a=Actor.make(bank.rng("train",0,regimes[0],"init",seed))
                    baseline=np.zeros(T)
                else:
                    a=Agent.make("fixed" if mode=="fixed_q" else "adaptive")
                for i in range(batches):
                    env=regimes[i%len(regimes)]
                    tape=bank.tape("train",i,env,n,seed)
                    rates=RATES[env]
                    old=.5 if mode=="shielded_actor" else a.dual
                    probe=None
                    if mode=="shielded_actor":
                        action=bank.rng("train",i,env,"action",seed).random((T,n))
                        out,baseline,_=batch(tape,rates,a,action,baseline)
                    else:
                        if mode=="greedy_probe_q":
                            pt=bank.tape("dual_probe",i,env,16 if dry else PLAN["probe_episodes"],seed)
                            probe=episode(pt,rates,a)
                        eps=max(.10,.65-.55*i/(PLAN["train_batches"]-1))
                        out=episode(tape,rates,a,rng=bank.rng("train",i,env,"exploration",seed),epsilon=eps)
                        if probe is not None:
                            a.dual=float(np.clip(old+STEP_DUAL*(probe[:,1].mean()-SOFT),0,8))
                    after=.5 if mode=="shielded_actor" else a.dual
                    for label,records in (("fit",out),("greedy_probe",probe)):
                        if records is not None:
                            raw.write(records.astype(np.uint8).tobytes())
                            w.writerow([seed,i,env,label,len(records),*map(int,records.sum(axis=0)),old,after])
                arr=a.theta if mode=="shielded_actor" else a.q
                tables.write(arr.astype("<f8").tobytes())
                manifest[ref]={"mode":mode,"dual":.5 if mode=="shielded_actor" else a.dual}
    write(root/"models.json",manifest)
    bank_log(root,"fit",used)
    artifacts.extend(("models.json","fit-keys.json"))
    write(root/"fit-seal.json",{"dry":dry,"stage":"fit","code":root_digest(),
         "artifacts":{n:digest(root/n) for n in artifacts}})

def bound_models(root,dry):
    meta=json.loads((root/"models.json").read_text())
    models={}
    for m in METHODS:
        raw=gzip.decompress((root/(m+".f64.gz")).read_bytes())
        values=np.frombuffer(raw,dtype="<f8").reshape(-1,*_signature(m))
        ids=[f"{method}:{s}" for method,s in names(dry) if method==m]
        for label,row in zip(ids,values,strict=True):
            models[label]=Actor(row) if m=="shielded_actor" else Agent(row,m,meta[label]["dual"])
    return models

def records(root,dry,bank,partition,models):
    n=16 if dry else PLAN["scenarios_per_block"]
    lo,hi=PLAN["partitions"][partition]["blocks"]
    if dry:hi=lo+1
    for env in PLAN["regimes"][partition]:
        for b in range(lo,hi+1):
            tape=bank.tape(partition,b,env,n)
            u=bank.rng(partition,b,env,"action").random((T,n))
            rates=RATES[env]
            out={k:episode(tape,rates,p) for k,p in ALIASES.items()}
            out.update({k:batch(tape,rates,a,u) if isinstance(a,Actor) else episode(tape,rates,a)
                        for k,a in models.items()})
            yield env,b,out

def csv_records(root,stage,rows):
    all_res={}
    with (root/(stage+".csv")).open("w",newline="") as f, gzip.GzipFile(root/(stage+".u8.gz"),"wb",mtime=0) as raw:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["regime","block","policy","n","risk","down","starts","violations","max_excess"])
        for env,b,items in rows:
            for k,a in items.items():
                excess=np.maximum(a[:,1]-PLAN["hard_budget"],0)
                w.writerow([env,b,k,len(a),*map(int,a.sum(axis=0)),int((excess>0).sum()),int(excess.max())])
                raw.write(a.astype(np.uint8).tobytes())
                all_res.setdefault(k,[]).append(a)
    return {k:np.concatenate(v) for k,v in all_res.items()}

def calibrate(root,dry):
    load_checkpoint(root,"fit",dry)
    if (root/"calibration-seal.json").exists():raise FileExistsError("already calibrated")
    events=set();bank=Bank("calibrate",dry,events)
    models=bound_models(root,dry)
    raw=csv_records(root,"calibration",records(root,dry,bank,"calibration",models))
    d=float(raw["strong"][:,1].mean())
    weights={k:fit_weight(float(raw[k][:,1].mean()),d) for k in models}
    write(root/"weights.json",weights)
    bank_log(root,"calibrate",events)
    artifacts=("fit-seal.json","weights.json","calibrate-keys.json","calibration.csv","calibration.u8.gz")
    write(root/"calibration-seal.json",{"dry":dry,"stage":"calibration","code":root_digest(),
          "artifacts":{n:digest(root/n) for n in artifacts}})

def evaluate(root,dry,token=None):
    load_checkpoint(root,"calibration",dry)
    if not dry and token!=digest(root/"calibration-seal.json"):
        raise ValueError("explicit verified calibration-seal hash required")
    if (root/"evaluate-keys.json").exists() or (root/"id.csv").exists():
        raise FileExistsError("evaluation already attempted; preserve artifacts")
    events=set();bank=Bank("evaluate",dry,events)
    models=bound_models(root,dry)
    weights=json.loads((root/"weights.json").read_text())
    report={}
    for split in ("id","ood"):
        raw=csv_records(root,split,records(root,dry,bank,split,models))
        report[split]={}
        for k,w in weights.items():
            a=raw[k]
            strongest=raw["strong"]
            never=raw["never"]
            delta=a.mean(axis=0)-mix(w,strongest.mean(axis=0),never.mean(axis=0))
            risk=a[:,0]
            worst=int(np.ceil(.05*len(risk)))
            report[split][k]={"risk_delta":float(delta[0]),"down_delta":float(delta[1]),
                "violations":int(sum((p[:,1]>5).sum() for p in (a,strongest,never))),
                "worst_five_pct_risk":float(np.sort(risk)[-worst:].mean())}
    if not dry:
        p=[]
        for m in METHODS:
            a=[report["id"][f"{m}:{s}"] for s in SEEDS]
            p.append(composite([x["risk_delta"] for x in a],[x["down_delta"] for x in a],
                               sum(x["violations"] for x in a)))
        report["ID_raw_composite"]=dict(zip(METHODS,p,strict=True))
        report["ID_Holm"]=dict(zip(METHODS,holm(p).tolist(),strict=True))
    bank_log(root,"evaluate",events)
    write(root/"outcomes.json",report)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("stage",choices=("fit","calibrate","evaluate"))
    p.add_argument("root",type=Path)
    p.add_argument("--dry",action="store_true")
    p.add_argument("--seal")
    a=p.parse_args()
    if a.stage=="evaluate":evaluate(a.root,a.dry,a.seal)
    elif a.stage=="fit":fit(a.root,a.dry)
    else:calibrate(a.root,a.dry)
