"""Final integrity cross-check for the bounded synthetic V3.0 evidence."""
import ast
import hashlib
import json
import re
from pathlib import Path
from statistics import mean

ROOT=Path(".")
def read(n):return (ROOT/n).read_text()
def load(n):return json.loads(read(n))
def gitblob(x):
    return hashlib.sha1(b"blob "+str(len(x)).encode()+b"\x00"+x).hexdigest()

sources=load("source-manifest.json")
imports=set()
safe={"__future__","argparse","ast","collections","contract","csv","dataclasses",
      "fractions","functools","gzip","hashlib","html","itertools","json","numpy",
      "pathlib","random","re","scipy","sys","typing","unittest","xml",
      "actor","availability","model","rl","source_sim","tempfile","warnings",
      "statistics","math","staged"}
disallowed_calls={"eval","exec","compile","__import__","system","popen","spawn",
                  "urlopen","connect","sendall","sendto","run_command"}
for row in sources:
    p=ROOT/"source"/row["path"]
    b=p.read_bytes()
    assert gitblob(b)==row["git_blob"]
    src=ast.parse(b)
    seed_sequences={target.id for n in ast.walk(src) if isinstance(n,ast.Assign) and isinstance(n.value,ast.Call) and ast.unparse(n.value.func)=="np.random.SeedSequence" for target in n.targets if isinstance(target,ast.Name)}
    for node in ast.walk(src):
        if isinstance(node,ast.Import):imports.update(a.name.split(".")[0] for a in node.names)
        if isinstance(node,ast.ImportFrom) and node.module:imports.add(node.module.split(".")[0])
        if isinstance(node,ast.Call):
            callee=node.func
            name=callee.id if isinstance(callee,ast.Name) else callee.attr if isinstance(callee,ast.Attribute) else ""
            is_rng_child=(name=="spawn" and isinstance(callee,ast.Attribute) and isinstance(callee.value,ast.Name) and callee.value.id in seed_sequences)
            assert name not in disallowed_calls or is_rng_child,(row["path"],name)
assert imports<=safe, imports-safe

p=load("plan.json");d=load("analyzed.json")
assert (p["horizon"],p["hard_budget"],len(set(p["training_seed_ids"])))==(100,5,24)
assert set(p["regimes"]["train"]).isdisjoint(p["regimes"]["ood"])
assert len({x["domain"] for x in p["partitions"].values()})==5
assert p["analysis_unit"]=="independent_training_seed_conditioned_on_fixed_batteries"
assert list(d["ID_Holm"].values())==[1.,1.,1.]
summary={}
for split in ("id","ood"):
    assert d["data_audit"][split+"_episode_rows"]==700416
    assert d["data_audit"][split+"_violations"]==d["data_audit"][split+"_max_excess"]==0
    summary[split]={}
    for k,v in d[split]["all"]["methods"].items():
        x=v["seed_rows"]
        assert [int(y[0]) for y in x]==p["training_seed_ids"]
        for i,stat in ((1,"risk"),(2,"down"),(5,"risk_delta"),(6,"down_delta")):
            assert abs(mean(z[i] for z in x)-v[stat]["mean"])<1e-12
        summary[split][k]={"seed_count":len(x),"risk_delta":v["risk_delta"]["mean"],
                           "downtime_delta":v["down_delta"]["mean"]}

gate=[m.groups() for m in re.finditer(r"^\| (G\d\d) \| (PASS|UNVERIFIED) \|",read("ledger.md"),re.M)]
assert [k for k,_ in gate]==[f"G{i:02d}" for i in range(1,21)]
assert sum(v=="PASS" for _,v in gate)==19
assert gate[-1]==("G20","UNVERIFIED")

m=load("manuscript-audit.json")
assert (m["title_plus_sections"],m["verified_bibliographic_entries"],m["figure_links"])==(21,9,3)
s=load("stress.json")
assert s["slow_underdeclared/adaptive/hard"]["violations"]==283
assert s["slow_correct_bound/adaptive/hard"]["violations"]==0
ptext=read("MANUSCRIPT.md")
assert "not peer reviewed or submitted" in ptext and "No real system, telemetry" in ptext
replay=read("replay.log")
assert len(re.findall(r": OK$",replay,re.M))==8
assert "cmp expected-fit-seal.json frozen/fit-seal.json" in replay
assert "cmp expected-calibration-seal.json frozen/calibration-seal.json" in replay
fit=load("fit-seal.json");cal=load("calibration-seal.json")
assert fit["code"]==cal["code"] and len(fit["artifacts"])==11 and len(cal["artifacts"])==5
assert hashlib.sha256((ROOT/"fit-seal.json").read_bytes()).hexdigest()==cal["artifacts"]["fit-seal.json"]
assert hashlib.sha256((ROOT/"calibration-seal.json").read_bytes()).hexdigest()==(
    "cbf6d54e44667c2c831431b491c440c33c0b3ecd28d1fdb7c8dca88dc3c376aa")
print(json.dumps({"source_scripts_checked":len(sources),"allowlisted_imports":sorted(imports),
                  "prior_gates_passing":19,"unique_replay_hash_checks":8,
                  "seed_and_metric_reconciliation":summary,"stress_bound_failure_preserved":True,
                  "manuscript_traceability":m},indent=2))
