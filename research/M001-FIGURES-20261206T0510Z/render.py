"""Deterministic SVG/TSV renderers for fixed CyberShield evidence (no model execution)."""
import csv
from fractions import Fraction
import html
import json
from pathlib import Path
import sys

METHODS={"fixed_q":"Fixed-cost Q","greedy_probe_q":"Greedy-probe Q","shielded_actor":"Shielded policy gradient"}
STRESS={
 "reference/adaptive/hard":"Correct bound; time gate",
 "reference/adaptive/count":"Count gate only",
 "reference/adaptive/none":"No resource gate",
 "slow_underdeclared/adaptive/hard":"True max 4; declared max 2",
 "slow_correct_bound/adaptive/hard":"True and declared max 4"}
COLORS=("#216687","#b54338","#b54338","#b54338","#216687")

def txt(x,y,s,style="",anchor="start"):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" style="{style}">{html.escape(s)}</text>'

def line(x1,y1,x2,y2,stroke="#d9e3eb",thick=1,dash=""):
    extra=f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.4f}" y1="{y1:.4f}" x2="{x2:.4f}" y2="{y2:.4f}" stroke="{stroke}" stroke-width="{thick}"{extra}/>'

def svg(root,name,elems,h=340):
    content=[f'<svg xmlns="http://www.w3.org/2000/svg" width="820" height="{h}" viewBox="0 0 820 {h}" role="img">',f'<title>{html.escape(name)}</title>',
             '<rect width="100%" height="100%" fill="#ffffff"/>',
             '<g font-family="Arial, sans-serif" fill="#183047" font-size="15">',*elems,'</g>','</svg>']
    (root/(name+".svg")).write_text("\n".join(content)+"\n")

def table(root,name,header,rows):
    with (root/(name+".tsv")).open("w",newline="") as f:
        w=csv.writer(f,delimiter="\t",lineterminator="\n")
        w.writerow(header);w.writerows(rows)

def risk_figure(root,j):
    rows=[]
    for m,label in METHODS.items():
        d=j["id"]["all"]["methods"][m]
        risk=d["risk_delta"];down=d["down_delta"];lo,hi=risk["bootstrap95"]
        rows.append((m,label,risk["mean"],lo,hi,down["mean"],j["ID_Holm"][m]))
    table(root,"id_risk",["method","label","risk_delta","bootstrap95_lo","bootstrap95_hi","down_delta","holm_p"],rows)
    scale=lambda v:245+(v+1.2)/3.4*520
    nodes=[txt(28,43,"Formal held-out test: no learner improved risk","font-size:24px;font-weight:bold"),
           txt(28,69,"Candidate minus downtime-calibrated rules, per 100-tick synthetic run")]
    for v in (-1,0,1,2):
        col=("#ae483d" if v==-1 else ("#526c80" if v==0 else "#d9e3eb"))
        nodes.extend([line(scale(v),99,scale(v),248,col,1,"4 4" if v==-1 else ""),txt(round(scale(v)),271,str(v),anchor="middle")])
    for i,(_,label,mean,lo,hi,_,_) in enumerate(rows):
        y=123+i*48
        nodes.extend([txt(28,y+5,label),line(scale(lo),y,scale(hi),y,"#216687",4),
                      f'<circle cx="{scale(mean):.4f}" cy="{y}" r="6" fill="#216687"/>'])
    nodes.extend([txt(505,300,"Risk difference (ticks); positive means higher risk",anchor="middle"),
                  txt(28,324,"Bars: 95% descriptive seed-bootstrap intervals. Dashed line: benefit threshold (−1 tick).","font-size:13px")])
    svg(root,"id_risk",nodes)

def stress_figure(root,l):
    cells=[(k,label,l[k]["n"],l[k]["violations"],l[k]["viol_rate"],l[k]["max_excess"]) for k,label in STRESS.items()]
    table(root,"shield_stress",["cell","label","episodes","violations","fraction","max_excess"],cells)
    x=lambda v:275+490*v
    nodes=[txt(28,43,"The hard gate depends on the recovery bound","font-size:24px;font-weight:bold"),
           txt(28,70,"Budget exceedance in separate developmental simulations (adaptive rule)")]
    for v in (0,.25,.5,.75,1):
        nodes.extend([line(x(v),96,x(v),285),txt(round(x(v)),308,f"{100*v:.0f}%",anchor="middle")])
    for i,(_,label,n,bad,rate,_) in enumerate(cells):
        y=105+35*i
        nodes.extend([txt(28,y+17,label),
                      f'<rect x="275" y="{y}" width="{490*rate:.4f}" height="23" fill="{COLORS[i]}"/>',
                      txt(min(763,round(x(rate)+7)),y+18,f"{bad}/{n}","font-size:13px;fill:white" if rate>.9 else "font-size:13px","end" if rate>.9 else "start")])
    nodes.append(txt(28,339,"Bounds 2 and 4 are in ticks; a correct bound is a modeling assumption.","font-size:13px"))
    svg(root,"shield_stress",nodes,359)

def pareto_figure(root,c):
    datasets={k:[tuple(float(Fraction(s)) for s in p) for p in v["vertices_down_risk"]]
              for k,v in c.items()}
    table(root,"exact_frontier",["alert_regime","vertex","down_ticks","risk_ticks"],
          [(k,i,*pair) for k,v in c.items() for i,pair in enumerate(v["vertices_down_risk"])])
    x=lambda d:105+325*d
    y=lambda r:275-110*r
    nodes=[txt(28,43,"Exact risk and downtime trade-off in a four-tick model","font-size:24px;font-weight:bold"),
           txt(28,69,"Episode-level mixtures under the toy model's 2-tick hard cap")]
    for d in (0,.5,1,1.5,2):
        nodes.extend([line(x(d),100,x(d),275),txt(round(x(d)),295,str(d),anchor="middle")])
    for r in (0,.5,1,1.5):
        nodes.extend([line(105,y(r),755,y(r)),txt(80,round(y(r)+5),str(r),anchor="end")])
    for i,(k,pairs) in enumerate(datasets.items()):
        col=("#216687","#8b4d24","#6955a8")[i]
        for a,b in zip(pairs,pairs[1:]):nodes.append(line(x(a[0]),y(a[1]),x(b[0]),y(b[1]),col,2))
        nodes.extend([line(115+i*210,357,147+i*210,357,col,3),txt(153+i*210,362,k)])
    nodes.extend([txt(28,96,"Risk"),txt(430,319,"Expected downtime (ticks)",anchor="middle")])
    svg(root,"exact_frontier",nodes,380)

def main(data,output):
    output.mkdir(parents=True,exist_ok=True)
    j=json.loads((data/"j001.json").read_text())
    l=json.loads((data/"l001.json").read_text())
    c=json.loads((data/"c001.json").read_text())
    p=json.loads((data/"prefreeze.json").read_text())
    assert p["models"]==72 and p["training"]==110592 and p["dual_probe"]==55296
    table(output,"fairness_workload",["method","seeds","learning_trajectories_per_seed","additional_probe_trajectories_per_seed","all_learning_trajectories","all_probe_trajectories"],
          [(m,24,p["training"]//72,p["dual_probe"]//24 if m=="greedy_probe_q" else 0,
            p["training"]//3,p["dual_probe"] if m=="greedy_probe_q" else 0) for m in METHODS])
    risk_figure(output,j);stress_figure(output,l);pareto_figure(output,c)

if __name__=="__main__":
    main(Path(sys.argv[1]),Path(sys.argv[2]))
