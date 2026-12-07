"""Exploratory, offline simulated service-availability ablations. No formal battery."""
import argparse
import csv
import gzip
import hashlib
import json
from pathlib import Path
import numpy as np
from actor import Actor,batch,features,sigmoid
from rl import mask,posterior
from source_sim import Tape
from stage import open_seal,read_models,digest
from fractions import Fraction as F

T,B,N=100,5,128
FIT="e70b108a07d236e92233f815d874250c1ae4b7ae310d843c5e39e1d8423ae7f5"
DEV="study-v3-p020-dev-mechanism-only"
RATES={
    "dev_balanced":(.22,.77,.79,.19),
    "dev_perfect":(.22,.77,1,0),
    "dev_no_information":(.22,.77,.5,.5),
    "dev_false_positive":(.24,.81,.86,.68),
    "dev_false_negative":(.24,.81,.28,.12),
    "dev_high_hazard":(.45,.94,.67,.30),
}
VARIANTS={"full":(True,True),"no_belief":(True,False),"no_gate":(False,True),"no_both":(False,False)}
COLS=("risk","down","starts","low_state_starts","false_positive","false_negative","latent_low","latent_high")

def rng(env,channel,seed=None):
    token=hashlib.sha256(json.dumps([DEV,env,channel,seed],separators=(",",":")).encode()).hexdigest()
    return np.random.default_rng(int(token,16)), token

def probe(draws,rates,actor,u,use_gate=True,use_belief=True,budget=B):
    H,n=draws.alarm.shape
    p,q,tpr,fpr=rates
    x=draws.initial<.25
    left=np.zeros(n,dtype=int)
    spent=left.copy()
    extra=np.zeros((n,8),dtype=np.int64)
    prior=np.full(n,.25)
    for t in range(H):
        alarm=draws.alarm[t]<np.where(x,tpr,fpr)
        b=posterior(prior,alarm) if use_belief else np.full(n,.50)
        prob=sigmoid(features(b,alarm,t,H,spent,budget)@actor.theta)
        feasible=mask(t,H,spent,left,budget) if use_gate else left==0
        start=feasible&(u[t]<prob)
        risk=x&~start
        left=np.where(start,1+(draws.duration[t]>=.5),left)
        down=left>0
        for j,c in enumerate((risk,down,start,start&~x,alarm&~x,~alarm&x,~x,x)):
            extra[:,j]+=c
        spent+=down
        left=np.maximum(0,left-1)
        x=draws.transition[t]<np.where(x&~start,q,p)
        prior=np.where(start,.20,.20+.60*b)
    if use_gate and np.any(spent>budget):raise ValueError("hard constraint")
    if np.any(spent!=extra[:,1]) or np.any(extra<0) or np.any(extra>H) or np.any(extra[:,6]+extra[:,7]!=H):
        raise ValueError("metrics outside contract")
    return extra

def run(fit,out):
    open_seal(fit,"fit",False,FIT)
    models={s:a for (m,s),a in read_models(fit).items() if m=="shielded_actor"}
    if set(models)!=set(range(88001,88025)) or any(not isinstance(a,Actor) or not np.isfinite(a.theta).all() for a in models.values()):
        raise ValueError("actor cohort")
    out.mkdir()
    results=[]
    keys=set()
    path=("initial","alarm","transition","duration")
    with gzip.GzipFile(out/"episodes.u8.gz","wb",mtime=0) as pack:
        for env,rates in RATES.items():
            arrays=[]
            for k,sh in zip(path,((N,),)+((T,N),)*3,strict=True):
                r,key=rng(env,k)
                keys.add(key);a=r.random(sh);a.flags.writeable=False;arrays.append(a)
            tape=Tape(*arrays)
            for s,actor in models.items():
                r,key=rng(env,"actor-action",s);keys.add(key)
                u=r.random((T,N));u.flags.writeable=False
                frozen=batch(tape,rates,actor,u,detail=True)
                for tag,(gate,belief) in VARIANTS.items():
                    a=probe(tape,rates,actor,u,gate,belief)
                    if tag=="full":np.testing.assert_array_equal(a,frozen)
                    e=np.maximum(a[:,1]-B,0)
                    sums=list(map(int,a.sum(axis=0)))
                    pack.write(a.astype(np.uint8).tobytes())
                    results.append([env,s,tag,N,*sums,int(np.count_nonzero(e)),int(e.sum()),int(e.max())])
    historical=set().union(*(set(v) for v in json.loads((fit/"keys.json").read_text()).values()))
    if keys&historical or len(keys)!=6*(24+4):raise ValueError("dev key collision or missing key")
    (out/"keys.json").write_text(json.dumps(sorted(keys))+"\n")
    with (out/"blocks.csv").open("w",newline="") as f:
        w=csv.writer(f,lineterminator="\n");w.writerow(["env","seed","variant","n",*COLS,"violations","excess_total","max_excess"]);w.writerows(results)
    print(json.dumps({"source_fit":FIT,"domain":DEV,"blocks":len(results),"episodes":len(results)*N,
                      "paired_full_parity_rows":len(results)*N//len(VARIANTS),"distinct_dev_keys":len(keys)},sort_keys=True))

if __name__=="__main__":
    a=argparse.ArgumentParser()
    a.add_argument("fit",type=Path);a.add_argument("out",type=Path)
    args=a.parse_args();run(args.fit,args.out)
