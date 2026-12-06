"""Synthetic service-protection benchmark. No external networks or data."""
from dataclasses import dataclass
import numpy as np

T, B = 100, 5
SPLITS = {"train": 301, "validation": 917}
REGIMES = {"nominal": (.20, .80, .80, .20),
           "noisy": (.20, .80, .60, .40),
           "higher_risk": (.35, .90, .80, .20)}
CHANNELS = ("initial", "alarm", "transition", "duration")


@dataclass(frozen=True)
class Tape:
    initial: np.ndarray
    alarm: np.ndarray
    transition: np.ndarray
    duration: np.ndarray


def make_tape(split, block, environment, n, t=T):
    if split not in SPLITS or block < 0 or environment not in REGIMES or min(n,t)<1:
        raise ValueError("invalid development tape request")
    seed = np.random.SeedSequence([20261205,SPLITS[split],block,
                                   tuple(REGIMES).index(environment)])
    shapes = ((n,), (t,n), (t,n), (t,n))
    arrays = []
    for child, shape in zip(seed.spawn(4),shapes,strict=True):
        array=np.random.default_rng(child).random(shape)
        array.flags.writeable=False
        arrays.append(array)
    return Tape(*arrays)


@dataclass(frozen=True)
class Rule:
    family: str
    threshold: float = 0.
    pressure: float = 0.

    @property
    def label(self):
        return f"{self.family}:{self.threshold:.2f}:{self.pressure:.2f}"

    def requests(self, alarm, belief, t, T, spent, B):
        if self.family=="never":
            return np.zeros_like(alarm)
        if self.family=="alarm":
            return alarm
        if self.family=="belief":
            # Uses only public information and a nominal-model posterior.
            scarcity=np.maximum(0., (T-t)/T-(B-spent)/max(B,1))
            return belief >= np.minimum(1.,self.threshold+self.pressure*scarcity)
        raise ValueError("unknown rule family")


def run(draws, rates, rule, budget=B, assumed=REGIMES["nominal"]):
    T,n=draws.alarm.shape
    if not 0<=budget<=T:
        raise ValueError("invalid hard budget")
    arrival,persist,tpr,fpr=rates
    ma,mp,mt,mf=assumed
    x=draws.initial < .25
    left=np.zeros(n,dtype=np.int16)
    spent=left.copy()
    starts=left.copy()
    risk=left.copy()
    prior=np.full(n,.25)
    for t in range(T):
        alarm=draws.alarm[t] < np.where(x,tpr,fpr)
        h=prior*np.where(alarm,mt,1-mt)
        low=(1-prior)*np.where(alarm,mf,1-mf)
        belief=np.divide(h,h+low,out=prior.copy(),where=(h+low)>0)
        request=rule.requests(alarm,belief,t,T,spent,budget)
        start=request & (left==0) & (spent+min(2,T-t)<=budget)
        risk += x & ~start
        left=np.where(start,1+(draws.duration[t]>=.5),left)
        spent += left>0
        left=np.maximum(0,left-1)
        starts += start
        x=draws.transition[t] < np.where(x & ~start,persist,arrival)
        prior=np.where(start,ma,ma+(mp-ma)*belief)
    if np.any(spent>budget):
        raise AssertionError("hard constraint violation")
    return np.stack((risk,spent,starts),axis=1)
