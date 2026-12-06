import csv,json,unittest
from pathlib import Path
from xml.etree import ElementTree
from render import METHODS,STRESS
DATA=Path("data")
OUT=Path("figures")
def read(p):
    with p.open() as f:
        return list(csv.DictReader(f,delimiter="\t"))

class Traceability(unittest.TestCase):
    def test_primary_rows_exact(self):
        src=json.loads((DATA/"j001.json").read_text())
        rows=read(OUT/"id_risk.tsv")
        self.assertEqual(len(rows),3)
        for v in rows:
            d=src["id"]["all"]["methods"][v["method"]]
            self.assertEqual(float(v["risk_delta"]),d["risk_delta"]["mean"])
            self.assertEqual([float(v["bootstrap95_lo"]),float(v["bootstrap95_hi"])],
                             d["risk_delta"]["bootstrap95"])
            self.assertEqual(float(v["holm_p"]),src["ID_Holm"][v["method"]])

    def test_shield_rows_exact(self):
        src=json.loads((DATA/"l001.json").read_text())
        self.assertEqual(set(STRESS),{v["cell"] for v in read(OUT/"shield_stress.tsv")})
        for row in read(OUT/"shield_stress.tsv"):
            a=src[row["cell"]]
            self.assertEqual(int(row["violations"]),a["violations"])
            self.assertEqual(float(row["fraction"]),a["viol_rate"])

    def test_frontier_preserves_rationals(self):
        src=json.loads((DATA/"c001.json").read_text())
        rows=read(OUT/"exact_frontier.tsv")
        self.assertEqual(len(rows),sum(len(d["vertices_down_risk"]) for d in src.values()))
        for v in rows:
            self.assertEqual([v["down_ticks"],v["risk_ticks"]],
                             src[v["alert_regime"]]["vertices_down_risk"][int(v["vertex"])])

    def test_figures_are_svg_and_probe_cost_is_present(self):
        for k in ("id_risk","shield_stress","exact_frontier"):
            root=ElementTree.parse(OUT/(k+".svg")).getroot()
            self.assertTrue(root.tag.endswith("svg"))
            self.assertGreater(len(list(root.iter())),20)
        a={v["method"]:v for v in read(OUT/"fairness_workload.tsv")}
        self.assertEqual(set(a),set(METHODS))
        self.assertEqual(sum(int(v["all_learning_trajectories"]) for v in a.values()),110592)
        self.assertEqual(sum(int(v["all_probe_trajectories"]) for v in a.values()),55296)
