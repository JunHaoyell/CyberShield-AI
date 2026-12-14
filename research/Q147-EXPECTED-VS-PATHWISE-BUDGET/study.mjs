import {readFileSync,writeFileSync} from "node:fs";
const B=5,eps=1e-9, must=(x,s)=>{if(!x)throw Error(s)}, add=a=>a.reduce((a,b)=>a+b,0);
function bin(n,p){let d=[1];for(let i=0;i<n;i++){let a=Array(i+2).fill(0);d.forEach((v,j)=>{a[j]+=v*(1-p);a[j+1]+=v*p});d=a}return d;}
function quota(n,p){let left=p,lambda=-1;const d=n.map(()=>0);
 for(let i=n.length-1;i>=0;i--)if(left>0){d[i]=Math.min(1,left/n[i]);if(d[i]>0)lambda=i;left-=d[i]*n[i];}
 must(Math.abs(left)<eps,"quantile");return {d,lambda};}
function solve(H,P,g){
 const q=quota(P,B/H), lam=g[q.lambda], high=add(P.filter((v,i)=>g[i]>lam)), mean=H*add(P.map((v,i)=>v*q.d[i]*g[i]));
 const dual=B*lam+H*add(P.map((v,i)=>v*Math.max(0,g[i]-lam)));
 must(Math.abs(mean-dual)<eps,"relax primal and dual");
 const iid=bin(H,B/H), unavoidable=add(bin(H,high).slice(B+1));
 const V=Array.from({length:H+1},()=>Array(B+1).fill(0)), W=V.map(r=>r.slice());
 for(let t=1;t<=H;t++)for(let b=1;b<=Math.min(t,B);b++){
  const qr=quota(P,b/t);
  V[t][b]=add(P.map((pr,i)=>pr*(b===t?g[i]+V[t-1][b-1]:Math.max(V[t-1][b],g[i]+V[t-1][b-1]))));
  W[t][b]=add(P.map((pr,i)=>pr*(qr.d[i]*(g[i]+W[t-1][b-1])+(b===t?0:(1-qr.d[i])*W[t-1][b]))));
 }
 let count=new Map([["0,0,0",1]]);
 for(let t=0;t<H;t++){const next=new Map();for(const [s,m] of count){const a=s.split(",").map(Number);P.forEach((p,i)=>{const c=a.slice();c[i]++;const k=c.join(",");next.set(k,(next.get(k)||0)+m*p)})}count=next}
 let oracle=0,loss=0,checkLower=0,mass=0;
 for(const [s,m] of count){const a=s.split(",").map(Number);let b=B,k=0,hi=0,eq=0,slack=0;
  for(let i=2;i>=0;i--){const take=Math.min(b,a[i]);b-=take;k+=g[i]*take;slack+=a[i]*Math.max(0,g[i]-lam);if(g[i]>lam)hi+=a[i];if(g[i]>=lam)eq+=a[i]}
  const lb=Math.max(0,hi-B)*Math.min(0x100,...g.filter(x=>x>lam).map(x=>x-lam))+Math.max(0,B-eq)*Math.min(0x100,...g.filter(x=>x<lam).map(x=>lam-x));
  const gap=B*lam+slack-k;must(gap>=lb-eps,"pointwise bound");mass+=m;oracle+=m*k;loss+=m*gap;checkLower+=m*lb;
 }
 const hard=V[H][B], adapt=W[H][B];must(Math.abs(mass-1)<eps&&Math.abs(dual-oracle-loss)<eps&&mean+eps>=oracle&&oracle+eps>=hard&&hard+eps>=adapt,"bounds");
 must(Math.abs(add(iid.map((v,i)=>i*v))-B)<eps&&add(iid.slice(B+1))+eps>=unavoidable,"downtime");
 if(g.every(x=>x===g[0]))must(Math.abs(mean-hard)<eps&&Math.abs(adapt-hard)<eps,"flat boundary");
 return {H,P,g,price:lam,meanRelax:mean,hardExact:hard,hardQuantile:adapt,offlineHardOracle:oracle,formal:0,relaxPathwiseFailure:add(iid.slice(B+1)),violationLowerAnyExpectedOptimal:unavoidable,relaxGapHard:mean-hard,oracleComponent:loss,oracleGapLower:checkLower,quantileGap:hard-adapt,relaxAverageDown:5,hardPathDown:5};
}
function run(old){
 must(old.n===120,"continuity");const rows=[];
 for(const H of [8,10,12])for(const P of [[.2,.3,.5],[.3,.4,.3],[.5,.3,.2],[.1,.7,.2],[.6,.2,.2],[.2,.2,.6]])for(const g of [[1,1,1],[0,1,2],[0,1,4],[1,2,4],[1,3,4],[.5,1,3]])rows.push(solve(H,P,g));
 const get=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a), gap=get("relaxGapHard"), hard=get("quantileGap");
 return {rows,summary:{n:rows.length,fixedSoftViolationRange:[Math.min(...rows.map(x=>x.relaxPathwiseFailure)),Math.max(...rows.map(x=>x.relaxPathwiseFailure))],positiveLowerBound:rows.filter(x=>x.violationLowerAnyExpectedOptimal>eps).length,maxAnyLower:get("violationLowerAnyExpectedOptimal").violationLowerAnyExpectedOptimal,largestRelaxGap:gap,largestHardQuantileGap:hard,hardAt1:rows.filter(x=>x.quantileGap>=1).length,formal:0,training:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q146-ROLLING-TIE-AUDIT/summary.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
