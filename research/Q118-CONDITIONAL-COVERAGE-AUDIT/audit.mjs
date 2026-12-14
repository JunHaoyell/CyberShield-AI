import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9;
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function margin(f,t){if(t<=f)return .5;const z=Math.min(1,1/(f+t),1/(2-f-t));return .5-(t-f)*z/2;}
function run([a,b,c,d]){
 A([a,b,c,d].map(x=>x.length).join()==="324,108,108,648","counts");
 const f=new Map(a.map(x=>[[x.f,x.t,x.tau].join(),x.rnd!==null]));
 const m=new Map(b.map(x=>[[x.n,x.f,x.t,x.tau].join(),x]));
 A(a.every(x=>(margin(x.f,x.t)<=x.tau+1e-10)===(x.rnd!==null)),"closed form vs feasibility");
 for(const x of c){const z=m.get([x.n,x.f,x.t,x.tau].join());A(z&&near(z.cp.cert,x.cp[0])&&near(z.cp.badPolicy,x.cp[1])&&f.get([x.f,x.t,x.tau].join())===x.actual,"historical crosswalk");}
 const bounds=[];
 for(const N of [32,64])for(const p of [.05,.2,.5])for(const tau of [.15,.25,.35,.45]){
  const dist=bin(N,p),ok=dist.map((_,i)=>{
   const u=i===N?1:1-.025**(1/(N-i)),l=i===0?0:.025**(1/i);
   return margin(u,l)<=tau+1e-10;
  });
  const z=ok.reduce((s,x,i)=>s+(x?dist[i]:0),0),lo=ok.indexOf(true),hi=ok.lastIndexOf(true);
  for(const x of d.filter(x=>x.budget===N&&x.p===p&&x.tau===tau))A(x.natural[0]<=z+1e-9,"observed rates cannot beat ideal counts");
  bounds.push({N,p,tau,minMinority:lo<0?null:lo,maxMinority:hi<0?null:hi,ceiling:z});
 }
 return {bounds,summary:{n:a.length+b.length+c.length+d.length,analyticChecks:a.length,anchors:c.length,upperBounds:bounds.length,q114Feasible:a.filter(x=>x.rnd).length,unsafeMaxQ117:Math.max(...d.flatMap(x=>[x.natural[1],x.even[1],x.half[1],x.best.error])),focused:bounds.filter(x=>x.N===64&&x.p===.05),training:0,formal:0}};
}

const raw=["../Q114-CONDITIONAL-SERVICE-RISK/results.json","../Q115-FINITE-CONDITIONAL-CERTIFICATE/results.json","../Q116-SPLIT-CONDITIONAL-TEST/results.json","../Q117-IMBALANCED-CALIBRATION-COST/results.json"];const a=run(raw.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.bounds,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
