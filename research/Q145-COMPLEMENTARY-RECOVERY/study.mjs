import {readFileSync,writeFileSync} from "node:fs";
const H=8,B=5, eps=1e-9;
const check=(v,m)=>{if(!v)throw Error(m)};
function solve(c){
 const {p,low,high,bonus,len}=c, prob=[1-p,p], benefit=[low,high];
 let nstates=0;
 function actions(t,b,s,y,packageOk=true){
  const a=[];
  if(H-t>b)a.push([0,b,0,0]);
  if(b){
   a.push([1,b-1,0,benefit[y]]);
   if(packageOk&&s===0&&t+len<=H&&b>=len)a.push([2,b-1,1,0]);
   if(packageOk&&s>0&&y===0)a.push([3,b-1,s+1===len?0:s+1,s+1===len?bonus:0]);
  }
  return a;
 }
 const memo=new Map();
 function val(t,b,s,y,k){
  if(t===H){check(!b,"fixed outage count");return [0,null]}
  const key=[t,b,s,y,k].join(","), got=memo.get(key);if(got)return got;
  nstates++;
  const pack=k>0;
  let v=-Infinity,z=null;
  for(const a of actions(t,b,s,y,pack)){
   const [,bb,ss,r]=a, v0=r+(t===H-1?0:prob.reduce((q,py,yy)=>q+py*val(t+1,bb,ss,yy,Math.max(0,k-1))[0],0));
   if(v0>v+1e-12){v=v0;z=a}
  }
  check(z,"empty action set");const ans=[v,z];memo.set(key,ans);return ans;
 }
 const exact=prob.reduce((q,py,y)=>q+py*val(0,B,0,y,H)[0],0);
 function tape(mask, policy){
  let b=B,s=0,v=0,pw=1,starts=0,done=0;
  for(let t=0;t<H;t++){
   const y=(mask>>t)&1;pw*=prob[y];
   const [a,bb,ss,r]=val(t,b,s,y,policy==="exact"?H-t:policy==="none"?0:policy)[1];
   starts+=Number(a===2);done+=Number(a===3&&ss===0);
   if(a===3)check(s>0&&y===0,"completion legal");
   if(a===0)check(bb===b,"wait exempt");
   else check(bb===b-1,"unit outage");
   b=bb;s=ss;v+=r;
  }
  check(b===0&&done<=starts,"path validity");return {pw,v,starts,done};
 }
 function replay(policy){
  const data={mass:0,credit:0,starts:0,done:0};
  for(let m=0;m<2**H;m++){const {pw,v,starts,done}=tape(m,policy);data.mass+=pw;data.credit+=pw*v;data.starts+=pw*starts;data.done+=pw*done;}
  check(Math.abs(data.mass-1)<eps,"trace normalization");
  return data;
 }
 const base=Object.fromEntries(["none",len,len+1,"exact"].map(k=>[k,replay(k)]));
 check(Math.abs(exact-base.exact.credit)<eps,"exact replay");
 const exactGap=k=>exact-base[k].credit;
 check(Object.keys(base).every(k=>exactGap(k)>=-eps),"dominance");
 if(!bonus||p===1)check(Math.abs(exactGap("none"))<eps,"no complement boundary");
 if(p===0)check(Math.abs(exact-Math.max(...Array.from({length:1+Math.floor(B/len)},(_,n)=>n*bonus+(B-n*len)*low)))<eps,"all-ready closed form");
 return {...c,risk:Object.fromEntries(Object.entries(base).map(([k,x])=>[k,H*high+2*bonus-x.credit])),gapNoBundle:exactGap("none"),gapLen:exactGap(len),gapPlus:exactGap(len+1),gapBest:Math.min(exactGap(len),exactGap(len+1)),completed:base.exact.done,downtimeTicks:B,clockTicks:100,memoStates:nstates};
}
function run(old){
 check(old.uniqueFixtures===224&&old.strict===0,"continuity");
 const rows=[];
 for(const p of [0,.2,.5,.8,1])for(const bonus of [0,2,4,6])for(const len of [2,3])for(const [low,high] of [[.5,1.5],[.5,2],[1,2]])rows.push(solve({p,bonus,len,low,high}));
 const pick=k=>rows.reduce((a,b)=>a[k]>b[k]?a:b);
 return {rows,summary:{n:rows.length,traceEvaluations:rows.length*4*2**H,results:Object.fromEntries(["gapNoBundle","gapLen","gapPlus","gapBest"].map(k=>[k,{max:pick(k)[k],at1:rows.filter(x=>x[k]>=1).length}])),largestStrongGap:pick("gapBest"),downtimeViolations:0,training:0,formal:0}};
}
const old=JSON.parse(readFileSync(new URL("../Q144-INTEGER-FEEDBACK-CERTIFICATE/summary.json",import.meta.url),"utf8"));
const a=run(old),b=run(old);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("unstable");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
