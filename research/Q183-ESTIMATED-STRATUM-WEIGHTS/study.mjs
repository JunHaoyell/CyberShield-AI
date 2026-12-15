import {readFileSync,writeFileSync} from "node:fs";
function run(A,B){
 const audit=[];let choices=0, enumerated=0,interior=0;
 const close=(a,b,label)=>{if(Math.abs(a-b)>1e-8)throw Error(label+` ${a} != ${b}`);};
 const bin=(n,k,p)=>{let b=1;for(let i=1;i<=k;i++)b*=((n-i+1)/i);return b*p**k*(1-p)**(n-k);};
 const fits=B.rows.filter(x=>x.budget===40&&x.p===.2&&x.hi===.4);
 for(const z of fits){
  const [a,b]=A.maps[z.profile], p0=z.p, {lo,hi,budget:T}=z;
  const v=a.map((p,i)=>z.wA**2*(p/10)*(1-p/10)+z.wB**2*(b[i]/10)*(1-b[i]/10));
  const mu=a.map((p,i)=>(z.wA*p-z.wB*b[i])/10), D=(mu[1]-mu[0])**2;
  for(const cost of [.25,.5,1]){
  function calc(m,n){
   const avail=T-Math.ceil(m*cost), n0=avail-n;
   const s0=v[0]/n0,s1=v[1]/n,weight=(s0+s1+D)/m;
   const fn=p=>(1-p)**2*s0+p*p*s1+p*(1-p)*weight;
   const curvature=s0+s1-weight, lin=-2*s0+weight;
   let points=[lo,hi];if(curvature<0){
    const vertex=-lin/(2*curvature);if(vertex>lo&&vertex<hi)points.push(vertex);
   }
   const max=points.reduce((l,p)=>fn(p)>fn(l)?p:l);
   return {m,n0,n1:n,nominal:fn(p0),worst:fn(max),peak:max,endpoint:Math.max(fn(lo),fn(hi)),fn};
  }
  let opt,nom,endpointChoice;
  for(let m=2;m<=120&&T-Math.ceil(m*cost)>=4;m++){
   const avail=T-Math.ceil(m*cost);
   for(let n=2;n<=avail-2;n++){
    const x=calc(m,n);choices++;
    if(!opt||x.worst<opt.worst)opt=x;
    if(!nom||x.nominal<nom.nominal)nom=x;
    if(!endpointChoice||x.endpoint<endpointChoice.endpoint)endpointChoice=x;
   }
  }
  if(opt.peak>lo&&opt.peak<hi)interior++;
  // Independently average over binomial prevalence samples, condition on each count.
  for(const x of [opt,nom,endpointChoice])for(const p of [lo,p0,hi,x.peak]){
   let mse=0,mass=0;for(let k=0;k<=x.m;k++){
    const Ph=k/x.m,b=bin(x.m,k,p);mass+=b;
    mse+=b*((1-Ph)**2*v[0]/x.n0+Ph**2*v[1]/x.n1+(Ph-p)**2*D);enumerated++;
   }
   close(mass,1,"binomial mass");close(mse,x.fn(p),"conditional vs total variance");
  }
  if(opt.worst>nom.worst+1e-8||opt.worst>endpointChoice.worst+1e-8)throw Error("minimax");
  const strip=({fn,...rest})=>rest;
  audit.push({profile:z.profile,wA:z.wA,wB:z.wB,cost,lo,hi,optimal:strip(opt),nominal:strip(nom),endpoint:strip(endpointChoice),endpointUnderstated:endpointChoice.worst-endpointChoice.endpoint});
  }
 }
 const exactExample={s0:.004,s1:.004,D:1,m:4,lo:.1,hi:.9};
 const V=p=>(1-p)**2*exactExample.s0+p*p*exactExample.s1+p*(1-p)*(exactExample.s0+exactExample.s1+exactExample.D)/exactExample.m;
 exactExample.center=V(.5);exactExample.endpoint=Math.max(V(.1),V(.9));
 close(exactExample.center,.065,"interior witness");close(exactExample.endpoint,.02596,"endpoint witness");
 const max=audit.reduce((a,b)=>b.endpointUnderstated>a.endpointUnderstated?b:a);
 return {summary:{exactExample,sourceFixtures:fits.length,designs:audit.length,choices,enumerated,interior,endpointErrors:audit.filter(x=>x.endpointUnderstated>1e-9).length,
  max, maxWorstVsNominal:Math.max(...audit.map(x=>1-x.optimal.worst/x.nominal.worst))},audit};
}
const read=(p)=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const out=JSON.stringify(run(read("../Q181-PAIRED-VARIANCE-SIGN/results.json"),read("../Q182-PREVALENCE-ROBUST-STRATIFICATION/results.json")))+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
