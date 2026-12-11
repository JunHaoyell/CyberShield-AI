import {readFileSync} from "node:fs";
const ck=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9;
const csv=s=>s.trim().split("\n").slice(1).map(l=>l.split(",").map(Number)),jsonl=s=>s.trim().split("\n").map(JSON.parse);
const max=a=>Math.max(...a),ct=(a,f)=>a.filter(f).length,key=(...a)=>a.join();
function audit(raw){
 const [A,B,C,D,E,F]=raw.map((list,i)=>list.flatMap(i===0?jsonl:csv));
 const sizes=[A,B,C,D,E,F].map(a=>a.length);ck(key(...sizes)==="1152,6912,1152,1728,1296,3456","size mismatch");
 ck(A.every(x=>x.downtime===5&&near(x.joint,x.brute)&&near(x.gap,x.projected-x.brute)),"Q094 risk");
 ck(B.every(x=>near(x[6],x[3]-x[5])&&near(x[7],x[4]-x[5])&&Math.min(x[6],x[7])>-1e-9),"Q095 risk");
 ck(C.every(x=>near(x[9],x[5]-x[8])&&near(x[10],x[6]-x[8])&&near(x[11],x[7]-x[8])),"Q096 decomposition");
 ck(D.every(x=>near(x[11],x[6]-x[7])&&near(x[12],x[8]-x[7])&&x[7]>=x[9]-1e-9),"Q097 oracle");
 const a95=new Map(B.map(x=>[key(...x.slice(0,3)),x]));
 const a96=new Map(C.map(x=>[key(...x.slice(0,5)),x]));
 const a97=new Map(D.map(x=>[key(...x.slice(0,6)),x]));
 const a98=new Map(E.map(x=>[key(...x.slice(0,6)),x]));
 const C0=C.filter(x=>x[3]===0);for(const x of C0){const y=a95.get(key(x[0],x[4],.25));ck(y&&near(y[3],x[5])&&near(y[4],x[7])&&near(y[5],x[8]),"Q095→Q096 zero propagation");}
 const D0=D.filter(x=>x[4]===0&&x[5]===.5);for(const x of D0){const [,a,b,h]=x,l=a96.get(key(x[0],a,b,h,.75)),r=a96.get(key(x[0],b,a,h,.75));ck(l&&r&&near((l[8]+r[8])/2,x[9]),"Q096→Q097 oracle");}
 for(const x of E){const y=a97.get(key(...x.slice(0,4),32,.65));ck(y&&near(x[6],y[6])&&near(x[7],y[9]),"Q097→Q098 prior/oracle");}
 const F0=F.filter(x=>x[5]===0&&x[6]===0);for(const x of F0){const y=a98.get(key(...x.slice(0,5),.5));ck(y&&near(x[7],y[12])&&near(x[10],y[10]),"Q098→Q099 exact cancellation");}
 ck(E.filter(x=>x[5]===.5).every(x=>near(x[11],.5))&&F.filter(x=>x[5]===.5).every(x=>near(x[7],.5)&&near(x[8],.5)),"alias boundary");
 ck(F.every(x=>near(x[11],x[9]-x[10]-x[6])),"cost accounting");
 const paid=F.filter(x=>x[4]===128&&x[5]===.25&&x[6]===.75);
 return {sizes,archivedRows:sum(sizes),crossChecks:[C0.length,D0.length,E.length,F0.length],q94:{weakAt1:ct(A,x=>x.additiveGap>=1),strongAt1:ct(A,x=>x.gap>=1),strongMax:max(A.map(x=>x.gap))},q95:{strongAt1:ct(B,x=>x[6]>=1),strongMax:max(B.map(x=>x[6])),infoMax:max(B.map(x=>x[7]))},q96:{weakAt1:ct(C,x=>x[9]>=1),strongAt1:ct(C,x=>x[10]>=1),strongMax:max(C.map(x=>x[10]))},q97:{strongAt1:ct(D,x=>x[12]>=1),strongMax:max(D.map(x=>x[12]))},q98:{aliasBalancedMean:sum(E.filter(x=>x[4]===128&&x[5]===.5).map(x=>x[12]))/144},q99:{paidAt1:ct(paid,x=>x[11]>=1),paidMax:max(paid.map(x=>x[11]))},training:0,formal:0};
}
const sum=x=>x.reduce((a,b)=>a+b,0);

const raw=[["../Q094-CORRELATED-SERVICE-RECOVERY/results.jsonl"],["../Q095-TWO-RECOVERY-FEEDBACK/raw-0.50.csv","../Q095-TWO-RECOVERY-FEEDBACK/raw-0.75.csv","../Q095-TWO-RECOVERY-FEEDBACK/raw-1.00.csv"],["../Q096-PROPAGATING-SERVICE-FAILURES/results.csv"],["../Q097-SYNTHETIC-DIRECTION-CALIBRATION/results.csv"],["../Q098-BALANCED-MEASUREMENT-DESIGN/results.csv"],["../Q099-RESIDUAL-BIAS-COST/raw-32.csv","../Q099-RESIDUAL-BIAS-COST/raw-128.csv"]];
process.stdout.write(JSON.stringify(audit(raw.map(g=>g.map(p=>readFileSync(new URL(p,import.meta.url),"utf8")))),null,2)+"\n");
