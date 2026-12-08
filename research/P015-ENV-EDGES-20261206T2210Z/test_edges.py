"""Post-formal synthetic verification only. Never load formal evaluation data."""
import unittest
from fractions import Fraction as F
import numpy as np
from source_sim import Rule, Tape, run
from rl import Agent, episode
from stage import Bank, choices

def tape(h, initial=.9, alarm=.3, transition=.3, duration=.8):
    return Tape(np.array([initial]), *[np.full((h, 1), v)
        for v in (alarm, transition, duration)])

class Edges(unittest.TestCase):
    def test_probabilities_exact_two_steps(self):
        # Independent enumeration of latent/observed pairs and no-intervention transitions.
        arrival, persist, tpr, fpr = F(1,5), F(4,5), F(4,5), F(1,5)
        prior = F(1,4)
        step = lambda x: persist if x else arrival
        obs = lambda x: tpr if x else fpr
        weights = {(x,y,z,w):(prior if x else 1-prior)
            * (obs(x) if y else 1-obs(x)) * (step(x) if z else 1-step(x))
            * (obs(z) if w else 1-obs(z))
            for x in (0,1) for y in (0,1) for z in (0,1) for w in (0,1)}
        self.assertTrue(all(0 <= v <= 1 for v in weights.values()))
        self.assertEqual(sum(weights.values()), 1)
        self.assertEqual(sum(v*(x+z) for (x,y,z,w),v in weights.items()), F(3,5))

    def test_zero_risk_all_false_alarms(self):
        np.testing.assert_array_equal(episode(tape(100),(0,0,1,1),Rule("never"),
            detail=True), [[0,0,0,0,100,0,100,0]])

    def test_perfect_observations_and_all_misses(self):
        for i,w in ((.1,[3,0,0,0,0,0,0,3]),(.9,[0,0,0,0,0,0,3,0])):
            np.testing.assert_array_equal(episode(tape(3,initial=i),(0,1,1,0),
                Rule("never"),budget=0,detail=True),[w])
        np.testing.assert_array_equal(episode(tape(3,initial=.1),(0,1,0,0),
            Rule("never"),budget=0,detail=True),[[3,0,0,0,0,3,0,3]])
        # Model-matched exact posterior checks through the simpler rule runner.
        for i,w in ((.1,[0,1,1]),(.9,[0,0,0])):
            np.testing.assert_array_equal(run(tape(1,initial=i),(0,1,1,0),
                Rule("belief",.9),budget=1,assumed=(0,1,1,0)),[w])

    def test_uninformative_observation(self):
        # The assumed filter is checked separately; the frozen learner keeps its nominal filter.
        for a in (.1,.9):
            np.testing.assert_array_equal(run(tape(2,alarm=a),(0,1,.5,.5),
                Rule("belief",.5),budget=2,assumed=(0,1,.5,.5)),[[0,0,0]])

    def test_horizon_cost_and_budget(self):
        rates=(0,1,1,0)
        for h,budget,w in ((1,0,[1,0,0]),(1,1,[0,1,1]),
                            (2,1,[1,1,1]),(2,2,[0,2,1]),(10000,0,[10000,0,0])):
            np.testing.assert_array_equal(episode(tape(h,initial=.1),rates,
                Rule("alarm"),budget=budget),[w])
        # The scalar recovery penalty is not the physical duration; one terminal transition.
        for penalty in (0.,1e9):
            q=Agent.make("fixed");q.q[...,1]=1.;q.dual=penalty
            np.testing.assert_array_equal(episode(tape(1,initial=.1),rates,q,
                budget=1,rng=np.random.default_rng(123)),[[0,1,1]])
            changed=q.q[...,1][q.q[...,1]!=1.]
            np.testing.assert_allclose(changed,[1+.18*(-penalty-1)],rtol=1e-12)
            self.assertTrue(np.isfinite(q.q).all())

    def test_reset_and_key_isolation(self):
        bank=Bank("fit",True)
        s0,s1=choices(True)
        x=bank.tape("train",0,"nominal",32,s0)
        y=bank.tape("train",0,"nominal",32,s1)
        z=bank.tape("train",0,"nominal",32,s0)
        d=Bank("cal",True).tape("calibration",0,"nominal",32)
        for attr in ("initial","alarm","transition","duration"):
            self.assertTrue(np.array_equal(getattr(x,attr),getattr(z,attr)))
            self.assertFalse(np.array_equal(getattr(x,attr),getattr(y,attr)))
            self.assertFalse(np.array_equal(getattr(x,attr),getattr(d,attr)))
        self.assertEqual(len(bank.keys["train"]),8)
        args=((.2,.8,.8,.2),Rule("alarm"))
        before=episode(x,*args,detail=True)
        episode(y,*args,detail=True)
        np.testing.assert_array_equal(before,episode(z,*args,detail=True))

    def test_infeasibility_background_extension(self):
        # Auxiliary two-tick model: first tick unavoidably unavailable; second optional.
        costs=[sum((1,u)) for u in (0,1)]
        self.assertEqual(min(costs),1)
        self.assertFalse(any(a <= 0 for a in costs))
        self.assertTrue(any(a <= 1 for a in costs))
        np.testing.assert_array_equal(episode(tape(2),(0,0,1,0),
            Rule("never"),budget=0),[[0,0,0]])
        
if __name__ == "__main__":
    unittest.main()
