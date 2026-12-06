import csv,gzip,json
from collections import defaultdict
from pathlib import Path
import numpy as np

rows=list(csv.DictReader(Path("evaluation.csv").open()))
old=json.loads(Path("e001-summary.json").read_text())
d=json.loads(Path("summary.json").read_text())
a=np.frombuffer(gzip.decompress(Path("validation.u8.gz").read_bytes()),dtype=np.uint8).reshape(-1,3)
q=np.frombuffer(gzip.decompress(Path("q_tables.f64.gz").read_bytes()),dtype="<f8").reshape(-1,*d["q_shape"])
assert len(q)==18 and np.isfinite(q).all()
offset=0
total=defaultdict(lambda:np.zeros(3,dtype=np.int64))
anc=defaultdict(lambda:np.zeros(3,dtype=np.int64))
for row in rows:
    n=int(row["n"])
    b=a[offset:offset+n]
    assert len(b)==n
    values=b.sum(axis=0).astype(np.int64)
    assert tuple(values)==tuple(int(row[k]) for k in ("risk_sum","down_sum","starts_sum"))
    assert int(row["violations"])==0 and np.all(b[:,1]<=5)
    target=total if int(row["block"])>=170 else anc
    target[row["policy"]]+=values
    offset+=n
assert offset==len(a)
for seed in d["seeds"]:
    assert anc[f"original_{seed}"].tolist()==old["validation_sums"][f"q_adaptive_{seed}"]
assert anc["d001_rule"].tolist()==old["validation_sums"]["d001_adaptive"]
assert {k:v.tolist() for k,v in total.items()}==d["new_dev_sums_3072_episodes_each"]
diag=list(csv.DictReader(Path("diagnostics.csv").open()))
assert len(diag)==432
assert len({(x["seed"],x["mode"],x["batch"]) for x in diag})==432
assert all(float(x["lambda_after"])<=8 for x in diag)
print(f"audited {len(diag)} probes, {len(rows)} validation blocks, {offset} episode rows, {len(q)} tables; original six matched E001")
