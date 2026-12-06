"""Postprocess the frozen H001 scorer without changing primary inference."""
import csv,gzip,json
from collections import defaultdict
from pathlib import Path
import sys
import numpy as np
from staged import load_checkpoint,PLAN,SEEDS,METHODS
from contract import percentile_seed_ci,holm,composite,p_less
from scipy.stats import t

def describe(x):
    a=np.asarray(x,dtype=float)
    k={"mean":float(a.mean()),"median":float(np.median(a)),
       "sample_sd":float(a.std(ddof=1))}
    if len(a)==len(SEEDS):k["bootstrap95"]=percentile_seed_ci(a).tolist()
    return k

def summary(root):
    load_checkpoint(root,"calibration",False)
    raw=json.loads((root/"outcomes.json").read_text())
    weights=json.loads((root/"weights.json").read_text())
    fit={x[2] for x in json.loads((root/"fit-keys.json").read_text())}
    cal={x[2] for x in json.loads((root/"calibrate-keys.json").read_text())}
    eval_entries=json.loads((root/"evaluate-keys.json").read_text())
    ids={x[2] for x in eval_entries if x[1]=="id"}
    oods={x[2] for x in eval_entries if x[1]=="ood"}
    assert not(fit&cal or fit&ids or fit&oods or cal&ids or cal&oods or ids&oods)
    assert len(ids)==len(oods)==180
    out={"data_audit":{"fit_keys":len(fit),"cal_keys":len(cal),"ID_keys":len(ids),"OOD_keys":len(oods)},
         "ID_Holm":raw["ID_Holm"],"ID_raw_composite":raw["ID_raw_composite"]}
    tests=[]
    for s in ("id","ood"):
        a=np.frombuffer(gzip.decompress((root/(s+".u8.gz")).read_bytes()),dtype=np.uint8).reshape(-1,3)
        data=defaultdict(list); counts=set();i=0
        for r in csv.DictReader((root/(s+".csv")).open()):
            n=int(r["n"]); x=a[i:i+n]; i+=n
            assert n==256 and len(x)==256
            assert tuple(x.sum(axis=0))==tuple(int(r[k]) for k in ("risk","down","starts"))
            excess=np.maximum(x[:,1].astype(int)-5,0)
            assert int(r["max_excess"])==int(excess.max())
            assert int(r["violations"])==int((excess>0).sum())
            label=(r["regime"],r["policy"],int(r["block"]))
            assert label not in counts
            counts.add(label)
            data[label[:2]].append(x)
        assert i==len(a)
        expected={f"{m}:{seed}" for m in METHODS for seed in SEEDS}|{"fixed","alarm","strong","never"}
        assert counts=={(e,k,j) for e in PLAN["regimes"][s] for k in expected for j in range(12)}
        out["data_audit"][s+"_episode_rows"]=len(a)
        out["data_audit"][s+"_violations"]=int((a[:,1]>5).sum())
        out["data_audit"][s+"_max_excess"]=max(0,int(a[:,1].max())-5)
        out[s]={}
        for env_set in [PLAN["regimes"][s]]+[[e] for e in PLAN["regimes"][s]]:
            def array(k):
                return np.concatenate([x for e in env_set for x in data[e,k]])
            by_method={}
            strong,never=array("strong"),array("never")
            sr,nr=strong.mean(axis=0),never.mean(axis=0)
            def tail(arr):
                ar=arr[:,0]
                return float(np.sort(ar)[-int(np.ceil(.05*len(ar))):].mean())
            for m in METHODS:
                lines=[]
                for seed in SEEDS:
                    k=f"{m}:{seed}"; x=array(k); risk,down,starts=x.mean(axis=0)
                    w=weights[k]; comp=w*sr+(1-w)*nr
                    diff=np.array([risk,down,starts])-comp
                    v=int((x[:,1]>5).sum())
                    if len(env_set)>1:
                        ref=raw[s][k]
                        assert np.allclose([diff[0],diff[1],tail(x)],[ref["risk_delta"],ref["down_delta"],ref["worst_five_pct_risk"]],atol=1e-12,rtol=0)
                        assert v+int((strong[:,1]>5).sum())+int((never[:,1]>5).sum())==ref["violations"]
                    lines.append([seed,risk,down,comp[0],comp[1],*diff[:2],diff[0]/comp[0],tail(x),v])
                vals=np.array(lines)
                by_method[m]={k:describe(vals[:,i]) for i,k in enumerate(
                    ("seed","risk","down","reference_risk","reference_down",
                     "risk_delta","down_delta","risk_fraction_delta","tail_risk","violations")) if i}
                by_method[m]["seed_rows"]=vals.tolist()
                if s=="id" and len(env_set)>1:
                    risk,down=vals[:,5],vals[:,6]
                    pc=composite(risk,down,int(sum(raw[s][f"{m}:{seed}"]["violations"] for seed in SEEDS)))
                    assert abs(pc-raw["ID_raw_composite"][m])<1e-12
                    tests.append(pc)
                    z=t.ppf(.95,len(SEEDS)-1)*down.std(ddof=1)/np.sqrt(len(SEEDS))
                    by_method[m]["down_equivalence_ci90"]=[float(down.mean()-z),float(down.mean()+z)]
                    by_method[m]["components"]={"risk_practical":p_less(risk,-1),
                        "down_upper":p_less(down,.2),"down_lower":p_less(-down,.2)}
            bases={}
            for k in ("strong","never","alarm","fixed"):
                x=array(k)
                bases[k]={"risk":float(x[:,0].mean()),"down":float(x[:,1].mean()),"tail_risk":tail(x)}
            out[s]["all" if len(env_set)>1 else env_set[0]]={"methods":by_method,"rules":bases}
    assert np.allclose(holm(tests),[raw["ID_Holm"][m] for m in METHODS])
    return out

if __name__=="__main__":
    d=summary(Path(sys.argv[1]))
    Path(sys.argv[2]).write_text(json.dumps(d,indent=2)+"\n")
    slim={"data_audit":d["data_audit"],"ID_Holm":d["ID_Holm"]}
    for s in ("id","ood"):
        slim[s]={m:{k:b[k]["mean"] for k in ("risk","down","risk_delta","down_delta")}
                 for m,b in d[s]["all"]["methods"].items()}
    print(json.dumps(slim,indent=2))
