import unittest
import numpy as np
from stress import Case,input_tape,simulate

class TestStress(unittest.TestCase):
    def test_start_count_fails_exact_case(self):
        # Eight ticks, always high and alarmed, two-tick recovery.
        ones=np.ones((8,1)); zeros=np.zeros((8,1))
        tape=(np.zeros(1),zeros,zeros,ones)
        c=Case("manual",init=1,tpr=1,budget=2)
        self.assertEqual(tuple(simulate(c,"alarm","hard",tape)[0]),(7,2,1,0))
        self.assertEqual(tuple(simulate(c,"alarm","count",tape)[0]),(6,4,2,0))

    def test_zero_hazard_and_no_optimal_recovery_need(self):
        d=input_tape(0,64,100); c=Case("zero",init=0,arrival=0)
        a=simulate(c,"oracle_filter","hard",d)
        self.assertFalse(a.any())
        self.assertFalse(simulate(c,"alarm","hard",d)[:,0].any())

    def test_boundary_underdeclared_and_clipping(self):
        ones=np.ones((6,1));zeros=np.zeros((6,1))
        d=(np.zeros(1),zeros,zeros,ones)
        c=Case("bound",init=1,tpr=1,budget=2,durations=4,declared=2)
        self.assertGreater(simulate(c,"alarm","hard",d)[0,1],2)
        c=Case("clip",init=1,tpr=1,budget=1,durations=4,declared=4)
        self.assertEqual(simulate(c,"alarm","hard",d)[0,1],1)

    def test_invalid_and_immutability(self):
        d=input_tape(0,64,100)
        self.assertFalse(d[1].flags.writeable)
        with self.assertRaises(ValueError):
            simulate(Case("bad",fpr=1.1),"never","hard",d)
        for in_ in (0,1):
            c=Case("absolute",tpr=in_,fpr=in_)
            o=simulate(c,"oracle_filter","hard",d)
            self.assertTrue(np.isfinite(o).all())
            self.assertTrue((o[:,1]<=5).all())

    def test_duration_one_count_equals_hard(self):
        d=input_tape(1,64,100);c=Case("one",durations=1,declared=1)
        np.testing.assert_array_equal(simulate(c,"adaptive","hard",d),simulate(c,"adaptive","count",d))
