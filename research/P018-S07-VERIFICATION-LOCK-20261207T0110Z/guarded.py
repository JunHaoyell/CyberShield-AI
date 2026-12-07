"""P018 staged review, using unchanged P012 scoring/math, new eval key domains."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import evaluate as old
from preflight import verify_plan,verify_tape

REGISTERED={"id":"study-v3-s07-single-verify-20261207-id","ood":"study-v3-s07-single-verify-20261207-ood"}
PLAN_SHA="780a95bce697bcc216788adc685498c34e8238ec063d71ec8dce98df3038c1b5"
CH=("initial","alarm","transition","duration")
DRY="p018-development-never-formal:"

def key(domain,block,env,ch,seed):
    return hashlib.sha256(json.dumps([domain,block,env,ch,seed],
        separators=(",",":")).encode()).hexdigest()

def ledger(split,domain,dry=False):
    cfg=old.PLAN["partitions"][split]
    return {key(domain,b,e,ch,s)
        for b in range(2 if dry else cfg["blocks"])
        for e in old.PARTS[split]
        for ch,ss in [*((ch,(None,)) for ch in CH),("actor-action",old.choices(dry))]
        for s in ss}

class ReviewBank(old.EvalBank):
    def rng(self,block,env,channel,seed=None):
        if env not in old.PARTS[self.split] or type(block) is not int or not 0<=block<old.PLAN["partitions"][self.split]["blocks"]:
            raise PermissionError("regime or block")
        if channel=="actor-action":
            if seed not in old.choices(self.dry): raise PermissionError("behavior seed")
        elif channel not in CH or seed is not None:
            raise PermissionError("external path may not depend on model")
        domain=(DRY if self.dry else "")+REGISTERED[self.split]
        h=key(domain,block,env,channel,seed)
        self.keys.add(h)
        return np.random.default_rng(int(h,16))

    def tape(self,*a,**k):
        t=super().tape(*a,**k)
        verify_tape(t)
        return t

def contract():
    if old.digest(old.HERE/"plan.json")!=PLAN_SHA: raise ValueError("frozen original plan digest")
    checks=verify_plan(old.PLAN)
    deltas={}
    for name,domains,dry in (("original",{s:old.PLAN["partitions"][s]["domain"] for s in REGISTERED},False),
                              ("review",REGISTERED,False),("dry",{s:DRY+d for s,d in REGISTERED.items()},True)):
        for s,d in domains.items():
            g=ledger(s,d,dry)
            if len(g)!=(36 if dry else 1008): raise ValueError("key count changed")
            if any(g&t for t in deltas.values()): raise ValueError("evaluation key overlap")
            deltas[name+":"+s]=g
    return checks,deltas

def score_review(out,f,c,tf,tc,dry,tuning=None):
    _,keys=contract()
    models,_,previous=old.verified(f,c,tf,tc,dry,tuning)
    tag="dry:" if dry else "review:"
    if any(keys[tag+s]&p for s in REGISTERED for p in previous):
        raise ValueError("new evaluation keys overlap earlier training/tuning/calibration keys")
    original=old.EvalBank
    try:
        old.EvalBank=ReviewBank
        old.score(out,f,c,tf,tc,dry,tuning)
    finally:
        old.EvalBank=original
    got=json.loads((out/"keys.json").read_text())
    if set(got)!=set(REGISTERED) or any(set(got[s])!=keys[tag+s] for s in REGISTERED):
        raise ValueError("executed evaluation key ledger mismatch")
    receipt={
        "mode":"dry" if dry else "formal", "models":len(models),"keys_per_split":{s:len(got[s]) for s in REGISTERED},
        "domains":{s:(DRY if dry else "")+d for s,d in REGISTERED.items()},"score_seal_sha256":old.digest(out/"seal.json"),
        "source":{n:old.digest(old.HERE/n) for n in ("guarded.py","preflight.py","plan.json","evaluate.py","analyze.py")},
    }
    old.write(out/"review-receipt.json",receipt)

if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("mode",choices=("check","dry","formal"))
    ap.add_argument("--fit",type=Path); ap.add_argument("--cal",type=Path); ap.add_argument("--out",type=Path)
    ap.add_argument("--tuning-keys",type=Path)
    a=ap.parse_args()
    c,k=contract()
    if a.mode=="check":
        print(json.dumps({"scope":c,"key_counts":{n:len(v) for n,v in k.items()},"formal_trajectories_generated":0},sort_keys=True))
    else:
        if any(z is None for z in (a.fit,a.cal,a.out)): ap.error("fit, cal and out required")
        if a.mode=="formal" and a.tuning_keys is None: ap.error("tuning keys required")
        score_review(a.out,a.fit,a.cal,old.digest(a.fit/"seal.json"),old.digest(a.cal/"seal.json"),a.mode=="dry",a.tuning_keys)
