"""Independently reconcile packed episode rows with block aggregates."""
import csv
import gzip
from pathlib import Path
import numpy as np

rows=list(csv.DictReader(Path("blocks.csv").open()))
raw=gzip.decompress(Path("episodes.u8.gz").read_bytes())
assert len(raw)==3*sum(int(row["n"]) for row in rows)
a=np.frombuffer(raw,dtype=np.uint8).reshape(-1,3)
offset=0
blocks={}
for row in rows:
    n=int(row["n"])
    data=a[offset:offset+n]
    offset+=n
    actual=tuple(data.sum(axis=0))
    assert actual==tuple(int(row[k]) for k in ("risk_sum","down_sum","starts_sum"))
    assert (data[:,1]>5).sum()==int(row["violations"])==0
    key=(row["split"],row["environment"],row["block"])
    blocks.setdefault(key,{})[row["policy"]]=(row,data)
for group in blocks.values():
    base=group["alarm:0.00:0.00"][1]
    assert len({row["tape_sha256"] for row,_ in group.values()})==1
    for row,data in group.values():
        pair=(data.astype(np.int16)-base).mean(axis=0)
        assert f'{pair[0]:.12f}'==row["mean_risk_delta_alarm"]
        assert f'{pair[1]:.12f}'==row["mean_down_delta_alarm"]
for env in {k[1] for k in blocks}:
    tr={group["alarm:0.00:0.00"][0]["tape_sha256"] for k,group in blocks.items() if k[1]==env and k[0]=="train"}
    va={group["alarm:0.00:0.00"][0]["tape_sha256"] for k,group in blocks.items() if k[1]==env and k[0]=="validation"}
    assert len(tr)==len(va)==6 and not tr&va
print(f"audited {len(rows)} rows, {len(blocks)} tapes, {len(a)} policy-episode rows")
