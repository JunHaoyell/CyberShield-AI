import csv, gzip, json
from pathlib import Path
import numpy as np

d=json.loads(Path("summary.json").read_text())
data=np.frombuffer(gzip.decompress(Path("evaluation.u8.gz").read_bytes()),dtype=np.uint8).reshape(-1,3)
rows=list(csv.DictReader(Path("evaluation.csv").open()))
raw=gzip.decompress(Path("q_tables.f64.gz").read_bytes())
qt=np.frombuffer(raw,dtype="<f8").reshape((-1,*d["q_table_shape"]))
assert qt.shape[0]==12 and np.isfinite(qt).all() and all(np.any(t) for t in qt)
total={}
i=0
for row in rows:
    n=int(row["n"])
    a=data[i:i+n]
    name=row["policy"]
    assert len(a)==n
    v=a.sum(axis=0)
    assert tuple(v)==tuple(int(row[x]) for x in ("risk_sum","down_sum","start_sum"))
    assert (a[:,1]>5).sum()==int(row["violations"])==0
    total.setdefault(name,np.zeros(3,dtype=np.int64))[:] += v.astype(np.int64)
    i+=n
assert i==len(data)
assert {k:v.tolist() for k,v in total.items()}==d["validation_sums"]
print(f"reconciled {len(rows)} block rows, {i} episodes, {len(qt)} trained Q tables")
