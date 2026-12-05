"""Diagnose epsilon-driven downtime inflation in the isolated E001 model."""
import csv
import gzip
import json
from pathlib import Path
import numpy as np
from rl import Agent, SOFT, STEP_DUAL, episode
from source_sim import Rule, REGIMES, make_tape

SEEDS=(17,29,43,59,73,97)
BATCHES,N,PROBE_N=24,64,96

def seed_rng(*parts):
    return np.random.default_rng(np.random.SeedSequence(parts))

def adaptive(seed, mode, diagnostics):
    agent=Agent.make("adaptive")
    for i in range(BATCHES):
        env=tuple(REGIMES)[i%len(REGIMES)]
        rates=REGIMES[env]
        train=make_tape("train",1000+seed*100+i,env,N)
        probe=make_tape("train",50000+seed*100+i,env,PROBE_N)
        eps=max(.10,.65-.55*i/(BATCHES-1))
        # Two policies evaluated without modifying the same frozen Q table.
        greedy=episode(probe,rates,agent)
        exploratory=episode(probe,rates,agent,epsilon=eps,
                           behavior_rng=seed_rng(20261205,seed,i,807))
        old=agent.dual
        used=episode(train,rates,agent,epsilon=eps,
                     rng=seed_rng(20261205,seed,i,886))
        # In both interventions keep training tapes, Q updates and optimizer fixed;
        # update lambda from either exploratory training or separate greedy probe.
        measured={"original":used,"epsilon_probe":exploratory,"greedy_probe":greedy}[mode][:,1].mean()
        agent.dual=float(np.clip(old+STEP_DUAL*(measured-SOFT),0,8))
        diagnostics.writerow([seed,mode,i,env,eps,PROBE_N,
          *map(int,greedy.sum(axis=0)),*map(int,exploratory.sum(axis=0)),
          int(used[:,1].sum()),old,agent.dual])
    return agent

def main():
    agents={}
    with open("diagnostics.csv","w",newline="") as f:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["seed","mode","batch","regime","epsilon","probe_n",
                    "greedy_risk","greedy_down","greedy_starts",
                    "exp_risk","exp_down","exp_starts","train_down","lambda_before","lambda_after"])
        for s in SEEDS:
            for m in ("original","epsilon_probe","greedy_probe"):
                agents[f"{m}_{s}"]=adaptive(s,m,w)
    with gzip.GzipFile("q_tables.f64.gz","wb",mtime=0) as f:
        for a in agents.values():
            f.write(a.q.astype("<f8").tobytes())
    totals={}
    with open("evaluation.csv","w",newline="") as f, gzip.GzipFile("validation.u8.gz","wb",mtime=0) as raw:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["policy","regime","block","n","risk_sum","down_sum","starts_sum","violations"])
        policies={**agents,"d001_rule":Rule("belief",.8,.5)}
        for env,rates in REGIMES.items():
            for i in (150,151,152,153,170,171,172,173):
                tape=make_tape("validation",i,env,256)
                for name,p in policies.items():
                    a=episode(tape,rates,p)
                    s=a.sum(axis=0)
                    w.writerow([name,env,i,256,*s,int((a[:,1]>5).sum())])
                    raw.write(a.astype(np.uint8).tobytes())
                    # First four blocks audit E001 only, not new development estimate.
                    if i>=170:
                        totals.setdefault(name,np.zeros(3,dtype=np.int64))[:] += s
    s={"seeds":SEEDS,"q_order":list(agents),
       "q_shape":next(iter(agents.values())).q.shape,
       "final_duals":{k:a.dual for k,a in agents.items()},
       "new_dev_sums_3072_episodes_each":{k:list(map(int,v)) for k,v in totals.items()}}
    Path("summary.json").write_text(json.dumps(s,indent=2)+"\n")

if __name__=="__main__":
    main()
