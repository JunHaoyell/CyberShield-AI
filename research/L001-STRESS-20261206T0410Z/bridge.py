"""Regression cross-check against the unchanged I001 simulator."""
import itertools
import numpy as np
from stress import Case,input_tape,simulate
from source_sim import REGIMES,Tape,Rule,run

n=0
for block,(a,b),budget in itertools.product(range(4),(("never",Rule("never")),("alarm",Rule("alarm")),
                       ("fixed",Rule("belief",.8)),("adaptive",Rule("belief",.8,.5))),(0,2,5,10)):
    t=input_tape(block,64,100)
    stress=simulate(Case("reference",budget=budget),a,"hard",t)[:,:3]
    original=run(Tape(*t),REGIMES["nominal"],b,budget)
    np.testing.assert_array_equal(stress,original)
    n+=len(stress)
print(f"{n} policy–episode risk/down/action vectors exactly match unmodified I001 simulation")
