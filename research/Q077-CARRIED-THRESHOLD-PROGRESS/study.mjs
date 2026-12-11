import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eq=(a,b)=>Math.abs(a-b)<1e-8;
function study(T,p,acc,L,scale,fade,profile){
 const H=profile.length, B=5, slots=2;
 let considered=0;
 const bayes=(k,t)=>{const r=acc/(1-acc),odds=p/(1-p)*r**(2*k-t);return odds/(1+odds);};
 const yprob=(k,t)=>bayes(k,t)*acc+(1-bayes(k,t))*(1-acc);
 const reward=(i,prior,t)=>profile[t]*(1+scale*(i===1?prior:1-prior));
 function steps(t,x,b,mode){
  const out=[];
  for(let i=0;i<=slots;i++)for(let j=0;j<=slots-i;j++)for(let g=0;g<=slots-i-j;g++){
   const spent=i+j+g;if(spent>b||b-spent>slots*(H-t-1))continue;
   const a=[i,j],r=[0,0];let legal=true;
   const u=x.map((s,k)=>{
    if(s===T[k]){if(a[k])legal=false;return s;}
    if(s+a[k]>T[k])legal=false;
    if(s+a[k]===T[k]){r[k]=1;return T[k];}
    return mode==="noCarry"?0:a[k]?s+a[k]:Math.max(0,s-fade);
   });
   if(legal)out.push({a,g,spent,u,r});
  }
  ck(out.length>0,"fallback feasibility");return out;
 }
 const imm=(v,p,t)=>v.g*.05+v.r[0]*reward(0,p,t)+v.r[1]*reward(1,p,t);
 const cache=new Map();
 function plan(t,x,b,k,n,look,mode){
  if(t===H){ck(b===0,"full downtime");return [0,null];}
  const key=[t,...x,b,k,n,look,mode].join(":");if(cache.has(key))return cache.get(key);
  const p=bayes(k,n);
  let value=-Infinity,chosen;
  for(const a of steps(t,x,b,mode)){
   const next=[t+1,a.u,b-a.spent];
   let cont;
   if(look===0)cont=plan(...next,k,n,0,mode)[0];
   else{
    const py=yprob(k,n),l=look-1;
    cont=(1-py)*plan(...next,k,n+1,l,mode)[0]+py*plan(...next,k+1,n+1,l,mode)[0];
   }
   const v=imm(a,p,t)+cont;considered++;
   if(v>value+1e-12){value=v;chosen=a;}
  }
  const r=[value,chosen];cache.set(key,r);return r;
 }
 function evalPlan(depth,mode){
  const planFor=(t,x,b,k)=>plan(t,x,b,k,t,Math.min(H-t-1,depth),mode)[1];
  const paths=[];
  for(const z of [0,1])for(let m=0;m<2**(H-1);m++){
   let w=z?p:1-p,g=0,b=B,x=[0,0],k=0;
   for(let t=0;t<H;t++){
    const a=planFor(t,x,b,k);g+=imm(a,z,t);b-=a.spent;x=a.u;ck(b>=0,"budget trajectory");
    if(t<H-1){const y=(m>>t)&1;k+=y;w*=y===z?acc:1-acc;}
   }
   ck(b===0,"path equality");paths.push({z,m,w,g});
  }
  ck(eq(paths.reduce((a,b)=>a+b.w,0),1),"mass");
  return {v:paths.reduce((a,b)=>a+b.g*b.w,0),paths};
 }
 const exact=evalPlan(H,"carry"),r0=evalPlan(0,"carry"),r1=evalPlan(1,"carry"),r2=evalPlan(2,"carry"),none=evalPlan(H,"noCarry");
 ck(eq(exact.v,plan(0,[0,0],B,0,0,H-1,"carry")[0]),"hidden replay");
 const best=Math.max(r0.v,r1.v,r2.v);ck(exact.v+1e-8>=best,"strong bound");
 if(acc===.5)ck(eq(exact.v,r0.v),"uninformative signals");
 return {T,p,acc,L,scale,fade,profile,exact:exact.v,r0:r0.v,r1:r1.v,r2:r2.v,none:none.v,gap:exact.v-best,ablation:exact.v-none.v,
   paths:exact.paths.length*5,considered};
}
function run77(q){
 ck(q.n===648&&q.conditional===23328&&q.boundary.failures===70,"Q076 recovery");
 const rows=[];
 for(const T of [[2,2],[2,3],[3,3]])for(const p of [.25,.5])for(const a of [.5,.7,.9])for(const s of [2,5])
 for(const fade of [0,1])for(const profile of [[1,.85,.70,.55],[1,1,1,1]])rows.push(study(T,p,a,5,s,fade,profile));
 const best=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {n:rows.length,rows,maxGap:best("gap"),maxAblation:best("ablation"),screens:rows.filter(x=>x.gap>=1-1e-8).length,
 paths:rows.reduce((a,b)=>a+b.paths,0),evaluations:rows.reduce((a,b)=>a+b.considered,0),formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q076-MARGINAL-ALLOCATION-BOUNDARY/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run77(q),null,2));
