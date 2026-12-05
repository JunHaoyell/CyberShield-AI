import csv,gzip,json
from pathlib import Path
import numpy as np
rows=list(csv.DictReader(Path("evaluation.csv").open()))
data=np.frombuffer(gzip.decompress(Path("evaluation.u8.gz").read_bytes()),dtype=np.uint8).reshape(-1,3)
s=json.loads(Path("summary.json").read_text())
i=0
total={k:{} for k in s["totals"]}
for row in rows:
    n=int(row["n"])
    a=data[i:i+n]
    assert len(a)==n
    v=a.sum(axis=0).astype(np.int64)
    assert tuple(v)==tuple(int(row[k]) for k in ("risk","down","starts"))
    assert int(row["violations"])==0 and (a[:,1]<=5).all()
    total[row["stage"]].setdefault(row["policy"],np.zeros(3,dtype=np.int64))[:] += v
    i+=n
assert i==len(data)
assert {s:{k:v.tolist() for k,v in x.items()} for s,x in total.items()}==s["totals"]
assert all(0<=p<=1 for p in s["match_mixture_rule_probability"].values())
p=json.loads(Path("actor_params.json").read_text())
assert len(p)==6 and all(len(v)==8 and np.isfinite(v).all() for v in p.values())
print(f"{len(rows)} block rows, {i} episodes, {len(p)} actors; audit passed")
