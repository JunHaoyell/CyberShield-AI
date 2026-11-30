import pytest
from src.exact import evaluate

def test_zero_risk():
    assert evaluate((0,0,0,0),0,.8,.08)==(0,0)

def test_one_step():
    assert evaluate((0,0,0,0),.03,.8,.08,1)==pytest.approx((.03,0))

def test_always_restore():
    assert evaluate((1,1,1,1),.03,.8,.08)==pytest.approx((0,1))

def test_perfect_alert():
    assert evaluate((0,1,0,1),.03,1,0)==pytest.approx((0,.03))

def test_monitor_formula():
    assert evaluate((0,0,0,0),.03,.8,.08)[0]==pytest.approx(sum(1-.97**t for t in range(1,101))/100)
