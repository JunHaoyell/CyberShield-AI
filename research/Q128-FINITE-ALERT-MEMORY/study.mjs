import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((p,x)=>p+x,0),H=6;
function solve(h,r,q,D,initial){
 const states=[0,1,2,3],loss=[0,1,1,1+D];
 const step=(b,a)=>{
  const z=[0,0,0,0];
  for(const i of states){
   if(!i){z[0]+=b[i]*(1-h);z[1]+=b[i]*h;}
   else{const recover=a?.85:r;z[0]+=b[i]*recover;z[Math.min(3,i+1)]+=b[i]*(1-recover);}
  }
  return z;
 };
 const post=b=>[1,0].map(y=>{
  const w=b.map((p,i)=>p*((i!==0)===Boolean(y)?q:1-q)),m=sum(w);
  return [m,m?w.map(x=>x/m):b];
 });
 const val=(b,t,k,B)=>{
  let best=Infinity,act=0;
  for(const a of B?[0,1]:[0]){
   const z=step(b,a);let g=sum(z.map((v,i)=>v*loss[i]));
   if(t>1)g+=k?sum(post(z).map(([p,u])=>p*val(u,t-1,k-1,B-a)[0])):val(z,t-1,0,B-a)[0];
   if(g<best-1e-12){best=g;act=a;}
  }
  return [best,act];
 };
 function actual(keep){
  const origin=[1-initial,initial,0,0];
  const belief=(obs,choices)=>{
   let b=origin;
   for(let i=0;i<obs.length;i++){
    if(i>=obs.length-keep)b=post(b)[obs[i]][1];
    if(i<choices.length)b=step(b,choices[i]);
   }
   return b;
  };
  function walk(truePrior,t,available,obs,choices){
   const n=[0,0];
   for(const [[p,b],j] of post(truePrior).map((v,i)=>[v,i]))if(p){
    const o=[...obs,j],b2=belief(o,choices),a=val(b2,t,Math.min(t-1,2),available)[1],z=step(b,a);
    A(a<=available,"hard budget");
    const g=sum(z.map((v,i)=>v*loss[i])),y=t>1?walk(z,t-1,available-a,o,[...choices,a]):[0,0];
    n[0]+=p*(y[0]+g);n[1]+=p*(y[1]+a);
   }
   return n;
  }
  return walk(origin,H,5,[],[]);
 }
 return [1,2,3,6].map(actual);
}
function run(old){
 A(old.length===72,"Q127 count");const rows=[];
 for(const x of old){
  const v=solve(x.h,x.r,x.q,x.D,x.initial),f=v[3];
  A(v.every(z=>z[1]<=5+1e-9)&&f.every((z,i)=>Math.abs(z-x.c[i])<1e-9),"full history Q127 replay");
  if(x.q===.5)A(v.every(z=>Math.abs(z[0]-f[0])<1e-9),"uninformative reports");
  rows.push({h:x.h,r:x.r,q:x.q,D:x.D,initial:x.initial,v,reference:x.e,gaps:v.slice(0,3).map(z=>z[0]-f[0]),matches:v.slice(0,3).map(z=>Math.abs(z[1]-f[1])<=.20+1e-9)});
 }
 const by=[1,2,3].map((k,i)=>{const a=rows.filter(x=>x.matches[i]);return {keep:k,matched:a.length,at1:a.filter(x=>x.gaps[i]>=1).length,max:Math.max(...a.map(x=>x.gaps[i])),min:Math.min(...a.map(x=>x.gaps[i]))};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const x=run(JSON.parse(readFileSync(new URL("../Q127-CONSECUTIVE-DEGRADATION-LOSS/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
