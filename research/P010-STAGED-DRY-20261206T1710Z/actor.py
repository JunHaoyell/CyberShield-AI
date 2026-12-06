"""Shielded likelihood-ratio learning for an abstract service simulation."""
from dataclasses import dataclass
import numpy as np
from source_sim import REGIMES, make_tape, B
from rl import posterior, mask

N_FEATURES=8
PRICE=.50
LR=.03

@dataclass
class Actor:
    theta: np.ndarray

    @classmethod
    def make(cls,rng):
        theta=rng.normal(0,.04,N_FEATURES)
        theta[0]-=2.0
        return cls(theta)


def features(b,alarm,t,H,spent,B):
    tau=np.full_like(b,t/H)
    budget=(B-spent)/max(1,B)
    scarce=np.maximum(0.,1-tau-budget)
    return np.stack((np.ones_like(b), b, alarm, tau, budget, scarce, b*scarce, b*tau),axis=1)


def sigmoid(z):
    return 1/(1+np.exp(-z))


def score_gradient(phi,prob,start,feasible):
    return phi*((start-prob)*feasible)[:,None]


def batch(tape,rates,actor,unif,baseline=None,budget=B,lr=LR,detail=False):
    H,n=tape.alarm.shape
    p,q,tpr,fpr=rates
    x=tape.initial<.25
    left=np.zeros(n,dtype=int)
    spent=left.copy()
    risk=left.copy()
    starts=left.copy()
    prior=np.full(n,.25)
    extra=np.zeros((n,5),dtype=np.int16) if detail else None
    learning=baseline is not None
    if learning:
        gr=np.zeros((H,n,N_FEATURES))
        rewards=np.zeros((H,n))
    for t in range(H):
        alarm=tape.alarm[t]<np.where(x,tpr,fpr)
        b=posterior(prior,alarm)
        phi=features(b,alarm,t,H,spent,budget)
        prob=sigmoid(phi@actor.theta)
        permit=mask(t,H,spent,left,budget)
        start=permit&(unif[t]<prob)
        if detail:
            for j,c in enumerate((start&~x,alarm&~x,~alarm&x,~x,x)):
                extra[:,j]+=c
        r=x&~start
        left=np.where(start,1+(tape.duration[t]>=.5),left)
        down=left>0
        if learning:
            gr[t]=score_gradient(phi,prob,start,permit)
            rewards[t]=-r.astype(float)-PRICE*down
        risk+=r
        spent=spent+down
        left=np.maximum(0,left-1)
        starts+=start
        x=tape.transition[t]<np.where(x&~start,q,p)
        prior=np.where(start,.20,.20+.60*b)
    assert (spent<=budget).all()
    result=np.stack((risk,spent,starts),axis=1)
    if detail: result=np.column_stack((result,extra))
    if not learning:
        return result
    returns=rewards[::-1].cumsum(axis=0)[::-1]
    grad=np.sum(gr*(returns-baseline[:,None])[:,:,None],axis=(0,1))/n
    factor=min(1.,10./max(1e-12,np.linalg.norm(grad)))
    # Fixed actor throughout tape; update only after full trajectories.
    actor.theta=np.clip(actor.theta+lr*grad*factor,-8,8)
    updated_bl=.9*baseline+.1*returns.mean(axis=1)
    return result,updated_bl,float(np.linalg.norm(grad))


def fit(seed,N=64,BATCHES=24):
    init=np.random.default_rng(np.random.SeedSequence([20261205,seed,900]))
    actor=Actor.make(init)
    baseline=np.zeros(100)
    rows=[]
    for i in range(BATCHES):
        env=tuple(REGIMES)[i%len(REGIMES)]
        tape=make_tape("train",1000+seed*100+i,env,N)
        u=np.random.default_rng(np.random.SeedSequence([20261205,seed,i,901])).random((100,N))
        a,baseline,gnorm=batch(tape,REGIMES[env],actor,u,baseline)
        rows.append((seed,i,env,N,*map(int,a.sum(axis=0)),gnorm))
    return actor,rows
