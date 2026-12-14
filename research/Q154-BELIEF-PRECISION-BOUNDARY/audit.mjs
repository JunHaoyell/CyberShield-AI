import {readFileSync,writeFileSync} from "node:fs";
const H=5,K=[2,4,8,16,32,64],eps=1e-9,ok=(x,m)=>{if(!x)throw Error(m)}, act=b=>Number(b>.5+1e-12);
const mid=(b,k)=>(Math.min(k-1,Math.floor(k*b))+.5)/k;
function solve(r){
 const {p,f,e,d}=r,I=K.map(k=>({k,risk:0,absError:0,decisionDisagreementMass:0,maxError:0,readoutRisk:0}));
 const prior=b=>f+(1-2*f)*b, label=y=>[y?e:1-e,y?1-e:e];
 function upd(b,v){const m=(1-b)*v[0]+b*v[1];return [b*v[1]/m,m]}
 let n=0,risk=0;const sums=Array(H).fill(0);
 function visit(t,pending,weight,b,ap){
  if(t===H)return;
  for(const y of pending?[0,1]:[-1]){
   const old=y===-1?[b,1]:upd(b,label(y));
   const a0=t===0?b:prior(old[0]),approx=ap.map(x=>t===0?x:prior(y===-1?x:upd(x,label(y))[0]));
   for(const c of [0,1,2]){
    const pend=c===2,v=pend?d:d.map((q,i)=>(1-q)*label(c)[i]), [post,m]=upd(a0,v), mass=weight*old[1]*m;
    const action=act(post), loss=a=>4*(a===0?post:1-post);risk+=mass*loss(action);n++;sums[t]+=mass;
    const next=K.map((k,i)=>{
     const a=mid(upd(approx[i],v)[0],k), er=Math.abs(post-a), s=I[i], gap=loss(act(a))-loss(action);
     ok(Number.isFinite(er)&&gap<=8*er+eps&&gap>=-eps,"decision bound");
     s.risk+=mass*loss(act(a));s.readoutRisk+=mass*loss(act(mid(post,k)));
     s.absError+=mass*er;s.decisionDisagreementMass+=mass*Number(act(a)!==action);s.maxError=Math.max(s.maxError,er);
     return a;
    });
    visit(t+1,pend,mass,post,next);
   }
  }
 }
 visit(0,false,1,p,K.map(()=>p));
 for(const s of I){s.gap=s.risk-risk;s.readoutGap=s.readoutRisk-risk;ok(Math.abs(s.readoutGap)<eps,"output invariant")}
 ok(sums.every(x=>Math.abs(x-1)<eps)&&Math.abs(risk-r.risk)<eps&&n===r.histories,"archive/mass");
 return {p,f,e,d,n,risk,levels:I,downtimeTicks:5,clockTicks:100};
}
function run(o){
 ok(o.length===135,"archive");const rows=o.map(solve);
 const report=K.map((k,i)=>{const xs=rows.map(r=>r.levels[i]);return {k,max:Math.max(...xs.map(x=>x.gap)),ge1:xs.filter(x=>x.gap>=1).length,mean:xs.reduce((s,x)=>s+x.gap,0)/xs.length,maxReadout:Math.max(...xs.map(x=>Math.abs(x.readoutGap)))}});
 return {rows,summary:{n:rows.length,histories:rows.reduce((s,r)=>s+r.n,0),report,training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q153-STREAMING-TIMING-LIKELIHOOD/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
