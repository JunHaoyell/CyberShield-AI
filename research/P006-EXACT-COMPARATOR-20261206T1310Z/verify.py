import hashlib, json, platform, random, sys
from fractions import Fraction as F
from pathlib import Path
import scipy
from scipy.optimize import linprog
from mix_exact import Point, apply_frozen, calibrate, points_from_counts
D=Path(sys.argv[1])
raw=(D/"raw.u8").read_bytes()
prev=json.loads((D/"p005-summary.json").read_text())
rules=("never","fixed","scarcity","alert","always")
allnames=rules+("holdout-rule",)
assert len(raw)==73728
def aggregate(s):
    blocks=[[0,0,0] for _ in allnames]
    for n in range(3072):
        for a,total in enumerate(blocks):
            offset=((s*3072+n)*6+a)*2
            d,r=raw[offset:offset+2]
            assert d<=5 and r<=100
            total[0]+=1;total[1]+=d;total[2]+=r
    return dict(zip(allnames,blocks,strict=True))
cal,fresh=map(aggregate,(0,1))
for name,counts in (("cal",cal),("fresh",fresh)):
    for k,(n,d,r) in counts.items():
        p=prev[name][k]
        assert p["down"]==d/n and p["risk"]==r/n
def no_target(x): return points_from_counts(rules,{k:x[k] for k in rules})
c,v=map(no_target,(cal,fresh))
targets=[F(902,192),F(928,192),F(954,192),F(934,192),F(cal["holdout-rule"][1],3072)]
pairs=[]
for d in targets:
    m=calibrate("calibration",c,d)
    assert apply_frozen(m,c).down==d
    f=apply_frozen(m,v)
    pairs.append({"target":str(d),"left":m.left,"right":m.right,"right_weight":str(m.right_weight),
                  "cal_risk":str(m.calibration_risk),"fresh_down":str(f.down),"fresh_risk":str(f.risk)})
for i,q in enumerate(prev["targets"]):
    assert abs(float(F(pairs[i]["cal_risk"]))-q["newMatch"]["risk"])<1e-12
assert abs(float(F(pairs[-1]["fresh_down"]))-prev["holdout"]["freshMatch"]["down"])<1e-12
assert calibrate("calibration",c,F(501,100)) is None
assert calibrate("calibration",c,F(-1,100)) is None
assert all(apply_frozen(calibrate("calibration",c,F(i,100)),c).down==F(i,100) for i in range(501))
try: calibrate("id",c,F(1))
except PermissionError: pass
else: raise AssertionError("phase guard")
dup=[Point("bad",F(2),F(20)),Point("best",F(2),F(12))]
assert calibrate("calibration",dup,F(2)).left=="best"
rng=random.Random(487006)
diffs=[]
for _ in range(96):
    m=tuple(Point(str(i),F(rng.randint(0,50),10),F(rng.randint(0,100))) for i in range(8))
    a,b=min(p.down for p in m),max(p.down for p in m)
    u=F(rng.randint(0,100),100)
    d=a+(b-a)*u
    x=calibrate("calibration",m,d)
    obj=linprog(c=[float(p.risk) for p in m],
      A_eq=[[1]*len(m),[float(p.down) for p in m]],b_eq=[1,float(d)],bounds=(0,1),method="highs")
    assert obj.success
    diff=abs(float(x.calibration_risk)-obj.fun)
    assert diff<1e-8
    diffs.append(diff)
print(json.dumps({"python":platform.python_version(),"scipy":scipy.__version__,
  "p005_raw_sha256":hashlib.sha256(raw).hexdigest(),"aggregate_crosschecks":12,
  "exact_grid_targets":501,"independent_lp_checks":len(diffs),"lp_max_abs_error":max(diffs),
  "pairs":pairs},sort_keys=True,indent=2))
