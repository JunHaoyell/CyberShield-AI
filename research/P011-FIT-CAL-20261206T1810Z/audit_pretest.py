"""Audit all pre-test rows, domains, budgets, and exact mix weights."""
import collections,gzip,hashlib,json,sys,tarfile
from fractions import Fraction as F
from pathlib import Path
import numpy as np
from stage import PLAN,RULES,SEEDS,MODES,open_seal,digest
from mix_exact import points_from_counts,calibrate

f,c,tune=map(Path,sys.argv[1:4])
fit_token=digest(f/"seal.json")
cal_token=digest(c/"seal.json")
open_seal(f,"fit",False,fit_token)
assert open_seal(c,"cal",False,cal_token)["upstream"]==fit_token
def j(path): return json.loads(path.read_text())
tune_digest="57586f952d855d5b70d70843d648589afbba9a620aae7927449e747f807164e4"
assert digest(tune)==tune_digest
with tarfile.open(tune) as arch:
    key_bytes=arch.extractfile("first/keys.json").read()
assert hashlib.sha256(key_bytes).hexdigest()=="af018665f35bcec097f1ef622aed9cb85e365ab1624faba378a297c9a0e1b21e"
key_sets=[set(z) for part in (json.loads(key_bytes),j(f/"keys.json"),j(c/"keys.json")) for z in part.values()]
assert not any(a&b for i,a in enumerate(key_sets) for b in key_sets[:i])
models=j(f/"models.json")
assert set(models)=={f"{m}:{s}" for m in MODES for s in SEEDS}
keys={"fit":j(f/"keys.json"),"cal":j(c/"keys.json")}
assert set(keys["fit"])=={"train","dual_probe","learning_diagnostic"}
assert set(keys["cal"])=={"calibration"}
scores=collections.defaultdict(lambda:[0,0,0])
fit_counts=collections.defaultdict(lambda:collections.Counter())
checkpoints=collections.defaultdict(lambda:collections.Counter())
stats={}
for label,root in (("fit",f),("cal",c)):
    raw=gzip.decompress((root/"raw.gz").read_bytes())
    events=j(root/"events.json")
    totals=collections.Counter()
    i=0; maxdown=0
    for z in events:
        n,k=z["n"],z["columns"]
        assert z["offset"]==i and k in (3,8)
        x=np.frombuffer(raw,count=n*k,offset=i,dtype=np.uint8).reshape(n,k)
        assert list(x.sum(axis=0))==z["sums"]
        assert np.max(x[:,0])<=100 and np.max(x[:,1])<=5 and np.all(x[:,2]<=x[:,1])
        if k==8:
            assert np.all(x[:,6].astype(int)+x[:,7]==100)
            assert np.all(x[:,3]<=x[:,2]) and np.all(x[:,4]<=x[:,6]) and np.all(x[:,5]<=x[:,7])
        p=z["partition"]
        maxdown=max(maxdown,int(x[:,1].max()))
        totals[p]+=n
        ident=z["model"],z["seed"]
        if label=="fit":
            fit_counts[ident][p]+=n
            if p=="learning_diagnostic":checkpoints[ident][z["checkpoint"]]+=n
        else:
            key=z["model"] if z["seed"] is None else f"{z['model']}:{z['seed']}"
            v=scores[key]
            v[0]+=n;v[1]+=z["sums"][1];v[2]+=z["sums"][0]
        i+=n*k
    assert i==len(raw)
    assert dict(totals)==j(root/"summary.json")["counts"]
    stats[label]={"partition_rows":dict(totals),"events":len(events),"raw_sha256":hashlib.sha256(raw).hexdigest(),
                  "max_downtime":maxdown,"key_counts":{p:len(z) for p,z in keys[label].items()}}
for m,s in fit_counts:
    l,p=PLAN["training_episodes_per_batch_by_arm"][m]
    assert fit_counts[m,s]==collections.Counter({"train":l*24,"dual_probe":p*24,"learning_diagnostic":1536})
    assert checkpoints[m,s]=={b:384 for b in (6,12,18,24)}
assert all(x[0]==6144 for x in scores.values())
library=points_from_counts(tuple(RULES),{k:scores.pop(k) for k in RULES})
weights=j(c/"weights.json")
use=collections.Counter()
for k,(n,d,r) in scores.items():
    m=calibrate("calibration",library,F(d,n))
    a=weights[k]
    assert m and a["left"]==m.left and a["right"]==m.right and F(a["right_weight"])==m.right_weight
    assert F(a["target"])==F(d,n) and 0<=m.right_weight<=1
    use[m.left+" + "+m.right]+=1
print(json.dumps({"stats":stats,"models":len(models),"exact_matches":sum(use.values()),
   "pair_counts":dict(use),"fit_seal":fit_token,"cal_seal":cal_token,
   "all_phase_key_sets_disjoint_including_p008":True},sort_keys=True,indent=2))
