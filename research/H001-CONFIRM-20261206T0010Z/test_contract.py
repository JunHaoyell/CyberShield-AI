import itertools
import unittest
import numpy as np
from contract import (PLAN, METHODS, BLOCKS, N, key, fit_weight, mix,
                      enforce_access, composite, holm, percentile_seed_ci)

class TestContract(unittest.TestCase):
    def test_domain_collisions_and_ood_nonoverlap(self):
        seen=set()
        for p,cfg in BLOCKS.items():
            s=PLAN["training_seed_ids"] if p in ("train","dual_probe") else [None]
            for b,env,ch,seed in itertools.product(
                range(cfg["blocks"][0],cfg["blocks"][1]+1),PLAN["regimes"][p],
                ("initial","alarms","transition","duration","action","exploration","init"),s):
                k=key(p,b,env,ch,seed)
                self.assertNotIn(k,seen)
                seen.add(k)
        self.assertEqual(len(seen),24864)
        self.assertFalse(set(PLAN["regimes"]["train"])&set(PLAN["regimes"]["ood"]))
        self.assertEqual(len(set(PLAN["training_seed_ids"])),24)

    def test_phase_and_seed_policy(self):
        enforce_access("fit","train")
        enforce_access("calibrate","calibration")
        enforce_access("evaluate","id")
        for phase,partition in [("fit","id"),("fit","ood"),("calibrate","id"),
                                 ("evaluate","train"),("unknown","id")]:
            with self.assertRaises(PermissionError):
                enforce_access(phase,partition)
        with self.assertRaises(ValueError):
            key("id",0,"nominal","alarms",76001)
        with self.assertRaises(ValueError):
            key("train",0,"nominal","alarms")

    def test_mixture_contract(self):
        self.assertEqual(fit_weight(5,4),1)
        np.testing.assert_allclose(mix(fit_weight(3,4),[50,4],[58,0]),[52,3])
        with self.assertRaises(ValueError):
            fit_weight(3,0)

    def test_joint_hypothesis_prevents_false_success(self):
        d=np.linspace(-.02,.02,N)
        r=np.linspace(-2,-1.8,N)
        self.assertLess(composite(r,d,0),.05/3)
        self.assertGreater(composite(r,d+.3,0),.05)
        self.assertGreater(composite(r+1.5,d,0),.05)
        self.assertEqual(composite(r,d,1),1.)
        self.assertEqual(composite(np.full(N,-2.),d,0),1.)
        with self.assertRaises(ValueError):
            composite(r[:-1],d,0)

    def test_holm_and_bootstrap(self):
        np.testing.assert_allclose(holm([.041,.009,.02]),[.041,.027,.040])
        x=np.arange(N)
        np.testing.assert_array_equal(percentile_seed_ci(x),percentile_seed_ci(x))
        self.assertLess(percentile_seed_ci(x)[0],x.mean())
        self.assertGreater(percentile_seed_ci(x)[1],x.mean())
