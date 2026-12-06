"""Planning assumptions only. Computes component power, not joint power."""
import json
from scipy.stats import t,nct
from contract import N,PLAN
alpha=PLAN["alpha"]/len(PLAN["methods"])
cut=t.ppf(alpha,N-1)
data={"n":N,"conservative_one_sided_alpha":alpha,"risk_null_boundary_ticks":-1.,
      "assumed_true_risk_difference_ticks":-2.,
      "component_power_by_seed_sd":{str(sd):float(nct.cdf(cut,N-1,-(N**.5)/sd))
                                    for sd in (1.0,1.5,2.0)}}
print(json.dumps(data,indent=2))
