import itertools
import unittest
from availability import DURATION_SUPPORT, simulate
from experiment import BUDGET, REQUEST_STEPS, scenario


class AvailabilityTest(unittest.TestCase):
    def test_zero_budget(self):
        for mode in ("count", "time"):
            out = simulate((True,), (3,), 0, mode)
            self.assertEqual((out.starts, out.down, out.rejected_cap), (0, 0, 1))

    def test_endpoint_clipping(self):
        out = simulate((False, True), (1, 3), 1, "time")
        self.assertEqual(out.trace, (0, 1))

    def test_no_overlap_and_closed_open_boundary(self):
        out = simulate((True, True, True, True), (2, 3, 1, 1), 4, "count")
        self.assertEqual((out.trace, out.starts, out.rejected_busy),
                         ((1, 1, 1, 1), 3, 1))

    def test_action_proxy_can_miscertify(self):
        req, tape = scenario((3, 1, 1, 3, 1, 3))
        out = simulate(req, tape, BUDGET, "count")
        self.assertEqual((out.starts, out.down), (3, 7))

    def test_does_not_peek_at_duration(self):
        for d in DURATION_SUPPORT:
            out = simulate((True, False, False), (d, 1, 1), 2, "time")
            self.assertEqual((out.starts, out.rejected_cap), (0, 1))

    def test_no_request_keeps_service_up(self):
        for mode in ("count", "time"):
            self.assertEqual(simulate((False,) * 10, (3,) * 10, 1, mode).down, 0)

    def test_invalid_inputs(self):
        for args in (((), (), 0, "time"), ((True,), (4,), 1, "time"),
                     ((True,), (1,), 2, "time"), ((True,), (1,), 1, "typo")):
            with self.assertRaises(ValueError):
                simulate(*args)

    def test_exhaustive_against_interval_reference(self):
        for horizon in range(1, 5):
            for req in itertools.product((False, True), repeat=horizon):
                for tape in itertools.product(DURATION_SUPPORT, repeat=horizon):
                    for budget in range(horizon + 1):
                        for mode in ("count", "time"):
                            covered = set()
                            starts = busy = cap = 0
                            for t, request in enumerate(req):
                                if not request:
                                    continue
                                if t in covered:
                                    busy += 1
                                elif (mode == "count" and starts >= budget) or (
                                    mode == "time" and len(covered) + min(3, horizon-t) > budget
                                ):
                                    cap += 1
                                else:
                                    covered.update(range(t, min(horizon, t + tape[t])))
                                    starts += 1
                            out = simulate(req, tape, budget, mode)
                            self.assertEqual((out.starts, out.down, out.rejected_busy,
                                              out.rejected_cap, out.trace),
                                             (starts, len(covered), busy, cap,
                                              tuple(int(t in covered) for t in range(horizon))))
                            if mode == "time":
                                self.assertLessEqual(out.down, budget)

    def test_same_tape_for_diverging_policies(self):
        req, tape = scenario((3, 1, 1, 3, 1, 3))
        a, b = (simulate(req, tape, BUDGET, m) for m in ("count", "time"))
        self.assertEqual((a.trace[99], b.trace[99]), (1, 1))
        self.assertNotEqual(a.trace[:99], b.trace[:99])
