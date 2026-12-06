"""Exploratory synthetic stress/ablation; never opens confirmation batteries."""
import csv,gzip,hashlib,json
from dataclasses import dataclass,asdict
from pathlib import Path
import numpy as np

@dataclass(frozen=True)
class Case:
    name:str
    arrival:float=.20
    stay:float=.80
    tpr:float=.80
    fpr:float=.20
    init:float=.25
    budget:int=5
    durations:int=2
    declared:int=2

CASES=(
    Case("reference"),Case("perfect_alert",tpr=1.,fpr=0.),
    Case("high_false_positive",tpr=.80,fpr=.60),Case("high_false_negative",tpr=.40,fpr=.20),
    Case("uninformative",tpr=.50,fpr=.50),Case("zero_hazard",arrival=0.,init=0.),
    Case("zero_budget",budget=0),Case("tight_budget",budget=2),Case("relaxed_budget",budget=10),
    Case("fast_recovery",durations=1,declared=1),
    Case("slow_correct_bound",durations=4,declared=4),
    Case("slow_underdeclared",durations=4,declared=2))
POLICIES=("never","alarm","fixed","adaptive","oracle_filter")
GUARDS=("hard","count","none")

def input_tape(block,n,T):
    x=[]
    for name,shape in zip(("initial","alarm","transition","duration"),((n,),)+( (T,n),)*3):
        k=int.from_bytes(hashlib.sha256(f"L001-dev-only:{block}:{name}".encode()).digest(),"little")
        a=np.random.default_rng(k).random(shape);a.flags.writeable=False;x.append(a)
    return x

def simulate(c,policy,guard,tape):
    initial,alerts,transitions,durations=tape
    T,n=alerts.shape
    if (policy not in POLICIES or guard not in GUARDS or not 0<=c.budget<=T or
        not all(0<=v<=1 for v in [c.init,c.arrival,c.stay,c.tpr,c.fpr]) or
        min(c.durations,c.declared)<1 or not T or not n):
        raise ValueError("invalid case")
    x=initial<c.init
    prediction=np.full(n,c.init if policy=="oracle_filter" else .25,dtype=float)
    left=np.zeros(n,dtype=int);spent=left.copy();starts=left.copy();risk=left.copy();unnecessary=left.copy()
    for t in range(T):
        y=alerts[t]<np.where(x,c.tpr,c.fpr)
        ma,mp,mt,mf=(c.arrival,c.stay,c.tpr,c.fpr) if policy=="oracle_filter" else (.2,.8,.8,.2)
        h=prediction*np.where(y,mt,1-mt)
        low=(1-prediction)*np.where(y,mf,1-mf)
        b=np.divide(h,h+low,out=prediction.copy(),where=(h+low)>0)
        scarce=np.maximum(0.,(T-t)/T-(c.budget-spent)/max(c.budget,1))
        if policy=="never":request=np.zeros(n,dtype=bool)
        elif policy=="alarm":request=y
        elif policy=="fixed":request=b>=.8
        else:request=b>=np.minimum(1.,.8+.5*scarce)
        up=left==0
        if guard=="hard":may=up&(spent+min(c.declared,T-t)<=c.budget)
        elif guard=="count":may=up&(starts<c.budget)
        else:may=up
        start=request&may
        unnecessary+=start&~x
        risk+=x&~start
        left=np.where(start,1+np.minimum(c.durations-1,(durations[t]*c.durations).astype(int)),left)
        spent=spent+(left>0)
        left=np.maximum(0,left-1)
        starts+=start
        x=transitions[t]<np.where(x&~start,c.stay,c.arrival)
        prediction=np.where(start,ma,ma+(mp-ma)*b)
    out=np.stack((risk,spent,starts,unnecessary),axis=1)
    if guard=="hard" and c.declared>=c.durations:
        assert np.all(spent<=c.budget)
    return out

def main():
    N,T,BLOCKS=256,100,4
    with Path("study.json").open("w") as f:
        json.dump({"cases":[asdict(c) for c in CASES],"policies":POLICIES,
                   "guards":GUARDS,"n":N,"horizon":T,"blocks":BLOCKS,"namespace":"L001-dev-only"},
                  f,indent=2);f.write("\n")
    with open("blocks.csv","w",newline="") as f,gzip.GzipFile("episodes.u8.gz","wb",mtime=0) as raw:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["case","block","policy","guard","budget","n","risk","down","starts","unnecessary",
                    "violations","excess_sum","max_excess"])
        for case in CASES:
            for b in range(BLOCKS):
                tape=input_tape(b,N,T)
                for policy in POLICIES:
                    for guard in GUARDS:
                        a=simulate(case,policy,guard,tape)
                        raw.write(a.astype(np.uint8).tobytes())
                        excess=np.maximum(0,a[:,1]-case.budget)
                        w.writerow([case.name,b,policy,guard,case.budget,N,*a.sum(axis=0),
                                    (excess>0).sum(),excess.sum(),excess.max()])
if __name__=="__main__":main()
