"""Exact descriptive summaries for the finite synthetic grid."""
import csv
from collections import Counter
import json
from fractions import Fraction
from pathlib import Path

rows = list(csv.DictReader(Path("raw.csv").open()))
assert len(rows) == 1458
result = {}
for mode in ("count", "time"):
    group = [row for row in rows if row["mode"] == mode]
    assert len({row["scenario_id"] for row in group}) == 729
    result[mode] = {
        "scenarios": len(group),
        "mean_downtime_ticks_exact": str(Fraction(sum(int(r["down_ticks"]) for r in group), len(group))),
        "mean_starts_exact": str(Fraction(sum(int(r["starts"]) for r in group), len(group))),
        "downtime_tick_histogram": dict(sorted(Counter(int(r["down_ticks"]) for r in group).items())),
        "violations": sum(int(r["budget_exceeded"]) for r in group),
        "max_excess_ticks": max(int(r["excess_ticks"]) for r in group),
    }
print(json.dumps(result, indent=2))
