import unittest
import numpy as np
from actor import Actor,batch
from ablate import probe
from source_sim import Tape

def tape(h):
    return Tape(np.array([.1]),np.full((h,1),.2),np.full((h,1),.2),np.full((h,1),.8))

class Checks(unittest.TestCase):
    def test_budget_counts_duration_against_exact_trajectory(self):
        x=tape(100); a=Actor(np.zeros(8)); u=np.zeros((100,1))
        r=(0,1,1,0)
        np.testing.assert_array_equal(probe(x,r,a,u)[:,:3],[[0,5,3]])
        np.testing.assert_array_equal(probe(x,r,a,u,use_gate=False)[:,:3],[[0,100,50]])
        np.testing.assert_array_equal(probe(x,r,a,u,budget=0)[:,:3],[[100,0,0]])

    def test_orthogonal_no_belief_for_constant_actor(self):
        x=tape(100); a=Actor(np.zeros(8)); u=np.random.default_rng(7).random((100,1))
        r=(.3,.9,.8,.2)
        for gate in (True,False):
            np.testing.assert_array_equal(probe(x,r,a,u,gate,True),probe(x,r,a,u,gate,False))

    def test_bridge_matches_original(self):
        x=tape(100); a=Actor.make(np.random.default_rng(47))
        u=np.random.default_rng(52).random((100,1))
        r=(.2,.8,.8,.2)
        np.testing.assert_array_equal(probe(x,r,a,u),batch(x,r,a,u,detail=True))
