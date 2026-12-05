"""Synthetic defensive RL pilot; no networking, no real attack actions.
Python 3 standard library only. All probabilities are illustrative assumptions.
"""
import random, statistics, csv, pathlib
H=100; EPISODES=1000; SEEDS=range(5); BUDGET=.05
REGIMES={'nominal':(.03,.8,.08),'noisy alerts':(.03,.7,.22),'higher incident rate':(.06,.8,.08)}

def episode(rng, params, policy, learn=None):
    p, sensitivity, fpr=params
    compromised=False; previous=0; residual=down=false=0
    for _ in range(H):
        compromised = compromised or rng.random()<p
        alert=int(rng.random() < (sensitivity if compromised else fpr))
        state=2*previous+alert
        action=policy(state)
        down+=action; false+=int(action and not compromised)
        if action: compromised=False
        residual+=int(compromised)
        if learn: learn(state,action,int(compromised),alert)
        previous=alert
    return residual/H,down/H,false/H

def train(seed, adaptive):
    rng=random.Random(seed); q=[[0.,0.] for _ in range(4)]; lam=.25
    for ep in range(EPISODES):
        last=None
        eps=max(.03,.35*(1-ep/EPISODES))
        def policy(s):
            nonlocal last
            if last is not None:
                ps,pa,r=last
                q[ps][pa]+=.08*(r+.9*max(q[s])-q[ps][pa])
            return rng.randrange(2) if rng.random()<eps else int(q[s][1]>q[s][0])
        def learn(s,a,c,alert):
            nonlocal last
            last=(s,a,-c-lam*a)
        _,down,_=episode(rng, REGIMES['nominal'],policy,learn)
        s,a,r=last; q[s][a]+=.08*(r-q[s][a])
        if adaptive: lam=max(0.,min(15.,lam+.15*(down-BUDGET)))
    return q,lam

def main():
    rows=[]
    for seed in SEEDS:
        fixed,_=train(seed,False); adaptive,lam=train(seed,True)
        policies={'monitor only':lambda s:0,'alert-triggered':lambda s:s%2,'fixed-cost Q':lambda s:int(fixed[s][1]>fixed[s][0]),'adaptive-cost Q':lambda s:int(adaptive[s][1]>adaptive[s][0])}
        for j,(regime,params) in enumerate(REGIMES.items()):
            for name,policy in policies.items():
                rng=random.Random(10000+100*seed+j)
                vals=[episode(rng,params,policy) for _ in range(200)]
                means=[statistics.mean(x) for x in zip(*vals)]
                rows.append([seed,regime,name,*means,lam if name=='adaptive-cost Q' else ''])
    path=pathlib.Path(__file__).with_name('cybershield_phase01_results.csv')
    with path.open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['seed','regime','policy','residual_incident_fraction','downtime_fraction','unnecessary_remediation_fraction','final_lambda']);w.writerows(rows)
    for regime in REGIMES:
        print(regime)
        for name in policies:
            subset=[r for r in rows if r[1:3]==[regime,name]]
            print(name, *(round(100*statistics.mean(r[i] for r in subset),2) for i in (3,4,5)))
if __name__=='__main__': main()
