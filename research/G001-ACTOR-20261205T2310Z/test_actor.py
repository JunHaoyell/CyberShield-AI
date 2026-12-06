import unittest
import numpy as np
from actor import Actor,batch,fit,score_gradient,sigmoid,features
from source_sim import make_tape,REGIMES

class TestActor(unittest.TestCase):
    def test_one_decision_scripted_gradient(self):
        phi=np.array([[1.,.6]])
        theta=np.array([-.5,.2])
        p=sigmoid(phi@theta)
        # Expected reward if choosing Bernoulli p, rewards 2 and -1.
        analytic=2*p*score_gradient(phi,p,np.array([1]),np.array([1]))[0] \
              -(1-p)*score_gradient(phi,p,np.array([0]),np.array([1]))[0]
        for i in range(2):
            h=np.eye(2)[i]*1e-6
            fd=(3*sigmoid(phi@(theta+h))-3*sigmoid(phi@(theta-h)))/2e-6
            self.assertAlmostEqual(float(analytic[i]),float(fd[0]),places=8)

    def test_unsafe_gradient_zero(self):
        phi=np.ones((2,8))
        self.assertFalse(score_gradient(phi,np.array([.2,.8]),np.zeros(2),np.zeros(2)).any())

    def test_repeat_training_and_eval_no_update(self):
        a,x=fit(8,16,3)
        b,y=fit(8,16,3)
        np.testing.assert_array_equal(a.theta,b.theta)
        self.assertEqual(x,y)
        self.assertFalse(np.array_equal(fit(9,16,3)[0].theta,a.theta))
        d=make_tape("validation",201,"nominal",20)
        u=np.zeros((100,20))
        o=batch(d,REGIMES["nominal"],a,u)
        self.assertTrue((o[:,1]<=5).all())
        self.assertFalse(batch(d,REGIMES["nominal"],a,u,budget=0)[:,1:].any())
        np.testing.assert_array_equal(a.theta,b.theta)

    def test_action_randomness_not_tape(self):
        a=Actor(np.zeros(8))
        d=make_tape("validation",201,"nominal",16)
        no=batch(d,REGIMES["nominal"],a,np.ones((100,16)))
        yes=batch(d,REGIMES["nominal"],a,np.zeros((100,16)))
        self.assertEqual(int(no[:,2].sum()),0)
        self.assertTrue(yes[:,2].any())
