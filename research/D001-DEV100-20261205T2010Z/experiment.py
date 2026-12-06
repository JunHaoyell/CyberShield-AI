"""Development only: screen on train blocks and select on validation blocks."""
import csv
import hashlib
import gzip
import itertools
import json
from pathlib import Path
import numpy as np
from sim import Rule, REGIMES, T, B, CHANNELS, make_tape, run

N, BLOCKS = 384, 6
CANDIDATES=[Rule("never"),Rule("alarm")]+[
    Rule("belief",t,p) for t,p in itertools.product((.20,.35,.50,.65,.80),(.0,.25,.50))]
HEAD=["split","environment","block","policy","n","risk_sum","down_sum","starts_sum",
      "violations","mean_risk_delta_alarm","mean_down_delta_alarm","tape_sha256"]


def collect(split, rules, sink, raw):
    totals={r.label:np.zeros(3,dtype=np.int64) for r in rules}
    for env, rates in REGIMES.items():
        for block in range(BLOCKS):
            tape=make_tape(split,block,env,N)
            sha=hashlib.sha256()
            for c in CHANNELS:
                sha.update(getattr(tape,c).astype("<f8",copy=False).tobytes())
            base=run(tape,rates,Rule("alarm"))
            for rule in rules:
                a=base if rule.family=="alarm" else run(tape,rates,rule)
                raw.write(a.astype(np.uint8).tobytes(order='C'))
                s=a.sum(axis=0)
                totals[rule.label]+=s
                diff=(a-base).mean(axis=0)
                sink.writerow((split,env,block,rule.label,N,*s,int((a[:,1]>B).sum()),
                               f"{diff[0]:.12f}",f"{diff[1]:.12f}",sha.hexdigest()))
    return {k:list(map(int,v)) for k,v in totals.items()}


def main():
    with Path("blocks.csv").open("w",newline="") as f, gzip.GzipFile("episodes.u8.gz","wb",mtime=0) as raw:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(HEAD)
        train=collect("train",CANDIDATES,w,raw)
        # Preserve representation of both threshold-only and adaptive rules.
        shortlist=[r for adaptive in (False,True) for r in sorted(
            (r for r in CANDIDATES if r.family=="belief" and bool(r.pressure)==adaptive),
            key=lambda r:(*train[r.label][:2],r.label))[:3]]
        validation=collect("validation",CANDIDATES[:2]+shortlist,w,raw)
    winners={group:min((r for r in shortlist if bool(r.pressure)==adaptive),
                       key=lambda r:(*validation[r.label][:2],r.label)).label
             for group,adaptive in (("fixed",False),("adaptive",True))}
    summary={"horizon":T,"budget":B,"episodes_per_regime_block":N,"blocks":BLOCKS,
             "policies":{"train":len(train),"validation":len(validation)},
             "episodes_per_policy_per_split":N*BLOCKS*len(REGIMES),
             "winners":winners,"validation_totals":validation}
    Path("summary.json").write_text(json.dumps(summary,indent=2)+"\n")


if __name__=="__main__":
    main()
