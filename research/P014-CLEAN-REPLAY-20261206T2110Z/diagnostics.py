"""Post-fit read-only learning curves and frozen-policy decision overhead."""
import csv,json,math,statistics,sys,time
from collections import defaultdict
from pathlib import Path
import numpy as np
from stage import PLAN,MODES,RULES,read_models,open_seal,digest
from rl import indices,mask
from actor import Actor,features,sigmoid

root=Path(sys.argv[1]); dest=Path(sys.argv[2]); dest.mkdir(exist_ok=False)
lock=json.loads(Path("frozen-inputs.json").read_text())
open_seal(root,"fit",False,lock["fit"])
models=read_models(root)
events=json.loads((root/"events.json").read_text())
rows=defaultdict(lambda:[0,0,0])
with (dest/"training-costs.csv").open("w",newline="") as f:
    w=csv.writer(f,lineterminator="\n")
    w.writerow(["method","phase","rollouts","rollout_wall_seconds","scalar_parameter_count"])
    elapsed=defaultdict(int)
    calls=defaultdict(int)
    with (root/"timing.csv").open() as h:
        for line,e in zip(csv.DictReader(h),events,strict=True):
            k=(e["model"],e["partition"])
            elapsed[k]+=int(line["elapsed_ns"]);calls[k]+=e["n"]
    for (m,p),ns in sorted(elapsed.items()):
        a=models[m,PLAN["training_seed_ids"][0]]
        dim=(a.theta if isinstance(a,Actor) else a.q).size
        w.writerow([m,p,calls[m,p],ns/1e9,dim])
for e in events:
    if e["partition"]!="learning_diagnostic":continue
    v=rows[e["model"],e["seed"],e["checkpoint"]]
    v[0]+=e["n"];v[1]+=e["sums"][0];v[2]+=e["sums"][1]
assert len(rows)==72*4 and all(v[0]==384 for v in rows.values())
with (dest/"learning-curve.csv").open("w",newline="") as f:
    w=csv.writer(f,lineterminator="\n"); w.writerow(["method","seed","batches","learn_episodes","probe_episodes","risks_per_100","down_per_100"])
    for (m,s,k),(n,r,d) in sorted(rows.items()):
        l,p=PLAN["training_episodes_per_batch_by_arm"][m]
        w.writerow([m,s,k,l*k,p*k,r/n,d/n])
status={}
for m in MODES:
    status[m]={}
    for k in (6,12,18,24):
        rs=[(r/n,d/n) for (q,s,c),(n,r,d) in rows.items() if c==k and q==m]
        status[m][str(k)]={"risk_mean":statistics.mean(a for a,b in rs),"down_mean":statistics.mean(b for a,b in rs)}
actions=[]
rng=np.random.default_rng(14120617)
names=tuple(RULES)+tuple(f"{m}:{s}" for m,s in models)
for n in (1,128):
    t,H,B=48,100,5
    alarms=rng.random(n)<.4; belief=rng.random(n); spent=rng.integers(0,6,n)
    left=((spent>0)&(spent<5)&(rng.random(n)<.25)).astype(int)
    u=rng.random(n)
    def kernel(name):
        if name in RULES:
            rule=RULES[name]
            return lambda:rule.requests(alarms,belief,t,H,spent,B)&mask(t,H,spent,left,B)
        m,s=name.split(":");p=models[m,int(s)]
        if isinstance(p,Actor):
            return lambda:(u<sigmoid(features(belief,alarms,t,H,spent,B)@p.theta))&mask(t,H,spent,left,B)
        def q_policy():
            q=p.q[indices(t,H,spent,left,belief,alarms)]
            return (q[:,1]>q[:,0])&mask(t,H,spent,left,B)
        return q_policy
    kernels={name:kernel(name) for name in names}
    for func in kernels.values():
        x=func()
        assert x.shape==(n,) and not np.any(x&~mask(t,H,spent,left,B))
        for _ in range(20):func()
    for k in range(7):
        for at,i in enumerate(rng.permutation(len(names))):
            m=names[i];func=kernels[m];start=time.perf_counter_ns()
            for _ in range(60):func()
            actions.append([n,k,at,m,60,time.perf_counter_ns()-start])
with (dest/"decision-cost-raw.csv").open("w",newline="") as f:
    w=csv.writer(f,lineterminator="\n");w.writerow(["states","repeat","position","policy","iterations","elapsed_ns"]);w.writerows(actions)
assert len(actions)==2*7*77
latency={}
latency_by=defaultdict(list)
for n,k,at,label,count,ns in actions:latency_by[(n,label)].append(ns/count)
by_method=defaultdict(list)
for (n,label),samples in latency_by.items():by_method[n,label.split(":")[0]].append(statistics.median(samples))
for (n,m),values in by_method.items():latency[f"{n}:{m}"]={"median_ns_per_call":statistics.median(values),"policies":len(values)}
out={"diagnostic_model_checkpoints":len(rows),"decision_batches":len(actions),"decision_total_calls":sum(x[-2] for x in actions),"mean_learning_curve":status,"decision_overhead":latency}
(dest/"summary.json").write_text(json.dumps(out,sort_keys=True,indent=2)+"\n")
print(json.dumps(out,sort_keys=True,indent=2))
