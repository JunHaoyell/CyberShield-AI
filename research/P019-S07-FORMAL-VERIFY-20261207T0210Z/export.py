"""Export all seed-level results and compare two locked batteries without pooling."""
import csv,json
from pathlib import Path
p=Path(".")
a=json.loads((p/"review-analysis.json").read_text())
old=json.loads((p/"p013-audit.json").read_text())
def q(x): return x["risk_delta"]["mean"]
def d(x): return x["down_delta"]["mean"]
with (p/"seed-results.csv").open("x",newline="") as f:
    w=csv.writer(f,lineterminator="\n")
    w.writerow("split method seed candidate_risk comparator_risk risk_delta candidate_down comparator_down down_delta candidate_tail_cvar95 comparator_tail_cvar95 violations_for_gate".split())
    for split,b in a["Splits"].items():
        for r in b["rows"]:
            x,y=r["candidate"],r["rule_mix"]
            w.writerow([split,r["method"],r["seed"],x["mean_risk"],y["mean_risk"],r["risk_delta"],
                        x["mean_down"],y["mean_down"],r["down_delta"],x["cvar95"],y["cvar95"],int(r["violations_for_gate"])])
with (p/"comparison.csv").open("x",newline="") as f:
    w=csv.writer(f,lineterminator="\n")
    w.writerow("split method original_risk_new_minus_rule review_risk_new_minus_rule battery_difference original_down_delta review_down_delta original_holm review_holm".replace("risk_new_minus_rule","risk_delta").split())
    for split,b in a["Splits"].items():
        for name,x in b["method"].items():
            y=old["results"][split]["methods"][name]
            w.writerow([split,name,q(y),q(x),q(x)-q(y),d(y),d(x),y.get("p_holm"),x.get("p_holm")])
