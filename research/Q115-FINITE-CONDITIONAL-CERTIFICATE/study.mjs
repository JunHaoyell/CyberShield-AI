import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p;});a=b;}return a;}
function upper(n,k,a=.025){
 if(k===n)return 1;
 let l=0,u=1;for(let i=0;i<52;i++){const p=(l+u)/2,c=bin(n,p).slice(0,k+1).reduce((s,x)=>s+x,0);if(c>a)l=p;else u=p;}return u;
}
function solve(f,t,tau){
 if(t<=f)return null;
 const z=(1-2*tau)/(t-f),lo=Math.max(0,1-tau-t*z),hi=Math.min(1-z,tau-f*z);
 return lo<=hi+eps?[lo,lo+z]:null;
}
function comply(f,t,tau,p){
 const [x,y]=p;return (1-f)*x+f*y<=tau+eps&&1-(1-t)*x-t*y<=tau+eps;
}
function run(old){
 const F=new Map(old.map(x=>[[x.f,x.t,x.tau].join(),x.rnd!==null]));A(F.size===36,"Q114 unique models");
 const rows=[];
 for(const n of [16,32,64]){
  const U=Array.from({length:n+1},(_,k)=>upper(n,k));
  A(Math.abs(U[0]-(1-.025**(1/n)))<1e-10&&U.every((u,i)=>!i||u>=U[i-1]),"CP inversion");
  for(const f of [.05,.2,.4])for(const t of [.55,.75,.95])for(const tau of [.15,.25,.35,.45]){
   const actual=solve(f,t,tau);A(!!actual===F.get([f,t,tau].join()),"Q114 exact feasibility");
   const a=bin(n,f),b=bin(n,t);
   const scores=Array.from({length:2},()=>({cert:0,badPolicy:0,falseFeasible:0}));
   let noCover=0;
   for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const p=a[i]*b[j],u=U[i],l=1-U[n-j];
    if(u+eps<f||l-eps>t)noCover+=p;
    [solve(i/n,j/n,tau),solve(u,l,tau)].forEach((s,k)=>{if(s){
     scores[k].cert+=p;
     if(!comply(f,t,tau,s))scores[k].badPolicy+=p;
     if(!actual)scores[k].falseFeasible+=p;
    }});
   }
   A(noCover<=.05+eps&&scores[1].badPolicy<=noCover+1e-9&&scores[1].falseFeasible<=scores[1].badPolicy+1e-9,"simultaneous upper bound");
   rows.push({n,f,t,tau,actual:!!actual,noCover,plug:scores[0],cp:scores[1],downtime:5});
  }
 }
 const avg=(r,fn)=>r.reduce((s,x)=>s+fn(x),0)/r.length,max=(r,fn)=>Math.max(...r.map(fn));
 const s=[16,32,64].map(n=>{
  const r=rows.filter(x=>x.n===n),yes=r.filter(x=>x.actual),no=r.filter(x=>!x.actual);
  return {n,nrows:r.length,actual:yes.length,cpPowerAvg:avg(yes,x=>x.cp.cert),nominalPowerAvg:avg(yes,x=>x.plug.cert),cpFalseFeasibleMax:max(no,x=>x.cp.falseFeasible),nominalFalseFeasibleMax:max(no,x=>x.plug.falseFeasible),cpBadMax:max(r,x=>x.cp.badPolicy),nominalBadMax:max(r,x=>x.plug.badPolicy),minCoverage:1-max(r,x=>x.noCover)};
 });
 return {rows,summary:{n:rows.length,by:s,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q114-CONDITIONAL-SERVICE-RISK/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
