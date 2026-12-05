from belief import run
import numpy as np
def test_zero_budget():
 r,d=run(.03,.8,.08,.5,N=100,B=0); assert not d.any()
def test_zero_risk():
 r,d=run(0,.8,.08,.5,N=100); assert not r.any() and not d.any()
def test_perfect():
 r,d=run(1,1,0,.5,N=100,H=5,B=5); assert not r.any() and np.all(d==1)
def test_repeat():
 a=run(.03,.8,.08,.9,N=100); b=run(.03,.8,.08,.9,N=100); assert all(np.array_equal(x,y) for x,y in zip(a,b))
