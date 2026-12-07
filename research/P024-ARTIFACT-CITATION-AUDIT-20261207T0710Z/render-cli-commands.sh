set -euo pipefail
cd "${1:?provide prepared fixture root}"
git -C repo init -q
git -C repo add .
git -C repo -c user.name=Fixture -c user.email=fixture@local commit -qm 'Exact seven blobs from P022 snapshot'
git -C repo rev-parse HEAD
python3 - <<'PY'
import json, subprocess
from pathlib import Path
m=json.loads(Path("manifest.json").read_text())
m["snapshot"]=subprocess.check_output(["git","-C","repo","rev-parse","HEAD"],text=True).strip()
for v in m["files"].values():
    assert subprocess.check_output(["git","-C","repo","rev-parse","HEAD:"+v["path"]],text=True).strip()==v["blob"],v
print("Manifest blob identity: 7/7")
Path("manifest.local.json").write_text(json.dumps(m))
PY
node render.mjs repo manifest.local.json out1
node render.mjs repo manifest.local.json out2
diff -qr out1 out2
diff -qr expected out1
(cd out1; sha256sum derived-values.json results-tables.md figures/*.svg)
python3 - <<'PY'
from pathlib import Path
import xml.etree.ElementTree as ET
ns={"s":"http://www.w3.org/2000/svg"}
for p,n in ((Path("out1/figures/id-risk.svg"),6),(Path("out1/figures/actor-ablation.svg"),4)):
    root=ET.parse(p).getroot()
    pts=root.findall(".//s:circle",ns)
    assert len(pts)==n,(p,len(pts))
    assert len({(x.attrib["cx"],x.attrib["cy"]) for x in pts})==n
    print(f"{p.name}: valid XML, {n} distinct data markers")
rows=Path("out1/results-tables.md").read_text().splitlines()
assert sum(l.startswith(("| P013", "| P019")) for l in rows)==12
print("Result table: 12 data rows")
PY
