"""Exploratory tabular Q for synthetic service continuity only."""
from dataclasses import dataclass
import numpy as np
from source_sim import REGIMES, Rule, make_tape, T, B

SHAPE=(10,6,2,10,2,2)
BINS=10
MODEL=REGIMES["nominal"]
SOFT=3.5
ALPHA=.18
STEP_DUAL=.25
FIXED=.50


@dataclass
class Agent:
    q: np.ndarray
    mode: str
    dual: float = FIXED

    @classmethod
    def make(cls,mode):
        if mode not in ("fixed","adaptive"):
            raise ValueError(mode)
        return cls(np.zeros(SHAPE),mode)


def indices(t, H, spent, left, posterior, alarm):
    return (min(9,t*10//H),spent,left,
            np.minimum(BINS-1,(posterior*BINS).astype(int)),alarm.astype(int))


def posterior(prior, alarm):
    _,_,tpr,fpr=MODEL
    h=prior*np.where(alarm,tpr,1-tpr)
    l=(1-prior)*np.where(alarm,fpr,1-fpr)
    return h/(h+l)


def mask(t,H,spent,left,budget):
    return (left==0)&(spent+min(2,H-t)<=budget)


def discounted_target(r,values,allowed,gamma=1.):
    maximum=np.maximum(values[:,0],np.where(allowed,values[:,1],-np.inf))
    return r+gamma*maximum


def batch_update(q,state,action,target,alpha=ALPHA):
    idx=np.ravel_multi_index((*state,action),q.shape)
    flat=q.reshape(-1)
    count=np.bincount(idx,minlength=q.size)
    delta=np.bincount(idx,weights=target-flat[idx],minlength=q.size)
    found=count>0
    flat[found]+=alpha*delta[found]/count[found]


def episode(draws,rates,policy,*,budget=B,rng=None,epsilon=0.,behavior_rng=None, detail=False):
    H,n=draws.alarm.shape
    if not 0<=budget<=min(B,H):
        raise ValueError("invalid budget")
    is_agent=isinstance(policy,Agent)
    train=rng is not None
    exploration=rng if train else behavior_rng
    if train and behavior_rng is not None:
        raise ValueError("separate learning and diagnostic exploration")
    if train and not is_agent:
        raise ValueError("only agents can train")
    p,stay,tpr,fpr=rates
    ma,mp,_,_=MODEL
    x=draws.initial<.25
    prior=np.full(n,.25)
    left=np.zeros(n,dtype=int)
    spent=left.copy()
    risk=left.copy()
    starts=left.copy()
    extra=np.zeros((n,5),dtype=np.int16) if detail else None
    old=None
    for t in range(H):
        alarm=draws.alarm[t]<np.where(x,tpr,fpr)
        belief=posterior(prior,alarm)
        allowed=mask(t,H,spent,left,budget)
        if is_agent:
            state=indices(t,H,spent,left,belief,alarm)
            if train and old is not None:
                s,a,reward=old
                batch_update(policy.q,s,a,discounted_target(reward,policy.q[state],allowed))
            q=policy.q[state]
            request=q[:,1]>q[:,0]
            if exploration is not None:
                explore=exploration.random(n)<epsilon
                random_action=exploration.random(n)<.5
                request=np.where(explore,random_action,request)
        else:
            request=policy.requests(alarm,belief,t,H,spent,budget)
        start=allowed&request
        if detail:
            for j,c in enumerate((start&~x,alarm&~x,~alarm&x,~x,x)):
                extra[:,j]+=c
        risk_tick=x&~start
        left=np.where(start,1+(draws.duration[t]>=.5),left)
        downtime=left>0
        if train:
            old=(state,start.astype(int),-risk_tick.astype(float)-policy.dual*downtime)
        risk+=risk_tick
        spent=spent+downtime
        starts+=start
        left=np.maximum(0,left-1)
        x=draws.transition[t]<np.where(x&~start,stay,p)
        prior=np.where(start,ma,ma+(mp-ma)*belief)
    if train:
        batch_update(policy.q,*old)
    if (spent>budget).any():
        raise AssertionError("trajectory budget violated")
    out=np.stack((risk,spent,starts),axis=1)
    return np.column_stack((out,extra)) if detail else out


def fit(seed,mode,batches,n):
    agent=Agent.make(mode)
    trials=[]
    for block in range(batches):
        env=tuple(REGIMES)[block%len(REGIMES)]
        # Identical seed-block environment and exploration tape across Q methods.
        draws=make_tape("train",1000+seed*100+block,env,n)
        rng=np.random.default_rng(np.random.SeedSequence([20261205,seed,block,886]))
        epsilon=max(.10,.65-.55*block/max(1,batches-1))
        used=agent.dual
        a=episode(draws,REGIMES[env],agent,rng=rng,epsilon=epsilon)
        means=a.mean(axis=0)
        if mode=="adaptive":
            agent.dual=float(np.clip(used+STEP_DUAL*(means[1]-SOFT),0,8))
        trials.append((seed,mode,block,env,n,*map(int,a.sum(axis=0)),used,agent.dual,epsilon))
    return agent,trials
