"""Exact expected finite-horizon costs for abstract stationary two-alert policies."""
import itertools
import numpy as np

def evaluate(policy, p, sensitivity, fpr, horizon=100):
    # Distribution over post-recovery latent risk and previous alert.
    mass=np.zeros((2,2)); mass[0,0]=1
    risk=down=0.
    for _ in range(horizon):
        nxt=np.zeros_like(mass)
        for c,prev in itertools.product(range(2), repeat=2):
            q=1. if c else p
            for latent in range(2):
                a_prob=sensitivity if latent else fpr
                for alert in range(2):
                    w=mass[c,prev]*(q if latent else 1-q)*(a_prob if alert else 1-a_prob)
                    action=policy[2*prev+alert]
                    residual=latent*(1-action)
                    nxt[residual,alert]+=w
                    risk+=w*residual; down+=w*action
        assert np.isclose(nxt.sum(),1)
        mass=nxt
    return risk/horizon,down/horizon

if __name__=='__main__':
    import csv
    from pathlib import Path
    rows=[]
    for name,params in [('nominal',(.03,.8,.08)),('noisy',(.03,.7,.22)),('higher',(.06,.8,.08))]:
        for policy in itertools.product(range(2),repeat=4):
            r,d=evaluate(policy,*params)
            rows.append((name,''.join(map(str,policy)),r,d))
    path=Path('results/raw/exact_policies.csv')
    with path.open('w') as f:
        w=csv.writer(f);w.writerow(['regime','policy','risk','downtime']);w.writerows(rows)
    for name in ['nominal','noisy','higher']:
        feasible=[x for x in rows if x[0]==name and x[3]<=.05]
        print(name,len(feasible),min(feasible,key=lambda x:x[2]))
