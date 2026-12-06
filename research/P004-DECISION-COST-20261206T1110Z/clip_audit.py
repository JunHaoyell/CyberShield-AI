import hashlib, json, sys, tarfile
from collections import defaultdict
with open(sys.argv[1],"rb") as f:
    assert hashlib.file_digest(f,"sha256").hexdigest()=="40fa13b95f602fa3286eab6e8c7cd55e441176f4d41eb0a45aca0d8993455f7c"
with tarfile.open(sys.argv[1]) as f:
    raw=f.extractfile("first/episodes.u8").read()
    events=json.load(f.extractfile("first/events.json"))
    summary=json.load(f.extractfile("first/summary.json"))
assert hashlib.sha256(raw).hexdigest()==summary["episode_sha256"]
offset=0
values=defaultdict(lambda:[0,0])
for phase,stream,arm,seed,block,env,n in events:
    stop=offset+3*n
    block_data=raw[offset:stop]
    assert len(block_data)==3*n
    if phase=="cal":
        key="reference" if stream=="reference" else f"{arm}:{seed}"
        values[key][0]+=sum(block_data[1::3])
        values[key][1]+=n
    offset=stop
assert offset==len(raw)
nr,dr=values.pop("reference")
assert dr==192 and all(v[1]==dr for v in values.values())
result={}
for k,(num,denom) in sorted(values.items()):
    w=min(num/nr,1.)
    assert abs(w-summary["calibration_weights"][k])<1e-14
    result[k]={"candidate_mean_down":num/denom,"raw_ratio":num/nr,"weight":w,
               "residual_after_clip":max(0,num-nr)/denom}
print(json.dumps({"reference_mean_down":nr/dr,"rows":result},indent=2,sort_keys=True))
