"""Generate and score only the registered offline ID/OOD batteries after both seals verify."""
import argparse,csv,gzip,hashlib,json,time,resource
from fractions import Fraction as F
from pathlib import Path
import numpy as np
from stage import PLAN,ID,MODES,B,T,R,RULES,open_seal,digest,read_models,HERE,choices,write
from source_sim import Tape
from rl import episode
from actor import Actor,batch

SOURCES=("evaluate.py","analyze.py","frozen-inputs.json","plan.json")
PARTS={"id":ID,"ood":tuple(PLAN["regimes"]["ood"])}
class EvalBank:
    def __init__(self,split,dry):
        if split not in PARTS:raise PermissionError("not a test split")
        self.split,self.dry=split,dry
        self.keys=set()
    def rng(self,block,env,channel,seed=None):
        if env not in PARTS[self.split] or type(block) is not int or not 0<=block<PLAN["partitions"][self.split]["blocks"]:
            raise PermissionError("regime or block")
        if channel=="actor-action":
            if seed not in choices(self.dry):raise PermissionError("behavior seed")
        elif channel not in ("initial","alarm","transition","duration") or seed is not None:
            raise PermissionError("external path may not depend on model")
        domain=("p012-dry-never-formal:" if self.dry else "")+PLAN["partitions"][self.split]["domain"]
        h=hashlib.sha256(json.dumps([domain,block,env,channel,seed],separators=(",",":")).encode()).hexdigest()
        self.keys.add(h)
        return np.random.default_rng(int(h,16))
    def tape(self,block,env,n):
        xs=[self.rng(block,env,k).random(shape) for k,shape in zip(
             ("initial","alarm","transition","duration"),((n,),)+( (T,n),)*3,strict=True)]
        for x in xs:x.flags.writeable=False
        return Tape(*xs)

def verified(f,c,tf,tc,dry,tuning_keys):
    lock=json.loads((HERE/"frozen-inputs.json").read_text())
    if not dry and (tf!=lock["fit"] or tc!=lock["cal"]):raise ValueError("non-precommitted input seal")
    open_seal(f,"fit",dry,tf)
    if open_seal(c,"cal",dry,tc)["upstream"]!=tf:raise ValueError("wrong fit parent")
    old=[set(x) for p in (f,c) for x in json.loads((p/"keys.json").read_text()).values()]
    if not dry:
        if tuning_keys is None or digest(tuning_keys)!=lock["tuning_keys_sha256"]:
            raise ValueError("missing or changed tuning keys")
        old.extend(set(x) for x in json.loads(tuning_keys.read_text()).values())
    if any(a&b for i,a in enumerate(old) for b in old[:i]):raise ValueError("prior key overlap")
    models=read_models(f)
    if set(models)!={(m,s) for m in MODES for s in choices(dry)}:
        raise ValueError("model set")
    weights=json.loads((c/"weights.json").read_text())
    if set(weights)!={f"{m}:{s}" for m,s in models}:raise ValueError("weight set")
    for z in weights.values():
        if z is None:continue
        if z["left"] not in RULES or z["right"] not in RULES or not 0<=F(z["right_weight"])<=1:
            raise ValueError("bad weights")
    return models,weights,old

def score(out,f,c,tf,tc,dry,tuning_keys=None):
    models,weights,old=verified(f,c,tf,tc,dry,tuning_keys)
    out.mkdir(exist_ok=False)
    rows=[];fail=None;banks={};sealed={}
    (out/"weights.json").write_bytes((c/"weights.json").read_bytes())
    started=time.perf_counter()
    try:
        for split,envs in PARTS.items():
            bank=banks[split]=EvalBank(split,dry)
            cfg=PLAN["partitions"][split]
            n=16 if dry else cfg["paths_per_block"]
            nb=2 if dry else cfg["blocks"]
            offset=0
            with gzip.GzipFile(out/(split+".raw.gz"),"wb",mtime=0) as tape_file:
                for env in envs:
                    for b in range(nb):
                        tape=bank.tape(b,env,n)
                        for (m,s),o in [*(( (k,None),v) for k,v in RULES.items()),*models.items()]:
                            if isinstance(o,Actor):
                                u=bank.rng(b,env,"actor-action",s).random(tape.alarm.shape)
                                x=batch(tape,R[env],o,u,detail=True)
                            else:x=episode(tape,R[env],o,detail=True)
                            if x.shape!=(n,8) or np.any(x<0) or np.any(x>100) or np.any(x[:,6]+x[:,7]!=T) or np.any(x[:,4]>x[:,6]) or np.any(x[:,5]>x[:,7]) or np.any(x[:,3]>x[:,2]):
                                raise ValueError("invalid detailed row")
                            raw=x.astype(np.uint8).tobytes()
                            tape_file.write(raw)
                            rows.append({"split":split,"env":env,"block":b,"method":m,"seed":s,
                                         "n":n,"offset":offset,"sums":list(map(int,x.sum(axis=0)))})
                            offset+=len(raw)
                if offset!=8*n*nb*len(envs)*(len(models)+len(RULES)):raise ValueError("episode count")
            if any(bank.keys&x for x in old):raise ValueError("test overlaps another split")
            old.append(bank.keys)
            sealed[split]=digest(out/(split+".raw.gz"))
    except Exception as e:
        fail={"type":type(e).__name__,"message":str(e),"completed_batches":len(rows)}
        raise
    finally:
        write(out/"events.json",rows)
        write(out/"keys.json",{k:sorted(v.keys) for k,v in banks.items()})
        write(out/"resources.json",{"wall_seconds":time.perf_counter()-started,"peak_rss_kib":resource.getrusage(resource.RUSAGE_SELF).ru_maxrss})
        if fail:write(out/"FAILED.json",fail)
    write(out/"seal.json",{"fit":tf,"cal":tc,"dry":dry,"sources":{x:digest(HERE/x) for x in SOURCES},
                           "artifacts":{**{f"{k}.raw.gz":v for k,v in sealed.items()},
                                        **{n:digest(out/n) for n in ("keys.json","events.json","weights.json")}}})

def main():
    p=argparse.ArgumentParser()
    p.add_argument("mode",choices=("dry","formal"))
    p.add_argument("out",type=Path);p.add_argument("fit",type=Path);p.add_argument("cal",type=Path)
    p.add_argument("fit_token");p.add_argument("cal_token")
    p.add_argument("--tuning-keys",type=Path);a=p.parse_args()
    score(a.out,a.fit,a.cal,a.fit_token,a.cal_token,a.mode=="dry",a.tuning_keys)
if __name__=="__main__":main()
