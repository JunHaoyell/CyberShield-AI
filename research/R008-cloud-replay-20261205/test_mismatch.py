import numpy as np
from mismatch import run,REGIMES
from historical.belief import run as old

def test_matched_model_matches_old():
    p=REGIMES['noisy']; a,b=run(p,p,.7,8100,N=100); c,d=old(*p,.7,seed=8100,N=100)
    np.testing.assert_array_equal(a,c);np.testing.assert_array_equal(b,d)
def test_zero_budget():
    a,b=run(REGIMES['higher'],REGIMES['nominal'],.7,8101,N=100,B=0); assert not b.any()
def test_hard_budget_mismatch():
    for p in REGIMES.values():
        a,b=run(p,REGIMES['nominal'],.7,8102,N=200);assert np.max(b)<=.05
