import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9;
function audit([a,b,c,d]){
 A([a,b,c,d].map(r=>r.length).join()==="216,240,240,72","archive sizes");
 const B=new Map(b.map(x=>[[x.i,x.h,x.cap].join(),x]));
 for(const x of b.filter(x=>!x.h)){
  const v=a[x.i];A(near(v.ex.gain,x.a.gain)&&near(v.rolling.gain,x.b.gain),"deterministic Q105 anchor");
 }
 for(const x of c){
  const y=B.get([x.i,x.h,x.cap].join());
  A(y&&near(y.a.gain,x.oracle.gain)&&near(y.a.spent,x.oracle.spent),"Q106 oracle reuse");
 }
 A(a.every(x=>x.ex.viol===0&&x.rolling.viol===0&&x.first.viol===0),"Q105 zero rolling violations");
 A(d.every(x=>near(x.gain,x.bayes[0]-x.rolling[0])&&near(x.meanGap,x.bayes[1]-x.rolling[1])),"Q108 paired arithmetic");
 const match=c.filter(x=>x.matchedGap!==null);
 const w=b.find(x=>x.i===131&&x.cap===2&&x.h===.25), v=c.find(x=>x.i===131&&x.cap===2&&x.h===.25);
 A(w&&v&&near(v.gap,0)&&Math.abs(w.a.spent-w.b.spent)<1e-9&&Math.abs(w.a.spent-w.l.spent)<1e-9,"witness closure");
 const patterns=[...new Map(a.map(r=>[r.times.join(),r.times])).values()];
 const checks=[];
 for(const times of patterns)for(const cap of [2,3]){
  let feasible=0,recentGroups=0,extensions=0,ordered=0;
  function full(ticks){
   if(ticks.length>5)return false;
   for(let l=-19;l<100;l++)if(ticks.filter(t=>l<=t&&t<l+20).length>cap)return false;
   return true;
  }
  const G=new Set();
  function walk(i,ticks){
   if(i===times.length||!full(ticks))return;feasible++;
   const t=times[i],z=ticks.filter(v=>v>=t-19),key=[i,ticks.length,z.join()].join("|");
   G.add(key);
   let was=true;
   for(const d of [0,1,2]){
    const end=Array.from({length:d},(_,j)=>t+j),brute=full(ticks.concat(end));
    const reduced=ticks.length+d<=5&&end.every(u=>z.concat(end).filter(v=>u-19<=v&&v<=u).length<=cap);
    A(brute===reduced,"compressed state guard");
    A(!brute||was,"non-increasing legality in duration");
    if(d&&brute===was)ordered++;
    was=brute;extensions++;
    if(brute)walk(i+1,ticks.concat(end));
   }
  }
  walk(0,[]);recentGroups=G.size;checks.push({times,cap,feasible,recentGroups,extensions,ordered});
 }
 const max=a=>Math.max(...a);
 return {checks,summary:{archived:768,deterministicCrossChecks:b.filter(x=>!x.h).length,oracleCrossChecks:c.length,knownMatchedAt1:match.filter(x=>x.matchedGap>=1).length,knownMatchedMax:max(match.map(x=>x.matchedGap)),unknownMax:max(d.map(x=>x.gain)),retiredGap:w.gap,retiredWithStrong:v.gap,rollingWitness:a.filter(x=>x.total.viol>0).length,checkedExtensions:checks.reduce((x,r)=>x+r.extensions,0),training:0,formal:0}};
}

const files=["../Q105-ROLLING-DOWNTIME-CAP/results.json","../Q106-RANDOM-REPAIR-DURATION/results.json","../Q107-STOCHASTIC-ROLLING-COMPARATOR/results.json","../Q108-UNKNOWN-CONDITIONAL-DURATION/results.json"];
const a=audit(files.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.checks,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
