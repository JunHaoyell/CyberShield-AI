"""V3 development pilot; no ID/OOD confirmation inputs are generated."""
import csv
import gzip
import json
from pathlib import Path
import numpy as np
from source_sim import REGIMES, Rule, make_tape
from rl import episode, fit

SEEDS=(17,29,43,59,73,97)
BATCHES,TRAIN_N,VAL_N,VAL_BLOCKS=24,64,256,4
BASE={"never":Rule("never"),"alarm":Rule("alarm"),
      "d001_fixed":Rule("belief",.8),"d001_adaptive":Rule("belief",.8,.5)}


def main():
    agents={}
    with open("training.csv","w",newline="") as stream:
        w=csv.writer(stream,lineterminator="\n")
        w.writerow(["seed","mode","batch","regime","n","risk_sum","down_sum","start_sum",
                    "lambda_before","lambda_after","epsilon"])
        for seed in SEEDS:
            for mode in ("fixed","adaptive"):
                a,rows=fit(seed,mode,BATCHES,TRAIN_N)
                w.writerows(rows)
                agents[f"q_{mode}_{seed}"]=a
    with gzip.GzipFile("q_tables.f64.gz","wb",mtime=0) as raw:
        for a in agents.values():
            raw.write(a.q.astype("<f8").tobytes())
    totals={}
    with open("evaluation.csv","w",newline="") as stream, gzip.GzipFile("evaluation.u8.gz","wb",mtime=0) as raw:
        w=csv.writer(stream,lineterminator="\n")
        w.writerow(["regime","block","policy","n","risk_sum","down_sum","start_sum","violations"])
        all_policies={**BASE,**agents}
        for env,rates in REGIMES.items():
            for j in range(VAL_BLOCKS):
                d=make_tape("validation",150+j,env,VAL_N)
                for name,p in all_policies.items():
                    out=episode(d,rates,p)
                    raw.write(out.astype(np.uint8).tobytes())
                    sums=out.sum(axis=0)
                    w.writerow([env,150+j,name,VAL_N,*sums,int((out[:,1]>5).sum())])
                    totals.setdefault(name,np.zeros(3,dtype=np.int64))[:] += sums
    s={"train_seeds":SEEDS,"train_episodes_per_agent":BATCHES*TRAIN_N,
       "eval_episodes_per_policy":len(REGIMES)*VAL_BLOCKS*VAL_N,
       "q_table_order":list(agents),"q_table_shape":next(iter(agents.values())).q.shape,
       "final_adaptive_duals":{k:v.dual for k,v in agents.items() if v.mode=="adaptive"},
       "validation_sums":{k:list(map(int,v)) for k,v in totals.items()}}
    Path("summary.json").write_text(json.dumps(s,indent=2)+"\n")


if __name__=="__main__":
    main()
