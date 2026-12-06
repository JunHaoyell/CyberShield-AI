import unittest
import numpy as np
from source_sim import run, REGIMES, Rule, make_tape
from rl import Agent, batch_update, discounted_target, episode, fit, mask


class TestLearner(unittest.TestCase):
    def test_terminal_and_masked_targets(self):
        vals=np.array([[2.,10.],[1.,4.]])
        np.testing.assert_array_equal(discounted_target(np.array([-1.,-1.]),vals,
                                                      np.array([False,True])),[1.,3.])
        np.testing.assert_array_equal(mask(99,100,np.array([4,5]),np.zeros(2),5),[True,False])

    def test_repeated_batch_average(self):
        q=np.zeros((1,2))
        batch_update(q,(np.array([0,0]),),np.array([1,1]),np.array([-1.,-3.]),.5)
        np.testing.assert_array_equal(q,[[0,-1]])

    def test_reproduces_d001_for_rules(self):
        for env,rates in REGIMES.items():
            d=make_tape("validation",35,env,20)
            for p in (Rule("never"),Rule("alarm"),Rule("belief",.8,.5)):
                np.testing.assert_array_equal(episode(d,rates,p),run(d,rates,p))

    def test_fit_reproducible_separate_rng_and_eval_immutable(self):
        a,ta=fit(91,"adaptive",3,12)
        b,tb=fit(91,"adaptive",3,12)
        c,_=fit(92,"adaptive",3,12)
        np.testing.assert_array_equal(a.q,b.q)
        self.assertEqual(ta,tb)
        self.assertFalse(np.array_equal(a.q,c.q))
        d=make_tape("validation",99,"nominal",20)
        out=episode(d,REGIMES["nominal"],a)
        np.testing.assert_array_equal(a.q,b.q)
        self.assertLessEqual(out[:,1].max(),5)

    def test_zero_budget_and_dual_not_fixed(self):
        d=make_tape("validation",92,"nominal",12)
        a,history=fit(1,"adaptive",3,12)
        self.assertTrue(any(x[-3]!=x[-2] for x in history))
        self.assertFalse(episode(d,REGIMES["nominal"],a,budget=0)[:,1:].any())
