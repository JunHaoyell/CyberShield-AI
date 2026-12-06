import unittest
from fractions import Fraction as F

from model import CASES, HORIZON, BUDGET, planner
from frontier import outcomes, match, frontier, solve


class FrontierTest(unittest.TestCase):
    def test_one_tick_perfect_exact(self):
        v,_=frontier(CASES["perfect"],1,1)
        self.assertEqual(v,[(0,F(1,4)),(F(1,4),0)])
        self.assertEqual(match(v,F(1,8)),(F(1,8),F(1,2),0,1))

    def test_zero_budget(self):
        for rates in CASES.values():
            v,_=frontier(rates,0,HORIZON)
            self.assertEqual(v,[(0,F(182,125))])
            with self.assertRaises(ValueError):
                match(v,F(1,5))

    def test_endpoints_match_b001(self):
        for rates in CASES.values():
            v,_=frontier(rates,BUDGET,HORIZON)
            expect,_=planner(rates,BUDGET,HORIZON)
            self.assertEqual(v[0],(0,F(182,125)))
            self.assertEqual(v[-1][1],expect)

    def test_each_segment_has_exact_certificate(self):
        for rates in CASES.values():
            v,c=frontier(rates,BUDGET,HORIZON)
            last=None
            for (dl,rl),(dr,rr) in zip(v,v[1:]):
                self.assertTrue(dl<dr and rl>rr)
                p=(rl-rr)/(dr-dl)
                d,r=c[p]
                self.assertEqual(p*d+r,p*dl+rl)
                self.assertTrue(last is None or last>p)
                last=p

    def test_matching_and_interior_price_audit(self):
        for key,rates in CASES.items():
            v,_=frontier(rates,BUDGET,HORIZON)
            for a in range(1,10):
                p=F(a,10)
                d,r=solve(rates,BUDGET,HORIZON,p)[0]
                self.assertEqual(r+p*d,min(rv+p*dv for dv,rv in v))
            row=outcomes()[key]["alarm_rule"]
            d=F(row["mean_downtime"])
            self.assertGreaterEqual(F(row["risk_gap"]),0)
            i,j=row["vertex_ids"]
            w=F(row["mix_upper_probability"])
            self.assertEqual(d,(1-w)*v[i][0]+w*v[j][0])


if __name__=="__main__":
    unittest.main()
