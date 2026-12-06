"""Verify the formal inferential summary independently of the frozen optimizer."""
import hashlib,json,sys
from fractions import Fraction as F
from pathlib import Path
import numpy as np
from scipy.stats import ttest_1samp
root=Path(sys.argv[1])
p=json.loads((root/"analysis.json").read_text())
s=json.loads((root/"score/seal.json").read_text())
assert not p["dry"] and not s["dry"]
assert hashlib.sha256((root/"score/seal.json").read_bytes()).hexdigest()==p["score_seal"]
w=json.loads((root/"cal/weights.json").read_text())
assert (root/"score/weights.json").read_bytes()==(root/"cal/weights.json").read_bytes()
assert len(w)==72
all_parts=[]
for f in (root/"fit/keys.json",root/"cal/keys.json",root/"tuning-keys.json",root/"score/keys.json"):
    for values in json.loads(f.read_text()).values():
        x=set(values);assert len(x)==len(values)
        all_parts.append(x)
assert all(not(x&y) for i,x in enumerate(all_parts) for y in all_parts[:i])
output={}
for split,d in p["Splits"].items():
    assert d["total_policy_episodes"]==77*9216
    assert len(d["rows"])==72
    methods={}
    for m,v in d["method"].items():
        rr=[z for z in d["rows"] if z["method"]==m]
        assert {z["seed"] for z in rr}==set(range(88001,88025))
        assert all(z["rule_mix"] is not None for z in rr)
        assert all(set(z["per_regime"])==({"nominal","noisy","higher_risk"} if split=="id" else {"sensor_drift_v2","high_hazard_v2","joint_shift_v2"}) for z in rr)
        r=np.array([z["risk_delta"] for z in rr]); a=np.array([z["down_delta"] for z in rr])
        np.testing.assert_allclose([r.mean(),a.mean()],[v["risk_delta"]["mean"],v["down_delta"]["mean"]],rtol=0,atol=1e-12)
        if split=="id":
            def independent(x,lim):
                if x.std(ddof=1)==0:return 1.
                return float(ttest_1samp(x,lim,alternative="less").pvalue)
            ps=[independent(r,-1),independent(a,.2),independent(-a,.2)]
            np.testing.assert_allclose(ps,v["p_components"],rtol=0,atol=1e-12)
            assert abs(v["p_composite"]-max(*ps,float(any(z["violations_for_gate"] for z in rr))))<1e-12
        else:assert "p_holm" not in v
        methods[m]=v
    if split=="id":
        order=sorted(methods,key=lambda m:methods[m]["p_composite"])
        running=0.
        for i,m in enumerate(order):
            running=min(1,max(running,(len(order)-i)*methods[m]["p_composite"]))
            assert abs(running-methods[m]["p_holm"])<1e-12
    output[split]={"episodes":d["total_policy_episodes"],"underlying_violations":d["underlying_violations"],"methods":methods}
print(json.dumps({"checked_split_key_counts":[len(x) for x in all_parts],"results":output},indent=2,sort_keys=True))
