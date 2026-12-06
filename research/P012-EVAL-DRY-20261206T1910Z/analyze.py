"""Reconcile sealed tapes and report the preregistered seed-level contrasts."""
import argparse,collections,gzip,json
from fractions import Fraction as F
from pathlib import Path
import numpy as np
from scipy.stats import t
from stage import PLAN,RULES,MODES,choices,digest,HERE,B,write
from evaluate import PARTS,SOURCES

A=PLAN["analysis"]
def hi_tail(hist,alpha=.05):
    target=alpha*float(np.sum(hist))
    if target<=0: raise ValueError("empty distribution")
    todo=target;score=0.
    for k in range(len(hist)-1,-1,-1):
        d=min(todo,hist[k]);score+=k*d;todo-=d
        if todo<=1e-9:break
    if todo>1e-9:raise ValueError("bad tail mass")
    return score/target
def ratio(a,b):return float(a/b) if b else None
def stats(group):
    n,s,h,viol,excess,exmax=group
    return {"n":n,"mean_risk":float(s[0]/n),"mean_down":float(s[1]/n),
       "mean_starts":float(s[2]/n),"unnecessary_start_rate":ratio(s[3],s[2]),
       "false_positive_rate":ratio(s[4],s[6]),"false_negative_rate":ratio(s[5],s[7]),
       "worst_risk":int(np.flatnonzero(h)[-1]),"cvar95":hi_tail(h),
       "violations":float(viol),"violation_rate":ratio(viol,n),
       "mean_excess_all":ratio(excess,n),"mean_excess_conditional":ratio(excess,viol),
       "max_excess":int(exmax)}
def zeros():return [0,np.zeros(8,dtype=np.int64),np.zeros(101,dtype=np.int64),0,0,0]
def add(x,y,w=1.):
    if w==0:return list(x)
    return [x[0]+w*y[0],x[1]+w*y[1],x[2]+w*y[2],x[3]+w*y[3],x[4]+w*y[4],max(x[5],y[5])]
def mix(a,b,w):return add(add(zeros(),a,1-w),b,w)

def p_less(x,b):
    x=np.asarray(x,dtype=float)
    sd=x.std(ddof=1)
    return float(t.cdf((x.mean()-b)/(sd/np.sqrt(len(x))),df=len(x)-1)) if sd else 1.
def adjust(p):
    a=np.asarray(p,dtype=float)
    order=np.argsort(a,kind="stable")
    out=np.empty_like(a)
    out[order]=np.minimum(1,np.maximum.accumulate(a[order]*np.arange(len(a),0,-1)))
    return out.tolist()
def summary(x,idx):
    v=np.asarray(x,dtype=float)
    if len(v)==0:return None
    return {"mean":float(v.mean()),"median":float(np.median(v)),
     "sample_sd":float(v.std(ddof=1)) if len(v)>1 else None,
     "ci95_percentile":np.quantile(v[idx].mean(axis=1),[.025,.975]).tolist() if idx is not None else None}

def read_score(root,seal_token):
    if (root/"FAILED.json").exists() or digest(root/"seal.json")!=seal_token:
        raise ValueError("failed or altered score seal")
    s=json.loads((root/"seal.json").read_text())
    required={"id.raw.gz","ood.raw.gz","keys.json","events.json","weights.json"}
    if s["sources"]!={x:digest(HERE/x) for x in SOURCES} or set(s["artifacts"])!=required or any(digest(root/n)!=h for n,h in s["artifacts"].items()):
        raise ValueError("scoring checksum")
    return s

def run(root,out,token):
    seal=read_score(root,token)
    dry=seal["dry"]
    weights=json.loads((root/"weights.json").read_text())
    events=json.loads((root/"events.json").read_text())
    all_reports={}
    rng=np.random.default_rng(A["bootstrap_seed"])
    idx=rng.integers(0,len(choices(dry)),(A["bootstrap_reps"],len(choices(dry)))) if not dry else None
    methods=[(m,s) for m in MODES for s in choices(dry)]+[(k,None) for k in RULES]
    if set(weights)!={f"{m}:{s}" for m,s in methods if s is not None}:raise ValueError("missing weight")
    if len(events)!=sum(len(v)*(2 if dry else PLAN["partitions"][k]["blocks"])*len(methods) for k,v in PARTS.items()):
        raise ValueError("event count")
    for split,envs in PARTS.items():
        nb,n=(2,16) if dry else (PLAN["partitions"][split]["blocks"],PLAN["partitions"][split]["paths_per_block"])
        raw=gzip.decompress((root/(split+".raw.gz")).read_bytes())
        seen=set();offset=0
        parts=collections.defaultdict(zeros)
        policy=collections.defaultdict(zeros)
        for e in events:
            if e["split"]!=split:continue
            env,b,m,s=e["env"],e["block"],e["method"],e["seed"]
            k=(env,b,m,s)
            if k in seen or env not in envs or (m,s) not in methods or not 0<=b<nb or e["n"]!=n or e["offset"]!=offset:
                raise ValueError("event identity")
            seen.add(k)
            x=np.frombuffer(raw,dtype=np.uint8,count=n*8,offset=offset).reshape(n,8)
            sums=x.sum(axis=0).astype(np.int64)
            if list(map(int,sums))!=e["sums"] or x.max()>100:raise ValueError("trace discrepancy")
            ex=np.maximum(x[:,1].astype(int)-B,0)
            row=[n,sums,np.bincount(x[:,0],minlength=101),int((ex>0).sum()),int(ex.sum()),int(ex.max())]
            parts[env,m,s]=add(parts[env,m,s],row)
            policy[m,s]=add(policy[m,s],row)
            offset+=n*8
        if offset!=len(raw) or len(seen)!=len(envs)*nb*len(methods): raise ValueError("missing rows")
        rows=[]; report={"rows":rows,"method":{},"total_policy_episodes":offset//8,
                         "underlying_violations":sum(int(x[3]) for x in policy.values())}
        report["rules"]={m:stats(policy[m,None]) for m in RULES}
        for m in MODES:
            selected=[]
            valid=True
            for s in choices(dry):
                x=stats(policy[m,s]); z=weights[f"{m}:{s}"]
                row={"method":m,"seed":s,"candidate":x,"rule_mix":None,"risk_delta":None,"down_delta":None}
                if z is None: valid=False
                else:
                    a,b,w=z["left"],z["right"],float(F(z["right_weight"]))
                    q=stats(mix(policy[a,None],policy[b,None],w))
                    unsafe=any(policy[k,None][3]>0 for k in {a,b})
                    row.update(rule_mix=q,risk_delta=x["mean_risk"]-q["mean_risk"],
                        down_delta=x["mean_down"]-q["mean_down"],
                        relative_risk_delta=ratio(x["mean_risk"]-q["mean_risk"],q["mean_risk"]),
                        relative_down_delta=ratio(x["mean_down"]-q["mean_down"],q["mean_down"]),
                        violations_for_gate=bool(x["violations"] or unsafe),
                        per_regime={v:{"candidate":stats(parts[v,m,s]),
                                      "rule_mix":stats(mix(parts[v,a,None],parts[v,b,None],w))} for v in envs})
                    selected.append(row)
                rows.append(row)
            rr=[z["risk_delta"] for z in selected];dd=[z["down_delta"] for z in selected]
            data={"n":len(selected),"risk_delta":summary(rr,idx if valid else None),"down_delta":summary(dd,idx if valid else None)}
            if split=="id" and not dry:
                data["p_composite"]=1.
                if valid:
                    if len(rr)!=len(choices(False)):raise ValueError("invalid seed size")
                    b=A["downtime_equivalence_ticks"]
                    p=[p_less(rr,-A["risk_practical_ticks"]),p_less(dd,b),p_less(-np.asarray(dd),b)]
                    data["p_components"]=p
                    data["p_composite"]=max(*p,float(any(z["violations_for_gate"] for z in selected)))
                    margin=float(t.ppf(.95,len(dd)-1)*np.std(dd,ddof=1)/np.sqrt(len(dd)))
                    data["downtime_ci90_tost"]=[float(np.mean(dd)-margin),float(np.mean(dd)+margin)]
            report["method"][m]=data
        if not dry and split=="id":
            for m,p in zip(MODES,adjust([report["method"][m]["p_composite"] for m in MODES]),strict=True):
                report["method"][m]["p_holm"]=p
        all_reports[split]=report
    if out.exists():raise FileExistsError(out)
    write(out,{"dry":dry,"score_seal":token,"Splits":all_reports})
def main():
    p=argparse.ArgumentParser();p.add_argument("score",type=Path);p.add_argument("out",type=Path);p.add_argument("token")
    a=p.parse_args();run(a.score,a.out,a.token)
if __name__=="__main__":main()
