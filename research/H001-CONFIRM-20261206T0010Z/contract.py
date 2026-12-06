"""Preregistered statistical and split contracts. No environment data generated."""
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import numpy as np
from scipy.stats import t

PLAN=json.loads(Path(__file__).with_name("plan.json").read_text())
METHODS=PLAN["methods"]
N=len(PLAN["training_seed_ids"])
BLOCKS=PLAN["partitions"]
RISK=PLAN["practical_risk_ticks"]
MARGIN=PLAN["mean_downtime_tolerance_ticks"]

def key(partition,block,regime,channel,training_seed=None):
    if partition not in BLOCKS or regime not in PLAN["regimes"][partition]:
        raise ValueError("invalid partition/regime")
    lo,hi=BLOCKS[partition]["blocks"]
    if type(block) is not int or not lo<=block<=hi:
        raise ValueError("block outside partition")
    fit=partition in ("train","dual_probe")
    if (fit and training_seed not in PLAN["training_seed_ids"]) or (
        not fit and training_seed is not None):
        raise ValueError("incorrect seed scope")
    if channel not in ("initial","alarms","transition","duration","action","exploration","init"):
        raise ValueError("unknown random channel")
    parts=[BLOCKS[partition]["domain"],block,regime,channel,training_seed]
    encoded=json.dumps(parts,separators=(",",":")).encode("ascii")
    return hashlib.sha256(encoded).digest()

def enforce_access(phase,partition):
    allowed={
        "fit":("train","dual_probe"),
        "calibrate":("calibration",),
        "evaluate":("id","ood")
    }
    if phase not in allowed or partition not in allowed[phase]:
        raise PermissionError(f"{phase} cannot access {partition}")

def fit_weight(candidate_down, rule_down):
    if not np.isfinite([candidate_down,rule_down]).all() or candidate_down<0 or rule_down<=0:
        raise ValueError("invalid calibration denominator or downtime")
    return float(np.clip(candidate_down/rule_down,0,1))

def mix(weight,rule,never):
    if not 0<=weight<=1:
        raise ValueError("invalid mixture weight")
    return weight*np.asarray(rule)+(1-weight)*np.asarray(never)

def p_less(a,threshold):
    x=np.asarray(a,dtype=float)
    if x.ndim!=1 or len(x)<2 or not np.isfinite(x).all():
        raise ValueError("invalid samples")
    std=x.std(ddof=1)
    # Degenerate estimated variance: no inference, not artificial significance.
    if std==0:
        return 1.
    return float(t.cdf((x.mean()-threshold)/(std/np.sqrt(len(x))),df=len(x)-1))

def composite(risk,down,observed_violations):
    r,d=np.asarray(risk),np.asarray(down)
    if r.shape!=(N,) or d.shape!=(N,) or type(observed_violations) is not int or observed_violations<0:
        raise ValueError("requires exactly the registered seed count")
    return max(p_less(r,-RISK),p_less(d,MARGIN),p_less(-d,MARGIN),
               float(observed_violations>0))

def holm(p):
    p=np.asarray(p,dtype=float)
    if p.shape!=(len(METHODS),) or not np.isfinite(p).all() or np.any((p<0)|(p>1)):
        raise ValueError("requires the full fixed comparison family")
    order=np.argsort(p,kind="stable")
    out=np.empty(len(p))
    out[order]=np.minimum(1,np.maximum.accumulate(p[order]*np.arange(len(p),0,-1)))
    return out

def percentile_seed_ci(a):
    x=np.asarray(a,dtype=float)
    if x.shape!=(N,) or not np.isfinite(x).all():
        raise ValueError("requires seed-level statistics")
    rng=np.random.default_rng(PLAN["analysis_seed"])
    idx=rng.integers(0,N,(PLAN["bootstraps"],N))
    return np.quantile(x[idx].mean(axis=1),[.025,.975])
