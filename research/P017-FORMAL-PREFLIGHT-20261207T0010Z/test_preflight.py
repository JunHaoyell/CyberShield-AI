"""No train/fit/calibration/ID/OOD model generation beyond original dry tests."""
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import json
import unittest
import numpy as np
from actor import Actor, batch
from preflight import verify_plan, verify_tape
from rl import Agent, episode
from source_sim import Rule, Tape, run

P=json.loads(Path("plan.json").read_text())
SEED=17020261207

class PreflightTests(unittest.TestCase):
    def test_registered_rates_normalize_joint_kernel_exactly(self):
        self.assertEqual(verify_plan(P)["regimes"],6)
        for name,vec in P["rates"].items():
            p,q,s,f=map(lambda x:F(str(x)),vec)
            for latent in (0,1):
                for start in (0,1):
                    hazard=q if latent and not start else p
                    alert=s if latent else f
                    w=[(hazard if z else 1-hazard)*(alert if o else 1-alert)
                       for z in (0,1) for o in (0,1)]
                    self.assertEqual(sum(w),1,(name,latent,start))
                    self.assertTrue(all(0<=v<=1 for v in w))

    def test_formal_plan_fails_closed(self):
        for horizon,budget in ((True,5),(99,5),(101,5),(256,5),(10000,5),(32768,5),(100,6)):
            with self.subTest(horizon=horizon,budget=budget):
                bad=deepcopy(P);bad.update(horizon=horizon,hard_budget_ticks=budget)
                with self.assertRaisesRegex(ValueError,"formal scope"): verify_plan(bad)
        for bad_probability in (-.01,1.01,float("nan"),float("inf"),True):
            bad=deepcopy(P);bad["rates"]["nominal"][0]=bad_probability
            with self.assertRaisesRegex(ValueError,"probability"):verify_plan(bad)
        bad=deepcopy(P);bad["partitions"]["ood"]["domain"]=bad["partitions"]["id"]["domain"]
        with self.assertRaisesRegex(ValueError,"reused RNG domain"):verify_plan(bad)

    def test_tape_errors_before_any_simulation(self):
        for h in (0,99,101,256,32768):
            a=np.zeros((h,1))
            with self.assertRaisesRegex(ValueError,"dimensions"):
                verify_tape(Tape(np.zeros(1),a,a,a))
        a=np.zeros((100,1))
        for v in (1,np.nan,np.inf,-1):
            broken=a.copy();broken[50,0]=v
            with self.assertRaisesRegex(ValueError,"values"):
                verify_tape(Tape(np.zeros(1),a,broken,a))

    def test_six_regime_metric_invariants_on_dev_only(self):
        rng=np.random.default_rng(SEED);n=64;sh=(100,n)
        tape=Tape(rng.random(n),*(rng.random(sh) for _ in range(3)))
        self.assertEqual(verify_tape(tape),sh)
        act=Actor(np.zeros(8)); u=rng.random(sh)
        q=Agent.make("fixed");q.q[...,1]=1.
        for name, rates in P["rates"].items():
            with self.subTest(name=name):
                always=Rule("belief",0)
                vectors=[episode(tape,rates,always,detail=True),
                         episode(tape,rates,q,detail=True),
                         batch(tape,rates,act,u,detail=True)]
                np.testing.assert_array_equal(vectors[0],vectors[1])
                np.testing.assert_array_equal(vectors[0][:,:3],run(tape,rates,always))
                for a in vectors:
                    self.assertTrue(np.all(a>=0) and np.all(a<=100))
                    self.assertTrue(np.all(a[:,1]<=5))
                    self.assertTrue(np.all(a[:,3]<=a[:,2]))
                    self.assertTrue(np.all(a[:,2]<=a[:,1]))
                    self.assertTrue(np.all(a[:,4]<=a[:,6]))
                    self.assertTrue(np.all(a[:,5]<=a[:,7]))
                    self.assertTrue(np.all(a[:,6]+a[:,7]==100))
                    np.testing.assert_array_equal(a,a.astype(np.uint8).astype(int))
