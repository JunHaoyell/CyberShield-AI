"""Detect rather than silently accept out-of-scope counter wraparound."""
import numpy as np
from actor import Actor, batch
from rl import episode
from source_sim import Rule, run
from test_edges import tape

for h in (100, 10000, 32767, 32768):
    x=tape(h, initial=.1)
    rates=(0,1,0,0)
    q=episode(x,rates,Rule("never"),budget=0,detail=True)[0]
    a=batch(x,rates,Actor(np.zeros(8)),np.ones_like(x.alarm),budget=0,detail=True)[0]
    base=run(x,rates,Rule("never"),budget=0)[0]
    print(f"H={h} Q={q.tolist()} actor={a.tolist()} base={base.tolist()}")
    assert q[0]==a[0]==h
    if h<32768:
        assert q[5]==q[7]==a[5]==a[7]==base[0]==h
    else:
        assert q[5]==q[7]==a[5]==a[7]==base[0]==-32768
