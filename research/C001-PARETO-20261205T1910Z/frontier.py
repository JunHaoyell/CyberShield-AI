"""Exact convex risk/downtime frontier of the isolated B001 fixture."""
from fractions import Fraction as F
from functools import cache
import json

from model import (CASES, PRIOR, HORIZON, BUDGET, View, allowed,
                   effects, observations, evaluate)


def solve(rates, B, T, lam):
    if lam < 0:
        raise ValueError("negative downtime price")

    @cache
    def value(t, left, spent, prior):
        if t == T:
            return F(), F()
        terms = [(p, best(View(t,left,spent,b,y))[1])
                 for y,p,b in observations(prior,rates)]
        return tuple(sum(p*pair[i] for p,pair in terms) for i in (0,1))

    def best(v):
        options = []
        for a in (False,True):
            if a and not allowed(v,B,T):
                continue
            r, d = F() if a else v.belief, F()
            for l,s,p,b in effects(v,a):
                future_r, future_d = value(v.t+1,l,s,b)
                r += p*future_r
                d += p*(s-v.spent+future_d)
            options.append((a,(r,d)))
        return min(options, key=lambda item: (item[1][0] + lam*item[1][1], item[1][1]))

    r,d=value(0,0,0,PRIOR)
    return (d,r), lambda v:best(v)[0]


def frontier(rates, B, T):
    certificates={}
    def oracle(lam):
        point, policy=solve(rates,B,T,lam)
        s=evaluate(policy,rates,B,T)
        assert (s["downtime"],s["risk"],s["violations"],s["mass"]) == (*point,0,1)
        certificates[lam]=point
        return point
    left,right=oracle(F(T+1)),oracle(F())
    def split(a,b):
        if a==b:
            return [a]
        assert a[0]<b[0] and a[1]>b[1]
        price=(a[1]-b[1])/(b[0]-a[0])
        c=oracle(price)
        gap=a[1]+price*a[0]-(c[1]+price*c[0])
        assert gap>=0
        if not gap:
            return [a,b]
        assert a[0]<c[0]<b[0]
        return split(a,c)[:-1]+split(c,b)
    return split(left,right), certificates


def match(vertices, target):
    """Minimum risk at target downtime, including episode-level mixtures."""
    if not vertices[0][0]<=target<=vertices[-1][0]:
        raise ValueError("target outside exposed frontier range")
    for idx,(d,r) in enumerate(vertices):
        if d==target:
            return r,F(),idx,idx
        if d>target:
            d0,r0=vertices[idx-1]
            w=(target-d0)/(d-d0)
            return (1-w)*r0+w*r,w,idx-1,idx
    raise AssertionError("unreachable")


def outcomes(T=HORIZON, B=BUDGET):
    answer={}
    for key,rates in CASES.items():
        vertices, certs=frontier(rates,B,T)
        baseline=evaluate(lambda v:bool(v.alarm) and allowed(v,B,T),rates,B,T)
        d,r=baseline["downtime"],baseline["risk"]
        if d<=vertices[-1][0]:
            matched,w,i,j=match(vertices,d)
            comparison={"mean_downtime":str(d),"risk":str(r),"matched_risk":str(matched),
                        "risk_gap":str(r-matched),"mix_upper_probability":str(w),
                        "vertex_ids":[i,j]}
            assert r>=matched
        else:
            # Minimum-risk vertex already uses less time; do not extrapolate.
            comparison={"mean_downtime":str(d),"risk":str(r),
                        "min_risk_with_leq_downtime":str(vertices[-1][1])}
        answer[key]={"vertices_down_risk":[list(map(str,row)) for row in vertices],
                     "oracle_price_down_risk":[list(map(str,(p,*x))) for p,x in sorted(certs.items())],
                     "alarm_rule":comparison}
    return answer


if __name__=="__main__":
    print(json.dumps(outcomes(),indent=2))
