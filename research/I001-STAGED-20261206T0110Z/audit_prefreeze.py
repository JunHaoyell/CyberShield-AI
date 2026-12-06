import csv,gzip,json
from pathlib import Path
import sys
import numpy as np
from staged import METHODS,load_checkpoint,names
root=Path(sys.argv[1]); dry=sys.argv[2]=="dry"
load_checkpoint(root,"calibration",dry)
assert not (root/"id.csv").exists() and not (root/"ood.csv").exists()
read=lambda n: json.loads((root/n).read_text())
f=read("fit-keys.json"); c=read("calibrate-keys.json")
assert {x[1] for x in f}=={"train","dual_probe"}
assert {x[1] for x in c}=={"calibration"}
assert not {x[2] for x in f}&{x[2] for x in c}
expected=6 if dry else 72
assert len(read("weights.json"))==expected==len(names(dry))
ntrain=nprobe=ncal=0
for k in METHODS+["calibration"]:
    stem=k+"-train" if k in METHODS else k
    data=np.frombuffer(gzip.decompress((root/(stem+".u8.gz")).read_bytes()),dtype=np.uint8).reshape(-1,3)
    offset=0
    for row in csv.DictReader((root/(stem+".csv")).open()):
        n=int(row["n"])
        selected=data[offset:offset+n]
        assert len(selected)==n and np.all(selected[:,1]<=5)
        assert list(selected.sum(axis=0))==[int(row[x]) for x in ("risk","down","starts")]
        offset+=n
        if row.get("source")=="fit": ntrain+=n
        elif row.get("source")=="greedy_probe": nprobe+=n
        else: ncal+=n
    assert offset==len(data)
assert ntrain==expected*(48 if dry else 1536)
assert nprobe==(2*4*16 if dry else 24*24*96)
assert ncal==(expected+4)*(3*2*16 if dry else 3*8*256)
print(json.dumps({"dry":dry,"models":expected,"training":ntrain,"dual_probe":nprobe,
                  "calibration":ncal,"fit_keys":len(f),"calibration_keys":len(c),
                  "id_ood_generated":False},indent=2))
