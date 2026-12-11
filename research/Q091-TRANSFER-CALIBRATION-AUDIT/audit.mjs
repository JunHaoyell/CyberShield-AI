import {readFileSync,writeFileSync} from "node:fs";
const ok=(x,m)=>{if(!x)throw Error(m)};
const count=(a,f)=>a.filter(f).length,near=(a,b)=>Math.abs(a-b)<1e-10;
function bin(n,p){let x=[(1-p)**n];for(let k=0;k<n;k++)x.push(x[k]*(n-k)/(k+1)*p/(1-p));return x;}
const post=(n,k,d)=>Math.tanh((2*k-n)*Math.atanh(2*d));
function run([x,y,z]){
 ok(x.length===405&&y.length===540&&z.length===720,"archive cardinality");
 const support=count(x,r=>!r.logging&&near(r.e,.5)),share=t=>count(y,r=>r.rho===1&&r.local-r.pool>=t),harm=t=>count(y,r=>r.rho===.5&&r.pool-r.local>=t);
 const edge=z.map(r=>Math.min(r.local-r.bayes-r.offlineCharge,r.partial-r.bayes-r.offlineCharge,r.plug-r.bayes));
 const summary={support,sharing:share(1),unrelatedHarm:harm(1),sharingNear:share(1-1e-10),unrelatedHarmNear:harm(1-1e-10),both:count(z,r=>Math.min(r.local,r.partial)-r.bayes-r.offlineCharge>=1),all:count(edge,v=>v>=1),jointMax:Math.max(...edge)};
 ok(support===81&&summary.sharing===24&&summary.unrelatedHarm===37&&summary.both===33&&summary.all===0,"archived results audit");
 const rows=[];
 for(const nt of [0,2,6])for(const ns of [12,48])for(const d of [.25,.38])for(const c of [-1,-.5,.5,1]){
  const p=.5+d,a=bin(ns,p),b=bin(ns,1-p),u=bin(nt,p),v=bin(nt,1-p);
  let max=0,min=Infinity,total=0,nullTotal=0,maxError=0;
  for(let j=0;j<=ns;j++)for(let k=0;k<=nt;k++){
    const P0=(a[j]+b[j])*(u[k]+v[k])/4;
    const P=((1+c)*(a[j]*u[k]+b[j]*v[k])+(1-c)*(a[j]*v[k]+b[j]*u[k]))/4;
    const ratio=P/P0;max=Math.max(max,ratio);min=Math.min(min,ratio);total+=P;nullTotal+=P0;
    maxError=Math.max(maxError,Math.abs(ratio-(1+c*post(ns,j,d)*post(nt,k,d))));
  }
  const sharp=1+Math.abs(c)*post(ns,ns,d)*post(nt,nt,d);
  ok(near(total,1)&&near(nullTotal,1)&&near(max,sharp)&&min>0&&maxError<1e-10,"finite likelihood ratio");
  rows.push({nt,ns,d,c,minRatio:min,maxRatio:max,sharp,penaltyPerUnit:1/sharp});
 }
 return {summary:{...summary,fixtures:rows.length,minPenalty:Math.min(...rows.map(r=>r.penaltyPerUnit)),maxPenalty:Math.max(...rows.map(r=>r.penaltyPerUnit)),training:0,formal:0},rows};
}

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const result=run([JSON.parse(read("../Q088-SELECTIVE-LOGGING-SUPPORT/results.json")),JSON.parse(read("../Q089-CROSS-CONTEXT-TRANSFER/results.json")),read("../Q090-COSTED-PAIRED-CALIBRATION/results.jsonl").trim().split("\n").map(JSON.parse)]);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(result.summary,null,2)+"\n");
