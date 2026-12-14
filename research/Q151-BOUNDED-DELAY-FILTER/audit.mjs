import {readFileSync,writeFileSync} from "node:fs";
const ok=(b,s)=>{if(!b)throw Error(s)}, eps=1e-12;
function fixture(lag,obs,init,f,e){
 const L=Math.max(...lag), H=lag.length, packets=Array.from({length:H},()=>[]);
 lag.forEach((d,j)=>{ok(Number.isInteger(d)&&d>=0,"delay"); if(j+d<H)packets[j+d].push(j)});
 const step=(b,j,m)=>{if(m.has(j)){const y=m.get(j),u=b*(y?1-e:e),v=(1-b)*(y?e:1-e);return u/(u+v)}return b};
 const move=b=>f+(1-2*f)*b;
 const full=new Map(),suffix=new Map();
 let start=0,base=init,max=0,steps=0,err=0,diff=0;
 const beliefs=[];
 for(let t=0;t<H;t++){
  const stop=Math.max(0,t-L);
  while(start<stop){ok(suffix.has(start),"mature report missing");base=move(step(base,start,suffix));suffix.delete(start);start++;steps++}
  for(const j of packets[t]){ok(j>=start&&j<=t,"out-of-window arrival");suffix.set(j,obs[j]);full.set(j,obs[j]);}
  max=Math.max(max,suffix.size);
  let a=base,b=init;
  for(let j=start;j<=t;j++){a=step(a,j,suffix);if(j<t)a=move(a);steps++}
  for(let j=0;j<=t;j++){b=step(b,j,full);if(j<t)b=move(b)}
  err=Math.max(err,Math.abs(a-b));diff+=Number((a>.5+eps)!==(b>.5+eps));beliefs.push(a);
 }
 ok(max<=L+1&&err<eps&&!diff,"bounded replay");
 return {L,max,steps,fullSteps:H*(H+1)/2,err,diff,beliefs};
}
function lcg(seed){
 let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32};
}
function run(old){
 ok(old.length===108,"archive count");const short=[],long=[];
 for(const r of old){
  let steps=0,fullSteps=0,err=0,peak=0;
  for(let m=0;m<32;m++){
   const x=fixture(r.lag,Array.from({length:5},(_,i)=>(m>>i)&1),r.init,r.flip,r.err);
   steps+=x.steps;fullSteps+=x.fullSteps;err=Math.max(err,x.err);peak=Math.max(peak,x.max);
  }
  short.push({init:r.init,flip:r.flip,e:r.err,lag:r.lag,steps,fullSteps,err,peak,posteriorChecks:160});
 }
 for(const L of [0,1,3,8])for(let seed=1;seed<=32;seed++){
  const rand=lcg(seed*421+L), H=100,init=.3,f=.2,e=.1, lag=[],obs=[];
  let s=Number(rand()<init);
  for(let i=0;i<H;i++){if(i&&rand()<f)s=1-s;obs.push(rand()<e?1-s:s);lag.push(Math.floor((L+1)*rand()))}
  lag[0]=L;
  const {beliefs,...x}=fixture(lag,obs,init,f,e);long.push({seed,lag,obs,...x,ticks:H});
 }
 const by={};
 for(const L of [0,1,3,8]){
  const a=long.filter(x=>x.L===L), sum=k=>a.reduce((s,x)=>s+x[k],0);
  by[L]={peakReportSlots:Math.max(...a.map(x=>x.max)),stageEvaluations:sum("steps"),fullStageEvaluations:sum("fullSteps"),ratio:sum("steps")/sum("fullSteps"),maxError:Math.max(...a.map(x=>x.err))};
 }
 return {short,long,summary:{archiveFixtures:short.length,archivePosteriorChecks:short.length*160,longTapes:long.length,longPosteriorChecks:long.length*100,by,maxAbsError:Math.max(...short.map(x=>x.err),...long.map(x=>x.err)),training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q150-TIMESTAMPED-OBSERVATION/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({short:a.short,long:a.long},null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
