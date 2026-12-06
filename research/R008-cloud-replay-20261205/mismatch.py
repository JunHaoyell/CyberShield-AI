"""Exploratory abstract risk simulation, not a network model. No training.
Fixed threshold 0.7 chosen before this sweep, not tuned on these outcomes.
Paired exogenous random draws within each environment and seed.
"""
import numpy as np
import pandas as pd
from scipy.stats import t as student_t
from pathlib import Path
SEEDS=list(range(8100,8110)); N=2000; H=100; B=5; TH=.7
REGIMES={'nominal':(.03,.8,.08),'noisy':(.03,.7,.22),'higher':(.06,.8,.08)}

def run(actual, assumed, threshold, seed, N=N,H=H,B=B):
    p,s,f=actual; pp,ss,ff=assumed
    rng=np.random.default_rng(seed); x=np.zeros(N,bool); belief=np.zeros(N); k=np.zeros(N,int); risk=np.zeros(N); prev=np.zeros(N,bool)
    for _ in range(H):
        x=x|(rng.random(N)<p); o=rng.random(N)<np.where(x,s,f)
        prior=belief+(1-belief)*pp; l1=np.where(o,ss,1-ss); l0=np.where(o,ff,1-ff); den=prior*l1+(1-prior)*l0
        belief=np.divide(prior*l1,den,out=np.zeros_like(belief),where=den>0)
        a=(k<B)&((prev&o) if threshold is None else (belief>=threshold)); k+=a; x=x&~a; belief=np.where(a,0,belief); risk+=x; prev=o
    return risk/H,k/H

def main():
    rows=[]
    for env,actual in REGIMES.items():
        for seed in SEEDS:
            for policy,params,threshold in [('rule',actual,None),('known_model',actual,TH),('fixed_nominal_model',REGIMES['nominal'],TH)]:
                r,d=run(actual,params,threshold,seed)
                rows.append(dict(environment=env,seed=seed,policy=policy,risk=r.mean(),downtime=d.mean(),violations=int((d>.05).sum()),n=N))
    df=pd.DataFrame(rows); df.to_csv('seed_results.csv',index=False)
    summary=df.groupby(['environment','policy'],as_index=False).agg(risk=('risk','mean'),downtime=('downtime','mean'),violations=('violations','sum'),n=('n','sum'))
    summary.to_csv('summary.csv',index=False)
    pivot=df.pivot(index=['environment','seed'],columns='policy',values='risk'); contrasts=[]
    for env,group in pivot.groupby(level=0):
        for policy in ['known_model','fixed_nominal_model']:
            diff=group[policy]-group['rule']; m=diff.mean(); h=student_t.ppf(.975,len(diff)-1)*diff.std(ddof=1)/np.sqrt(len(diff))
            contrasts.append(dict(environment=env,policy=policy,mean_difference=m,ci_low=m-h,ci_high=m+h))
    pd.DataFrame(contrasts).to_csv('paired_contrasts.csv',index=False)
    print(summary.to_string(index=False));print(pd.DataFrame(contrasts).to_string(index=False))
if __name__=='__main__': main()
