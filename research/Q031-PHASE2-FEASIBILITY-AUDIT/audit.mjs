import {readFileSync} from "node:fs";
function audit(files){
 const check=(v,m)=>{if(!v)throw Error(m);};
 const csv=s=>{const [h,...t]=s.trim().split(/\r?\n/),keys=h.split(",");return t.map(x=>Object.fromEntries(x.split(",").map((v,i)=>[keys[i],v])));};
 const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
 const raw10=csv(files.q10),raw12=csv(files.q12),raw22=csv(files.q22),raw30=csv(files.q30);
 const A={n:raw10.length,risk:mean(raw10.map(x=>x.learning_r-x.rule_r)),downtime:mean(raw10.map(x=>x.learning_d-x.rule_d)),fitCount:new Set(raw10.map(x=>x.k)).size};
 const B={n:raw12.length,risk:mean(raw12.map(x=>x.r-x.mixture_r)),downtime:mean(raw12.map(x=>x.d-x.mixture_d)),fitCount:new Set(raw12.map(x=>x.fit)).size};
 check(A.n===1920&&B.n===1920&&A.fitCount===6&&B.fitCount===6&&A.risk>5&&B.risk>1,"learning pilot check");
 const G=Map.groupBy(raw22,x=>x.scene+":"+x.price);
 const C=[...G].map(([key,z])=>({key,n:z.length,risk:mean(z.map(x=>Number(x.dRisk))),downtime:mean(z.map(x=>Number(x.dDown)))}));
 const S=JSON.parse(files.s22).matched;
 for(const x of C){const y=S.find(z=>z.scene+":"+z.price===x.key);check(y&&x.n===48&&Math.abs(x.risk-y.dRisk)<1e-10&&Math.abs(x.downtime-y.dDown)<1e-10,"q22 paired");}
 const grids=Map.groupBy(raw30,x=>x.scene+":"+x.noise), M=[];
 for(const [key,z] of grids){
  const ref=z.filter(x=>x.policy!=="exact").sort((a,b)=>+a.down-b.down);
  for(const o of z.filter(x=>x.policy==="exact")){
   const d=+o.down;let best=Infinity;
   for(const a of ref.filter(x=>+x.down<=d+1e-10))for(const b of ref.filter(x=>+x.down>=d-1e-10)){
    const t=+b.down-a.down, w=t>1e-10?Math.min(1,Math.max(0,(d-a.down)/t)):0;
    if(Math.abs((1-w)*a.down+w*b.down-d)>1e-9)continue;
    best=Math.min(best,(1-w)*a.risk+w*b.risk);
   }
   const y=JSON.parse(files.s30).match.find(x=>x.scene+":"+x.noise===key&&x.price===+o.price);
   check(y&&Math.abs(best-o.risk-y.gap)<1e-9,"q30 matched");M.push(best-o.risk);
  }
 }
 check(C.length===12&&C.filter(a=>a.risk<0&&Math.abs(a.downtime)<=.2).length===7&&M.length===48,"point accounting");
 return {q010:A,q012:B,q022:{rows:raw22.length,pointMatchedLowerRisk:7,byPoint:C},q030:{rows:raw30.length,points:M.length,maxGap:Math.max(...M)}};
}
const paths={"q10":"research/Q010-TABULAR-ALLOCATION-PILOT/comparison-per-tape.csv","q12":"research/Q012-BASELINE-RELATIVE-PILOT/paired-development.csv","q22":"research/Q022-OBSERVATION-LOOKAHEAD/paired-development.csv","s22":"research/Q022-OBSERVATION-LOOKAHEAD/summary.json","q30":"research/Q030-LOAD-BELIEF-PLANNING/exact-risk.csv","s30":"research/Q030-LOAD-BELIEF-PLANNING/summary.json"};
console.log(JSON.stringify(audit(Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,readFileSync(v,"utf8")])))));
