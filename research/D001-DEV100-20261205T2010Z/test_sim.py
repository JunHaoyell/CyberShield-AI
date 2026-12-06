import unittest
from fractions import Fraction as F
import numpy as np
from sim import make_tape, run, Rule, REGIMES, Tape, B
from model import tape, rollout, CASES


class BenchmarkTest(unittest.TestCase):
    def test_crosscheck_scalar_fixture(self):
        for env in ("nominal","noisy","higher_risk"):
            T=4
            a,p,tp,fp=(F(str(v)) for v in REGIMES[env])
            if (a,p)!=(F(1,5),F(4,5)):
                continue  # B001 has immutable hazard parameters
            for seed in range(32):
                d=tape(seed,T)
                as_array=lambda name:np.array([float(v) for v in d[name]])[:,None]
                v=Tape(as_array("initial")[0],as_array("alarm"),
                       as_array("transition"),as_array("duration"))
                for rule in (Rule("never"),Rule("alarm"),Rule("belief",.6)):
                    def scalar(view):
                        ok=not view.left and view.spent+min(2,T-view.t)<=2
                        request={"never":False,"alarm":bool(view.alarm),
                                 "belief":view.belief>=F(3,5)}[rule.family]
                        return request and ok
                    nominal=REGIMES[env]  # scalar uses correctly specified filter
                    trace=rollout(scalar,(tp,fp),2,T,d)
                    expected=(sum(x and not start for _,start,x,_ in trace),
                              sum(duration>0 for _,_,_,duration in trace),
                              sum(start for _,start,_,_ in trace))
                    self.assertEqual(tuple(run(v,REGIMES[env],rule,2,nominal)[0]),expected)

    def test_recovery_horizon_clip(self):
        t=Tape(np.array([0.]),np.zeros((1,1)),np.zeros((1,1)),np.ones((1,1)))
        self.assertEqual(tuple(run(t,REGIMES["nominal"],Rule("alarm"),1)[0]),(0,1,1))

    def test_hard_cap_and_order_invariance(self):
        d=make_tape("train",1,"nominal",64)
        a,b=Rule("alarm"),Rule("never")
        xa=run(d,REGIMES["nominal"],a)
        xb=run(d,REGIMES["nominal"],b)
        np.testing.assert_array_equal(xa,run(d,REGIMES["nominal"],a))
        self.assertTrue(np.any(xa!=xb))
        self.assertTrue(np.all(xa[:,1]<=B))
        self.assertTrue(np.all(xb[:,1]<=B))
        self.assertEqual(run(d,REGIMES["nominal"],a,0)[:,1:].sum(),0)

    def test_tapes_deterministic_disjoint_and_read_only(self):
        for split in ("train","validation"):
            a=make_tape(split,0,"nominal",64)
            b=make_tape(split,0,"nominal",64)
            np.testing.assert_array_equal(a.alarm,b.alarm)
            self.assertFalse(a.alarm.flags.writeable)
            self.assertFalse(np.array_equal(a.alarm,b.transition))
        x=make_tape("train",0,"nominal",64)
        y=make_tape("validation",0,"nominal",64)
        self.assertFalse(np.array_equal(x.alarm,y.alarm))
        with self.assertRaises(ValueError):
            make_tape("test",0,"nominal",64)
