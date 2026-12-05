"""Finite synthetic risk/availability fixture (no network access)."""
from dataclasses import dataclass
from fractions import Fraction as F
from functools import cache
import hashlib
from itertools import product
import json
import random

HORIZON, BUDGET = 4, 2
PRIOR, ARRIVAL, PERSIST = F(1, 4), F(1, 5), F(4, 5)
DURATIONS = ((1, F(1, 2)), (2, F(1, 2)))
CASES = {"perfect": (F(1), F(0)), "informative": (F(4,5), F(1,5)),
         "uninformative": (F(1,2), F(1,2))}


@dataclass(frozen=True)
class View:
    t: int
    left: int
    spent: int
    belief: F
    alarm: int


def obs_prob(x, y, rates):
    p = rates[0] if x else rates[1]
    return p if y else 1-p


def observations(prior, rates):
    for y in (0,1):
        high = prior * obs_prob(1,y,rates)
        low = (1-prior) * obs_prob(0,y,rates)
        if high + low:
            yield y, high+low, high/(high+low)


def allowed(v, B, T):
    return not v.left and v.spent + min(2, T-v.t) <= B


def effects(v, start):
    for d, prob in DURATIONS if start else ((v.left, F(1)),):
        down = int(d > 0)
        yield (d-down, v.spent+down, prob,
               ARRIVAL if start else ARRIVAL+(PERSIST-ARRIVAL)*v.belief)


def planner(rates, B, T):
    @cache
    def value(t, left, spent, prior):
        if t == T:
            return F()
        return sum(w*min(options(View(t,left,spent,b,y)).values())
                   for y,w,b in observations(prior,rates))

    def options(v):
        return {a: (0 if a else v.belief) + sum(
            p*value(v.t+1,l,s,b) for l,s,p,b in effects(v,a))
                for a in (False,True) if not a or allowed(v,B,T)}

    def policy(v):
        scores = options(v)
        return min(scores, key=scores.get)  # wait on exact tie

    return value(0,0,0,PRIOR), policy


def evaluate(policy, rates, B, T):
    # Independent forward enumeration: Bayesian update from joint path mass,
    # not from the planner's belief recursion or transition helpers.
    stats = dict(mass=F(), risk=F(), downtime=F(), violations=F(), starts=F())
    def walk(t, left, spent, starts, total_risk_mass, mass):
        if t == T:
            prob = sum(mass)
            stats["mass"] += prob
            stats["risk"] += sum(total_risk_mass)
            stats["downtime"] += spent*prob
            stats["violations"] += (spent > B)*prob
            stats["starts"] += starts*prob
            return
        for alarm in (0,1):
            likelihood = tuple(p if alarm else 1-p for p in reversed(rates))
            observed = tuple(mass[x]*likelihood[x] for x in (0,1))
            if not sum(observed):
                continue
            accumulated = tuple(total_risk_mass[x]*likelihood[x] for x in (0,1))
            view = View(t,left,spent,observed[1]/sum(observed),alarm)
            start = policy(view)
            if start and (left or spent+min(2,T-t)>B):
                raise AssertionError("invalid action under shared time guard")
            for d, w in ((1,F(1,2)),(2,F(1,2))) if start else ((left,F(1)),):
                m, r = [F(),F()], [F(),F()]
                for x in (0,1):
                    high_p = F(1,5) if start or not x else F(4,5)
                    for z,p in enumerate((1-high_p, high_p)):
                        m[z] += w*p*observed[x]
                        r[z] += w*p*(accumulated[x]+(not start)*x*observed[x])
                walk(t+1,max(0,d-1),spent+bool(d),starts+start,r,m)
    walk(0,0,0,0,(F(),F()),(1-PRIOR,PRIOR))
    return stats


def tape(seed, T):
    """Counter-keyed uniforms; unaffected by actions/branches or read order."""
    streams = {}
    for name in ("initial","alarm","transition","duration"):
        draws = []
        for t in range(T):
            key = f"b001:{seed}:{name}:{t}".encode()
            rng = random.Random(int.from_bytes(hashlib.sha256(key).digest(),"big"))
            draws.append(F(rng.getrandbits(53),2**53))
        streams[name] = tuple(draws)
    return streams


def rollout(policy, rates, B, T, draws):
    # Used only for leakage/coupling properties, not for exact result estimates.
    x = int(draws["initial"][0] < PRIOR)
    prior, left, spent = PRIOR, 0, 0
    trace = []
    for t in range(T):
        y = int(draws["alarm"][t] < (rates[0] if x else rates[1]))
        _, _, b = next(row for row in observations(prior,rates) if row[0]==y)
        v = View(t,left,spent,b,y)
        a = policy(v)
        if a and not allowed(v,B,T):
            raise AssertionError("invalid time guard action")
        d = 1 + int(draws["duration"][t]>=F(1,2)) if a else left
        trace.append((v,a,x,d))
        left, spent = max(0,d-1), spent+bool(d)
        x = int(draws["transition"][t] < (ARRIVAL if a or not x else PERSIST))
        prior = ARRIVAL if a else ARRIVAL + (PERSIST-ARRIVAL)*b
    return tuple(trace)


def main():
    output = {}
    for name, rates in CASES.items():
        exact, opt = planner(rates,BUDGET,HORIZON)
        output[name] = {}
        for label,p in (("never",lambda v: False),
                        ("alarm_rule",lambda v: bool(v.alarm) and allowed(v,BUDGET,HORIZON)),
                        ("opt",opt)):
            stats = evaluate(p,rates,BUDGET,HORIZON)
            assert stats["mass"] == 1 and not stats["violations"]
            if label=="opt":
                assert stats["risk"]==exact
            output[name][label] = {k:str(v) for k,v in stats.items()}
    print(json.dumps(output,indent=2))


if __name__ == "__main__":
    main()
