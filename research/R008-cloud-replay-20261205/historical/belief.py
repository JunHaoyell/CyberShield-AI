import numpy as np
from scipy.stats import binom
# Independent abstract simulator with common exogenous random draws.
def run(p,s,f,threshold,seed=4001,N=20000,H=100,B=5):
    rng=np.random.default_rng(seed); x=np.zeros(N,dtype=bool); b=np.zeros(N); k=np.zeros(N,int); risk=np.zeros(N); prev=np.zeros(N,bool)
    for t in range(H):
        x=x|(rng.random(N)<p); o=rng.random(N)<np.where(x,s,f)
        prior=b+(1-b)*p; l1=np.where(o,s,1-s); l0=np.where(o,f,1-f); den=prior*l1+(1-prior)*l0
        b=np.divide(prior*l1,den,out=np.zeros_like(b),where=den>0)
        a=(k<B)&((prev&o) if threshold is None else (b>=threshold)); k+=a; x=x&~a; b=np.where(a,0,b); risk+=x; prev=o
    return risk/H,k/H
if __name__=='__main__':
    import csv
    with open('results.csv','w') as f:
        w=csv.writer(f);w.writerow(['regime','threshold','seed','trajectory','risk','downtime'])
        for name,params in [('nominal',(.03,.8,.08)),('noisy',(.03,.7,.22)),('higher',(.06,.8,.08))]:
            for th in [None,.5,.7,.9,.95,.99]:
                r,d=run(*params,th); assert max(d)<=.05
                w.writerows((name,th,4001,i,a,b) for i,(a,b) in enumerate(zip(r,d)))
                print(name,th,round(r.mean(),5),round(d.mean(),5))
