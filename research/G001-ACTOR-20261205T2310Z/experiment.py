import csv,gzip,json
from pathlib import Path
import numpy as np
from actor import fit,batch
from rl import Agent,episode
from source_sim import REGIMES,Rule,make_tape

SEEDS=(17,29,43,59,73,97)
N=256
RULE=Rule("belief",.8,.5)
NEVER=Rule("never")

def main():
    agents={}
    with open("training.csv","w",newline="") as f:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["seed","batch","regime","n","risk","down","starts","grad_l2"])
        for seed in SEEDS:
            agents[f"actor_{seed}"],rows=fit(seed)
            w.writerows(rows)
    params={k:a.theta.tolist() for k,a in agents.items()}
    Path("actor_params.json").write_text(json.dumps(params,indent=2)+"\n")
    prev=json.loads(Path("f001-summary.json").read_text())
    qs=np.frombuffer(gzip.decompress(Path("f001-tables.f64.gz").read_bytes()),
                     dtype="<f8").reshape(-1,*prev["q_shape"])
    qmodels={k:Agent(q,"adaptive") for k,q in zip(prev["q_order"],qs,strict=True)
             if k.startswith("greedy_probe_")}
    stages={"calibration":range(210,214),"development":range(220,224)}
    totals={stage:{} for stage in stages}
    probs={}
    with open("evaluation.csv","w",newline="") as f, gzip.GzipFile("evaluation.u8.gz","wb",mtime=0) as raw:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(["stage","regime","block","policy","n","risk","down","starts","violations"])
        for stage,blocks in stages.items():
            for j in blocks:
                for ei,(env,rates) in enumerate(REGIMES.items()):
                    tape=make_tape("validation",j,env,N)
                    u=np.random.default_rng(np.random.SeedSequence([20261205,j,ei,901])).random((100,N))
                    swap=np.random.default_rng(np.random.SeedSequence([20261205,j,ei,902])).random(N)
                    r=episode(tape,rates,RULE)
                    no=episode(tape,rates,NEVER)
                    out={"rule":r,"never":no}
                    out.update({k:batch(tape,rates,a,u) for k,a in agents.items()})
                    out.update({k:episode(tape,rates,a) for k,a in qmodels.items()})
                    if stage=="development":
                        for key,prob in probs.items():
                            out["mix_"+key]=np.where((swap<prob)[:,None],r,no)
                    for name,a in out.items():
                        v=a.sum(axis=0)
                        totals[stage].setdefault(name,np.zeros(3,dtype=np.int64))[:] += v
                        w.writerow([stage,env,j,name,N,*v,int((a[:,1]>5).sum())])
                        raw.write(a.astype(np.uint8).tobytes())
            if stage=="calibration":
                down=totals[stage]["rule"][1]
                probs={k:min(1.,float(v[1]/down)) for k,v in totals[stage].items()
                       if k.startswith(("actor_","greedy_probe_"))}
    summary={"seeds":SEEDS,"episodes_per_policy_per_stage":3072,
             "match_mixture_rule_probability":probs,
             "totals":{s:{k:v.tolist() for k,v in g.items()} for s,g in totals.items()}}
    Path("summary.json").write_text(json.dumps(summary,indent=2)+"\n")

if __name__=="__main__":
    main()
