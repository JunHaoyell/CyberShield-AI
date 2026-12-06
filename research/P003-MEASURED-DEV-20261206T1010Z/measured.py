"""P003 development-only measured rollout ledger. No formal ID/OOD generation."""
import csv, hashlib, json, os, platform, sys, time
from collections import Counter
from pathlib import Path
import numpy as np
from source_sim import Tape, Rule, REGIMES, T, B
from rl import Agent, episode, STEP_DUAL, SOFT
from actor import Actor, batch

ARMS={"fixed_q":(160,0),"greedy_probe_q":(64,96),"shielded_actor":(160,0)}
SEEDS=(390001,390002)
BATCHES=24
RULE_GRID=tuple(Rule("belief",b,p) for b in (.70,.80) for p in (.25,.50))
ENVS=tuple(REGIMES)
ALLOW={"fit":("learn","probe"),"tune":("rule_grid",),"cal":("candidate","reference")}
events=[]
keys={}
rows=[]
timing=[]

def rng(phase,stream,env,block,ch,seed=None):
    if phase not in ALLOW or stream not in ALLOW[phase] or env not in REGIMES:
        raise ValueError("unregistered development phase/stream/regime")
    token=hashlib.sha256(json.dumps(["P003-development-only",phase,stream,env,block,ch,seed],separators=(",",":")).encode()).hexdigest()
    keys.setdefault(phase,set()).add(token)
    return np.random.default_rng(int(token,16))

def tape(phase,stream,env,block,n,seed=None):
    arrays=[rng(phase,stream,env,block,ch,seed).random(shape) for ch,shape in
            zip(("initial","alarm","transition","duration"),((n,),)+( (T,n),)*3,strict=True)]
    for a in arrays: a.flags.writeable=False
    return Tape(*arrays)

def measured(phase,stream,arm,seed,block,env,draws,fn):
    if phase not in ALLOW or stream not in ALLOW[phase]:
        raise ValueError("unregistered rollout")
    start=time.perf_counter_ns()
    out=fn()
    elapsed=time.perf_counter_ns()-start
    n=draws.alarm.shape[1]
    if out.shape != (n,3) or np.any(out<0) or np.any(out[:,1]>B):
        raise AssertionError("returned rows/values/budget")
    events.append((phase,stream,arm,seed,block,env,n))
    timing.append(elapsed)
    rows.extend(map(tuple,out.tolist()))
    return out

def run(root):
    root.mkdir(exist_ok=False)
    models={}
    for name,(learn,probe) in ARMS.items():
        for seed in SEEDS:
            a=Actor.make(rng("fit","learn",ENVS[0],0,"actor-init",seed)) if name=="shielded_actor" else Agent.make("adaptive" if probe else "fixed")
            baseline=np.zeros(T)
            for i in range(BATCHES):
                env=ENVS[i%len(ENVS)]
                rates=REGIMES[env]
                draws=tape("fit","learn",env,i,learn,seed)
                if probe:
                    pt=tape("fit","probe",env,i,probe,seed)
                    frozen=a.q.copy()
                    diag=measured("fit","probe",name,seed,i,env,pt,lambda:episode(pt,rates,a))
                    np.testing.assert_array_equal(frozen,a.q)
                if name=="shielded_actor":
                    u=rng("fit","learn",env,i,"actor-action",seed).random((T,learn))
                    def step():
                        nonlocal baseline
                        out,baseline,_=batch(draws,rates,a,u,baseline)
                        return out
                    measured("fit","learn",name,seed,i,env,draws,step)
                else:
                    rr=rng("fit","learn",env,i,"q-exploration",seed)
                    eps=.65-.55*i/(BATCHES-1)
                    measured("fit","learn",name,seed,i,env,draws,lambda:episode(draws,rates,a,rng=rr,epsilon=eps))
                    if probe: a.dual=float(np.clip(a.dual+STEP_DUAL*(diag[:,1].mean()-SOFT),0.,8.))
            models[name,seed]=a
    counts=Counter()
    for phase,stream,arm,seed,idx,env,n in events: counts[arm,seed,stream]+=n
    for name,(learn,probe) in ARMS.items():
        for seed in SEEDS:
            assert counts[name,seed,"learn"]==learn*BATCHES
            assert counts[name,seed,"probe"]==probe*BATCHES
    # Equal trial exposure within the fixed rule-family grid, not a cross-family tuning claim.
    scores={}
    for rule in RULE_GRID:
        data=[]
        for i,env in enumerate(ENVS):
            t=tape("tune","rule_grid",env,i,64)
            data.append(measured("tune","rule_grid",rule.label,0,i,env,t,lambda:episode(t,REGIMES[env],rule)))
        scores[rule.label]=np.concatenate(data).mean(axis=0).tolist()
    rule=min(RULE_GRID,key=lambda x:(scores[x.label][0],x.label))
    totals=Counter()
    for i,env in enumerate(ENVS):
        t=tape("cal","reference",env,i,64)
        totals["reference"]+=int(measured("cal","reference",rule.label,0,i,env,t,lambda:episode(t,REGIMES[env],rule))[:,1].sum())
        # Candidate and reference use the SAME exogenous tape for variance reduction.
        for (name,seed),a in models.items():
            if name=="shielded_actor":
                u=rng("cal","candidate",env,i,"actor-action",seed).random((T,64))
                call=lambda:batch(t,REGIMES[env],a,u)
            else:
                call=lambda:episode(t,REGIMES[env],a)
            totals[f"{name}:{seed}"]+=int(measured("cal","candidate",name,seed,i,env,t,call)[:,1].sum())
    assert totals["reference"]>0
    phases=tuple(keys)
    assert all(not(keys[p]&keys[q]) for i,p in enumerate(phases) for q in phases[:i])
    assert all(e[0] in {"fit","tune","cal"} for e in events)
    try: rng("id","reference",ENVS[0],0,"initial")
    except ValueError: pass
    else: raise AssertionError("formal phase accepted")
    assert len(rows)==sum(x[-1] for x in events)
    assert all(d<=B for _,d,_ in rows)
    assert all(sum(1 for e in events if e[0]=="tune" and e[2]==r.label)==3 for r in RULE_GRID)
    phase_counts={p:sum(e[-1] for e in events if e[0]==p) for p in phases}
    assert phase_counts=={"fit":23040,"tune":768,"cal":1344},phase_counts
    assert all(np.isfinite(getattr(a,"theta",getattr(a,"q",None))).all() for a in models.values())
    for k,v in (("events.json",events),("keys.json",{p:sorted(keys[p]) for p in phases})):
        (root/k).write_text(json.dumps(v,sort_keys=True,separators=(",",":"))+"\n")
    (root/"episodes.u8").write_bytes(np.array(rows,dtype=np.uint8).tobytes())
    with (root/"timing.csv").open("w",newline="") as f:
        w=csv.writer(f);w.writerow(["phase","stream","arm","seed","block","env","trajectories","rollout_call_ns"])
        w.writerows([(*e,ns) for e,ns in zip(events,timing,strict=True)])
    report={"phase_episodes":phase_counts,"phase_keys":{p:len(keys[p]) for p in phases},
            "rows":len(rows),"call_count":len(events),"hard_violations":sum(d>B for _,d,_ in rows),
            "call_by_seed":{f"{a}:{s}:{k}":counts[a,s,k] for a in ARMS for s in SEEDS for k in ("learn","probe")},
            "dev_rule":rule.label,"rule_dev_scores":scores,
            "calibration_weights":{k:min(v/totals["reference"],1.) for k,v in sorted(totals.items()) if k!="reference"},
            "episode_sha256":hashlib.sha256((root/"episodes.u8").read_bytes()).hexdigest()}
    (root/"summary.json").write_text(json.dumps(report,indent=2,sort_keys=True)+"\n")
    print("Python",platform.python_version(),"NumPy",np.__version__,platform.machine(),platform.system(),
          "CPU visible",os.cpu_count(),flush=True)
    print(json.dumps(report,sort_keys=True))

if __name__=="__main__":
    run(Path(sys.argv[1]))
