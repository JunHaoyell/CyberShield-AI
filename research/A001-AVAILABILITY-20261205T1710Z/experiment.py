"""Exact enumeration of all equally likely potential-duration tapes."""
import csv
from itertools import product
import sys
from availability import DURATION_SUPPORT, simulate

HORIZON, BUDGET = 100, 5
REQUEST_STEPS = (0, 1, 2, 3, 4, 99)


def scenario(draws):
    requests = tuple(t in REQUEST_STEPS for t in range(HORIZON))
    duration_map = dict(zip(REQUEST_STEPS, draws, strict=True))
    tape = tuple(duration_map.get(t, 1) for t in range(HORIZON))
    return requests, tape


def main():
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(("scenario_id", *(f"d_{t}" for t in REQUEST_STEPS), "mode",
                     "starts", "down_ticks", "budget_exceeded", "excess_ticks",
                     "rejected_busy", "rejected_cap", "unavailable_ticks"))
    for case, draws in enumerate(product(DURATION_SUPPORT, repeat=len(REQUEST_STEPS))):
        requests, tape = scenario(draws)
        for mode in ("count", "time"):
            out = simulate(requests, tape, BUDGET, mode)
            writer.writerow((case, *draws, mode, out.starts, out.down,
                             int(out.down > BUDGET), max(0, out.down - BUDGET),
                             out.rejected_busy, out.rejected_cap,
                             ";".join(str(t) for t, x in enumerate(out.trace) if x)))


if __name__ == "__main__":
    main()
