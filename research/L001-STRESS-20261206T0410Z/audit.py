import csv,gzip,json
from collections import defaultdict
from pathlib import Path
import numpy as np

study=json.loads(Path("study.json").read_text())
rows=list(csv.DictReader(Path("blocks.csv").open()))
raw=np.frombuffer(gzip.decompress(Path("episodes.u8.gz").read_bytes()),dtype=np.uint8).reshape(-1,4)
cases={c["name"]:c for c in study["cases"]}
assert len(rows)==len(cases)*len(study["policies"])*len(study["guards"])*study["blocks"]
totals=defaultdict(lambda:np.zeros(8,dtype=np.int64))
offset=0
for row in rows:
    n=int(row["n"]);a=raw[offset:offset+n];offset+=n
    assert len(a)==n
    ex=np.maximum(0,a[:,1].astype(int)-int(row["budget"]))
    v=a.sum(axis=0)
    assert list(v)==[int(row[k]) for k in ("risk","down","starts","unnecessary")]
    assert ((ex>0).sum(),ex.sum(),ex.max())==tuple(int(row[k]) for k in ("violations","excess_sum","max_excess"))
    k=(row["case"],row["policy"],row["guard"])
    t=totals[k];t[:7]+=np.asarray((n,*v,(ex>0).sum(),ex.sum()),dtype=np.int64)
    t[-1]=max(t[-1],ex.max())
    c=cases[row["case"]]
    if row["guard"]=="hard" and c["declared"]>=c["durations"]:
        assert not (ex>0).any()
assert offset==len(raw)
result={}
for k,v in sorted(totals.items()):
    n,risk,down,starts,bad,viol,ex,maxex=map(int,v)
    result["/".join(k)]={"n":n,"mean_risk":risk/n,"mean_down":down/n,"mean_starts":starts/n,
                          "avoidable_fraction":bad/starts if starts else None,
                          "violations":viol,"viol_rate":viol/n,"mean_excess_violating":ex/viol if viol else None,
                          "max_excess":maxex}
Path("summary.json").write_text(json.dumps(result,indent=2)+"\n")
print(f"audited {len(rows)} block rows and {len(raw)} policy-episode rows")
