"""P017 scope preflight. Validates frozen formal inputs; never creates samples."""
import hashlib
import json
import math
from pathlib import Path

MAX_HORIZON=100
EXACT_BUDGET=5
TAPE_CH=("initial","alarm","transition","duration")
RULE_FAMILIES=("fixed_q","greedy_probe_q","shielded_actor")

def verify_plan(p):
    h,b=p["horizon"],p["hard_budget_ticks"]
    if type(h) is not int or type(b) is not int or (h,b)!=(MAX_HORIZON,EXACT_BUDGET):
        raise ValueError("frozen formal scope requires 100 steps and 5 downtime ticks")
    id_names=p["regimes"]["id"]
    ood_names=p["regimes"]["ood"]
    if len(id_names)!=3 or len(ood_names)!=3 or len(set(id_names+ood_names))!=6:
        raise ValueError("disjoint three-regime lists required")
    if set(id_names+ood_names)!=set(p["rates"]):
        raise ValueError("each registered regime must have exactly one rate vector")
    for key,vec in p["rates"].items():
        if len(vec)!=4 or any(type(a) not in (int,float) or not math.isfinite(a) or not 0<=a<=1
            for a in vec):
            raise ValueError("probability outside [0,1] for "+key)
    if len(p["training_seed_ids"])!=24 or len(set(p["training_seed_ids"]))!=24:
        raise ValueError("24 distinct training seed IDs required")
    domains=[v["domain"] for v in p["partitions"].values()]
    if len(domains)!=len(set(domains)):
        raise ValueError("reused RNG domain")
    budgets=p["training_episodes_per_batch_by_arm"]
    if set(budgets)!=set(RULE_FAMILIES) or any(
        len(v)!=2 or any(type(x) is not int or x<0 for x in v) or sum(v)!=160
        for v in budgets.values()):
        raise ValueError("expected matched model call budgets")
    return {"horizon":h,"hard_budget_ticks":b,"regimes":len(p["rates"]),
        "unique_training_seeds":len(set(p["training_seed_ids"])),"unique_domains":len(domains)}

def verify_tape(t):
    import numpy as np
    shape=t.alarm.shape
    if len(shape)!=2 or shape[0]!=MAX_HORIZON or shape[1]<1 or t.initial.shape!=(shape[1],):
        raise ValueError("unsupported tape dimensions")
    for n in TAPE_CH:
        a=getattr(t,n)
        if (n!="initial" and a.shape!=shape) or np.any(~np.isfinite(a)) or np.any(a<0) or np.any(a>=1):
            raise ValueError("invalid tape values or shape: "+n)
    return shape

if __name__=="__main__":
    import argparse
    ap=argparse.ArgumentParser()
    ap.add_argument("plan",type=Path)
    ap.add_argument("--expected-sha256",required=True)
    a=ap.parse_args()
    raw=a.plan.read_bytes()
    token=hashlib.sha256(raw).hexdigest()
    if token!=a.expected_sha256:
        raise ValueError("plan digest mismatch")
    print(json.dumps({"plan_sha256":token,**verify_plan(json.loads(raw))},sort_keys=True))
