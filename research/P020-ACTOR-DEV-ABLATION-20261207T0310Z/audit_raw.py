"""Read-only raw audit; exploratory paired metrics, not additional inference."""
import collections,csv,gzip,json,sys
from pathlib import Path
import numpy as np
root=Path(sys.argv[1])
with (root/"blocks.csv").open(newline="") as stream:
    rows=list(csv.DictReader(stream))
raw=gzip.decompress((root/"episodes.u8.gz").read_bytes())
by=collections.defaultdict(list)
peers={}
j=0
for r in rows:
    n=int(r["n"]); tag=r["variant"]; env=r["env"]; seed=int(r["seed"])
    a=np.frombuffer(raw,dtype=np.uint8,count=n*8,offset=j).reshape(n,8)
    e=np.maximum(a[:,1].astype(int)-5,0); j+=n*8
    keys=("risk","down","starts","low_state_starts","false_positive","false_negative","latent_low","latent_high")
    assert list(a.sum(axis=0))==[int(r[k]) for k in keys]
    assert [np.count_nonzero(e),e.sum(),e.max()]==[int(r[k]) for k in ("violations","excess_total","max_excess")]
    v={"risk":float(a[:,0].mean()),"downtime":float(a[:,1].mean()),
       "violation_rate":float(np.mean(e>0)),"max_excess":int(e.max()),
       "mean_excess_all":float(e.mean()),"worst_risk":int(a[:,0].max()),
       "violation_count":int(np.count_nonzero(e)),"n":n}
    assert (env,seed,tag) not in peers
    peers[env,seed,tag]=v
    by[env,tag].append(v)
assert j==len(raw) and len(rows)==576
assert all(len(xs)==24 for xs in by.values())
tables={}
fields=("risk","downtime","violation_rate","mean_excess_all")
for (env,tag),g in by.items():
    t={k:float(np.mean([x[k] for x in g])) for k in fields}
    t.update(violations=sum(x["violation_count"] for x in g),n=sum(x["n"] for x in g),
      max_excess=max(x["max_excess"] for x in g),worst_risk=max(x["worst_risk"] for x in g))
    paired=[]
    for s in range(88001,88025):
        a,b=peers[env,s,tag],peers[env,s,"full"]
        paired.append([a[k]-b[k] for k in fields])
    t["paired_mean_delta"]=dict(zip(fields,np.mean(paired,axis=0).tolist(),strict=True))
    t["paired_sd"]=dict(zip(fields,np.std(paired,axis=0,ddof=1).tolist(),strict=True))
    tables.setdefault(env,{})[tag]=t
assert all(x[t]["violations"]==0 for x in tables.values() for t in ("full","no_belief"))
print(json.dumps(tables,indent=2,sort_keys=True))
