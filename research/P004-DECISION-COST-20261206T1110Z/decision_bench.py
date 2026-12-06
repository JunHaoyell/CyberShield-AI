"""P004: development-only decision-kernel microbenchmark, no training or evaluation."""
import csv, json, os, platform, sys, time
from collections import Counter
from pathlib import Path
import numpy as np
from source_sim import Rule, B, T
from rl import Agent, indices, mask
from actor import Actor, features, sigmoid

def build(n):
    # Random public states only, with legal countdown/spent pairs.
    rng=np.random.default_rng(481004+n)
    t=48
    b=rng.random(n); alarm=rng.random(n)<.4
    spent=rng.integers(0,B+1,n)
    left=((spent>0)&(spent<B)&(rng.random(n)<.2)).astype(int)
    u=rng.random(n)
    q=Agent.make("fixed").q
    q[:]=rng.normal(size=q.shape)
    a=Actor.make(rng)
    rules={"never":Rule("never"),"fixed_rule":Rule("belief",.8),
           "adaptive_rule":Rule("belief",.8,.5)}
    def gate(): return mask(t,T,spent,left,B)
    def q_action():
        pair=q[indices(t,T,spent,left,b,alarm)]
        return gate()&(pair[:,1]>pair[:,0])
    def actor_action():
        return gate()&(u<sigmoid(features(b,alarm,t,T,spent,B)@a.theta))
    def rule_action(r):
        return gate()&r.requests(alarm,b,t,T,spent,B)
    kernels={"q_shared":q_action,"actor":actor_action}
    kernels.update({label:(lambda r=r:rule_action(r)) for label,r in rules.items()})
    expected={k:[] for k in kernels}
    decisions={k:fn() for k,fn in kernels.items()}
    # Hand-coded scalar cross-check of the same documented policy formula.
    for j in range(n):
        allowed=left[j]==0 and spent[j]+2<=B
        ix=(t*10//T,spent[j],left[j],min(9,int(10*b[j])),int(alarm[j]))
        scarcity=max(0.,1-t/T-(B-spent[j])/B)
        phi=[1.,b[j],alarm[j],t/T,(B-spent[j])/B,scarcity,b[j]*scarcity,b[j]*t/T]
        p=1/(1+np.exp(-sum(x*y for x,y in zip(phi,a.theta,strict=True))))
        expected["q_shared"].append(allowed and q[ix+(1,)]>q[ix+(0,)])
        expected["actor"].append(allowed and u[j]<p)
        expected["never"].append(False)
        expected["fixed_rule"].append(allowed and b[j]>=.8)
        expected["adaptive_rule"].append(allowed and b[j]>=min(1.,.8+.5*scarcity))
    for k in kernels:
        np.testing.assert_array_equal(decisions[k],expected[k])
        assert not np.any(decisions[k]&~gate())
    return kernels,{k:int(np.count_nonzero(v)) for k,v in decisions.items()},5*n

def run(out):
    out.mkdir(exist_ok=False)
    benches=[]
    reps=400; cycles=20
    totals={}; verified=0
    rng=np.random.default_rng(481005)
    for n in (1,16,160):
        kernels,totals[n],checked=build(n);verified+=checked
        names=tuple(kernels)
        for fn in kernels.values():
            for _ in range(100):fn()
        for cycle in range(cycles):
            for p,i in enumerate(rng.permutation(len(names))):
                name=names[i]; fn=kernels[name]
                a=time.perf_counter_ns()
                for _ in range(reps):fn()
                benches.append((n,cycle,p,name,reps,time.perf_counter_ns()-a))
    assert len(benches)==300
    assert all(v==cycles for v in Counter((a,d) for a,b,c,d,e,f in benches).values())
    with (out/"timings.csv").open("w",newline="") as f:
        w=csv.writer(f);w.writerow(("states","cycle","position","kernel","reps","elapsed_ns"));w.writerows(benches)
    result={"scalar_checks":verified,"positive_decisions":totals,
            "timed_invocations":sum(row[-2] for row in benches),"medians_ns_per_call":{}}
    for n in (1,16,160):
        for k in sorted({row[3] for row in benches}):
            x=[row[-1]/row[-2] for row in benches if row[0]==n and row[3]==k]
            result["medians_ns_per_call"][f"{n}:{k}"]={"median":round(float(np.median(x)),1),
                "p10":round(float(np.quantile(x,.1)),1),"p90":round(float(np.quantile(x,.9)),1)}
    (out/"summary.json").write_text(json.dumps(result,indent=2,sort_keys=True)+"\n")
    print("Python",platform.python_version(),"NumPy",np.__version__,platform.machine(),platform.system(),
        "CPU visible",os.cpu_count(),flush=True)
    print(json.dumps(result,sort_keys=True))

if __name__=="__main__": run(Path(sys.argv[1]))
