"""Cross-check all frozen tuning rows against the raw bytes."""
import collections, csv, gzip, hashlib, json, sys
from pathlib import Path
ROOT=Path(sys.argv[1])
summary=json.loads((ROOT/"summary.json").read_text())
events=json.loads((ROOT/"events.json").read_text())
keys=json.loads((ROOT/"keys.json").read_text())
raw=gzip.decompress((ROOT/"raw.u8.gz").read_bytes())
times=list(csv.reader((ROOT/"times.csv").open()))
steps=collections.Counter()
blocks=collections.Counter()
score=collections.defaultdict(lambda:[0,0])
elapsed=collections.Counter()
offset=0
largest=0
for i,(phase,method,param,seed,env,block,n,r,d,s) in enumerate(events):
    end=offset+n*3
    x=raw[offset:end]
    assert len(x)==3*n
    assert (sum(x[::3]),sum(x[1::3]),sum(x[2::3]))==(r,d,s)
    assert max(x[1::3])<=5 and max(x[::3])<=100
    largest=max(largest,max(x[1::3]))
    steps[method,phase]+=n
    blocks[method,phase]+=1
    if phase=="val":
        k=score[method,str(param)]
        k[0]+=r;k[1]+=d
    ordinal,ns=map(int,times[i])
    assert ordinal==i and ns>0
    elapsed[method,phase]+=ns
    offset=end
assert offset==len(raw)==525312 and len(times)==len(events)
assert len(events)==1296
assert summary["mode"]=="tune" and summary["trajectory_rows"]==175104
assert all(len(keys[k])==len(set(keys[k])) and len(keys[k])==v and all(len(x)==64 for x in keys[k]) for k,v in summary["rng_keys"].items())
assert all(not(set(keys[x])&set(keys[y])) for x in keys for y in keys if x!=y)
for m,counts in summary["counts"].items():
    assert sum(counts.values())==(9216 if m=="adaptive_rules" else 55296)
    assert counts["val"]==9216
    for p,n in counts.items(): assert steps[m,p]==n
    for r,d,idx,config in summary["scores_risk_down_index_param"][m]:
        assert score[m,str(config)]==[r,d]
    winner=min(summary["scores_risk_down_index_param"][m])
    assert winner[-1]==summary["selected"][m]
print(json.dumps({"rows":offset//3,"events":len(events),"max_downtime_ticks":largest,
   "confirmed_validation_scores":len(score),"keys":{k:len(v) for k,v in keys.items()},
   "raw_sha256":hashlib.sha256(raw).hexdigest(),"selected":summary["selected"],
   "rollout_wall_seconds":{":".join(k):v/1e9 for k,v in sorted(elapsed.items())}},sort_keys=True,indent=2))
