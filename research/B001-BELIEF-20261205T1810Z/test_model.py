from fractions import Fraction as F
import unittest
from model import (PRIOR, CASES, View, allowed, observations, planner, evaluate,
                   tape, rollout)


class Fixture(unittest.TestCase):
    def test_bayes_and_normalization(self):
        rows = list(observations(PRIOR,CASES["informative"]))
        self.assertEqual(rows,[(0,F(13,20),F(1,13)),(1,F(7,20),F(4,7))])
        self.assertEqual(list(observations(F(1),CASES["perfect"])),[(1,F(1),F(1))])

    def test_one_tick_manual(self):
        for name, risk in (("perfect", F(0)),("informative",F(0)),("uninformative",F(0))):
            exact, act = planner(CASES[name],1,1)
            self.assertEqual(exact,risk)
            self.assertEqual(evaluate(act,CASES[name],1,1)["risk"],risk)
        self.assertEqual(planner(CASES["perfect"],0,1)[0],F(1,4))

    def test_two_ticks_manual_perfect(self):
        # Two-tick reservation allows an immediate start iff two ticks remain.
        # After waiting from a low condition, a last-tick start handles arrival.
        # After starting while high, 1/2 of durations extend into the last tick,
        # which then faces 1/5 arrival without a second decision.
        # In the other half, last-tick containment is allowed with one tick left.
        exact, act=planner(CASES["perfect"],2,2)
        self.assertEqual(exact,F(1,40))
        self.assertEqual(evaluate(act,CASES["perfect"],2,2)["risk"],exact)

    def test_exact_validation_grid(self):
        for T in range(1,5):
            for B in range(T+1):
                for rates in CASES.values():
                    exact, p = planner(rates,B,T)
                    stats = evaluate(p,rates,B,T)
                    self.assertEqual((stats["mass"],stats["risk"],stats["violations"]),(1,exact,0))
                    self.assertLessEqual(exact,evaluate(lambda v: False,rates,B,T)["risk"])

    def test_public_view_and_future_mutation(self):
        base=tape(7,4)
        mutated={k:(a[0],)*(len(a)) for k,a in base.items()}
        self.assertNotEqual(base,mutated)
        def policy(v):
            self.assertEqual(set(vars(v)),{"t","left","spent","belief","alarm"})
            return allowed(v,2,4)
        l=rollout(policy,CASES["informative"],2,4,base)
        r=rollout(policy,CASES["informative"],2,4,mutated)
        self.assertEqual(l[0][:2],r[0][:2])
        self.assertEqual(tape(7,3)["transition"],base["transition"][:3])
        self.assertNotEqual(base["alarm"],base["transition"])
        self.assertNotEqual(base,tape(8,4))

    def test_no_current_duration_leak(self):
        base=tape(19,4)
        different={**base,"duration":(1-base["duration"][0],)+base["duration"][1:]}
        p=lambda v: allowed(v,2,4)
        a=rollout(p,CASES["informative"],2,4,base)
        b=rollout(p,CASES["informative"],2,4,different)
        self.assertEqual(a[0][:2],b[0][:2])
        self.assertNotEqual(a[0][3],b[0][3])


if __name__ == "__main__":
    unittest.main()
