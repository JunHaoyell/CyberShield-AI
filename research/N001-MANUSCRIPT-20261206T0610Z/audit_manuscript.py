import csv,json,re,sys
from pathlib import Path

p=Path("MANUSCRIPT.md").read_text()
assert p.startswith("# CyberShield AI:")
sections=[int(x) for x in re.findall(r"^## (\d+)\.",p,re.M)]
assert sections==list(range(2,22))
before,after=p.split("## 20. References")
refs=json.loads(Path("references.json").read_text())
numbers={x[0] for x in refs}
used={x for group in re.findall(r"\[(R\d+(?:, R\d+)*)\]",before)
      for x in group.split(", ")}
assert used==numbers
for k,c,url,_,note in refs:
    assert f"{k}. {c} [Source]({url})" in after
links=json.loads(Path("artifact-links.json").read_text())
for path,sha in links:
    assert path in p and re.fullmatch(r"[0-9a-f]{40}",sha)
assert len(links)==11
assert len(re.findall(r"!\[Figure \d+",p))==3
trace=[]
with open("id_risk.tsv") as f:
    for row in csv.DictReader(f,delimiter="\t"):
        m=tuple(float(row[x]) for x in ("risk_delta","bootstrap95_lo","bootstrap95_hi","down_delta","holm_p"))
        fmt=lambda v:f"{v:+.3f}".replace("-","−")
        assert f"| {row['label']} | {fmt(m[0])} | [{m[1]:.3f}, {m[2]:.3f}] | {fmt(m[3])} | {m[4]:.3f} |" in p
        trace.append((row["method"],m))
with open("shield_stress.tsv") as f:
    for row in csv.DictReader(f,delimiter="\t"):
        if int(row["violations"])>0:
            count=f"{int(row['violations']):,}/{int(row['episodes']):,}"
            assert count in p
            trace.append((row["cell"],count))
with open("fairness_workload.tsv") as f:
    rows=list(csv.DictReader(f,delimiter="\t"))
    for key in ("seeds","learning_trajectories_per_seed"):
        assert len({v[key] for v in rows})==1
        assert f"{int(rows[0][key]):,}" in p
    assert f"{max(int(r['additional_probe_trajectories_per_seed']) for r in rows):,}" in p
print(json.dumps({"title_plus_sections":1+len(sections),"verified_bibliographic_entries":len(used),
                  "existing_artifact_paths":len(links),"traced_primary_and_stress_rows":len(trace),
                  "figure_links":3},indent=2))
