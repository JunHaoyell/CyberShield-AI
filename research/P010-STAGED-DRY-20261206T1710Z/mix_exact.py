"""Exact finite-policy comparator for an offline synthetic service benchmark."""
from dataclasses import dataclass
from fractions import Fraction as F
from itertools import combinations
from math import isfinite

@dataclass(frozen=True)
class Point:
    name: str
    down: F
    risk: F

@dataclass(frozen=True)
class Match:
    left: str
    right: str
    right_weight: F
    target: F
    calibration_risk: F

def points_from_counts(names, counts, budget=5, horizon=100):
    if len(names)!=len(set(names)) or set(names)!=set(counts):
        raise ValueError("unregistered or duplicate rule")
    points=[]
    for name in names:
        n,down,risk=counts[name]
        if any(type(v) is not int for v in (n,down,risk)) or n<1 or not 0<=down<=budget*n or not 0<=risk<=horizon*n:
            raise ValueError("invalid totals")
        points.append(Point(name,F(down,n),F(risk,n)))
    return tuple(points)

def calibrate(phase, points, target):
    if phase!="calibration": raise PermissionError("weights can only be fit during calibration")
    if not isinstance(target,F): raise TypeError("exact rational target required")
    if not points or len({p.name for p in points})!=len(points):
        raise ValueError("nonempty unique policies required")
    candidates=[]
    for p in points:
        if p.down==target: candidates.append(Match(p.name,p.name,F(0),target,p.risk))
    for a,b in combinations(sorted(points,key=lambda p:p.name),2):
        if a.down==b.down or not min(a.down,b.down)<target<max(a.down,b.down):
            continue
        w=(target-a.down)/(b.down-a.down)
        candidates.append(Match(a.name,b.name,w,target,(1-w)*a.risk+w*b.risk))
    return min(candidates,key=lambda m:(m.calibration_risk,m.left,m.right,m.right_weight),default=None)

def apply_frozen(match, points):
    if match is None: return None
    table={p.name:p for p in points}
    if len(table)!=len(points) or not 0<=match.right_weight<=1:
        raise ValueError("invalid frozen mixture or duplicate evaluation point")
    a,b=table[match.left],table[match.right]
    w=match.right_weight
    return Point("frozen",(1-w)*a.down+w*b.down,(1-w)*a.risk+w*b.risk)
