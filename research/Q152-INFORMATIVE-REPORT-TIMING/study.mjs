import {readFileSync,writeFileSync} from "node:fs";
const H=5, EPS=1e-9, ok=(b,m)=>{if(!b)throw Error(m)};
function solve(p,f,e,d){
 const risk={exact:0,ignoreTiming:0,timed2:0,timed3:0,ignoreReports:0}, ma=[0,0,0,0,0];let maxErr=0,n=0;
 const obs=(k,z,timing)=>{
   if(k===4)return timing?d[z]:1;
   const label=k%2, late=k>=2;
   return (label===z?1-e:e)*(timing?(late?d[z]:1-d[z]):1);
 };
 function m(seq,cutoff,timing){
   let b=[1-p,p];
   for(let j=0;j<seq.length;j++){
     if(j)b=[b[0]*(1-f)+b[1]*f,b[1]*(1-f)+b[0]*f];
     if(j>=cutoff)b=b.map((v,z)=>v*obs(seq[j],z,timing));
   }
   return b;
 }
 function raw(seq){
  const q=[0,0];
  for(let s=0;s<2**seq.length;s++){
   let z=(s&1), v=z?p:1-p;
   for(let j=0;j<seq.length;j++){const t=(s>>j)&1;if(j)v*=t===z?1-f:f;z=t;v*=obs(seq[j],z,true)}
   q[z]+=v;
  }
  return q;
 }
 const names=Object.keys(risk);
 for(let t=0;t<H;t++){
  const walk=(seq)=>{
   if(seq.length<=t){for(const k of seq.length===t?[0,1,4]:[0,1,2,3])walk([...seq,k]);return}
   const q=raw(seq), b=m(seq,0,true), tot=q[0]+q[1];
   maxErr=Math.max(maxErr,Math.abs(q[0]-b[0]),Math.abs(q[1]-b[1]));
   const bets=[b,m(seq,0,false),m(seq,Math.max(0,t-1),true),m(seq,Math.max(0,t-2),true),m(seq,t+1,false)];
   bets.forEach((x,i)=>{risk[names[i]]+=4*q[x[1]>x[0]+1e-14?0:1]});
   ma[t]+=tot;n++;
  };walk([]);
 }
 ok(ma.every(x=>Math.abs(x-1)<EPS)&&maxErr<EPS,"mass/posterior");
 ok(names.every(k=>risk.exact<=risk[k]+EPS),"exact risk dominance");
 if(d[0]===d[1])ok(Math.abs(risk.exact-risk.ignoreTiming)<EPS,"uninformative delay");
 if(e===.5&&d[0]===d[1])ok(Math.abs(risk.exact-risk.ignoreReports)<EPS,"uninformative report");
 return {p,f,e,d,risk,timingGap:risk.ignoreTiming-risk.exact,twoGap:risk.timed2-risk.exact,threeGap:risk.timed3-risk.exact,detectedHistories:n,clockTicks:100,downtimeTicks:5};
}
function run(old){
 ok(old.longPosteriorChecks===12800,"continuity");const rows=[];
 for(const p of [.3,.5,.7])for(const f of [.05,.2,.4])for(const e of [.1,.25,.5])for(const d of [[.25,.25],[.15,.65],[.65,.15],[.4,.8],[.8,.4]])rows.push(solve(p,f,e,d));
 const q=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a);
 return {rows,summary:{n:rows.length,histories:rows.reduce((s,x)=>s+x.detectedHistories,0),gaps:Object.fromEntries(["timingGap","twoGap","threeGap"].map(k=>[k,{max:q(k)[k],at1:rows.filter(x=>x[k]>=1).length}])),largestTiming:q("timingGap"),training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q151-BOUNDED-DELAY-FILTER/summary.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
