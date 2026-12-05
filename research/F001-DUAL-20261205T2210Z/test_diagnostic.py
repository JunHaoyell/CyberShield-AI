import csv
import io
import unittest
import numpy as np
from diagnostic import adaptive
from rl import Agent, episode, fit
from source_sim import make_tape, REGIMES

class DiagnosticTest(unittest.TestCase):
    def test_diagnostic_freezes_q_and_dual(self):
        a=Agent.make("adaptive")
        a.q[...,1]=1
        before=a.q.copy()
        d=make_tape("validation",9,"nominal",128)
        g=episode(d,REGIMES["nominal"],a)
        e=episode(d,REGIMES["nominal"],a,epsilon=1.,behavior_rng=np.random.default_rng(1))
        self.assertFalse(np.array_equal(g,e))
        np.testing.assert_array_equal(a.q,before)
        self.assertEqual(a.dual,.5)

    def test_zero_epsilon_policy_identical(self):
        d=make_tape("validation",9,"nominal",32)
        a=Agent.make("adaptive")
        np.testing.assert_array_equal(episode(d,REGIMES["nominal"],a),
            episode(d,REGIMES["nominal"],a,behavior_rng=np.random.default_rng(7)))

    def test_anchor_same_tables_as_previous_trainer(self):
        a=adaptive(17,"original",csv.writer(io.StringIO()))
        b,_=fit(17,"adaptive",24,64)
        np.testing.assert_array_equal(a.q,b.q)
        self.assertEqual(a.dual,b.dual)
