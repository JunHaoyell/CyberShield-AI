"""Isolated synthetic service timing; no network operations or data."""
from dataclasses import dataclass
from typing import Literal

Mode = Literal["count", "time"]
DURATION_SUPPORT = (1, 2, 3)


@dataclass(frozen=True)
class Outcome:
    starts: int
    down: int
    rejected_busy: int
    rejected_cap: int
    trace: tuple[int, ...]


def simulate(requests: tuple[bool, ...], durations: tuple[int, ...],
             budget: int, mode: Mode) -> Outcome:
    """Tick t is unavailable iff a recovery covers [t,t+1).
    Recovery starts only while up. Time guard sees max duration, not draw.
    """
    horizon = len(requests)
    if (not horizon or horizon != len(durations) or type(budget) is not int
            or not 0 <= budget <= horizon or mode not in ("count", "time")
            or any(type(x) is not int or x not in DURATION_SUPPORT for x in durations)
            or any(type(x) is not bool for x in requests)):
        raise ValueError("invalid simulation inputs")

    left = spent = starts = busy = cap = 0
    trace = []
    for t, request in enumerate(requests):
        if request:
            if left:
                busy += 1
            else:
                bound = min(max(DURATION_SUPPORT), horizon - t)
                permit = starts < budget if mode == "count" else spent + bound <= budget
                if permit:
                    starts += 1
                    left = durations[t]
                else:
                    cap += 1
        unavailable = int(left > 0)
        left -= unavailable
        spent += unavailable
        trace.append(unavailable)
    return Outcome(starts, spent, busy, cap, tuple(trace))
