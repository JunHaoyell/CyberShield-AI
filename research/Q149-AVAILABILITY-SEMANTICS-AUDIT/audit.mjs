import {readFileSync,writeFileSync} from "node:fs";
const F=10n,B=5,eps=1e-9,must=(b,m)=>{if(!b)throw Error(m)};
function bin(n,k,d){
 const choose=(n,k)=>{let a=1n; for(let i=1;i<=k;i++)a=a*BigInt(n-i+1)/BigInt(i);return a};
 let z=0n;for(let i=B+1;i<=n;i++)z+=choose(n,i)*BigInt(k)**BigInt(i)*BigInt(d-k)**BigInt(n-i);
 return Number(z)/Number(BigInt(d)**BigInt(n));
}
const key=x=>JSON.stringify([x.H,x.P,x.g]);
function verify(x,y){
 const {H,P,g,price}=x,N=P.map(x=>Math.round(x*10)),G=g.map(x=>BigInt(2*x)),P0=N.map(BigInt);
 const ex=new Map();
 function V(t,b){
  if(b<=0||t===0)return 0n;
  const k=t+":"+b;if(ex.has(k))return ex.get(k);
  const idle=V(t-1,b),spent=V(t-1,b-1);
  const z=P0.reduce((s,p,i)=>{const a=G[i]*F**BigInt(t-1)+spent;return s+p*(a>idle?a:idle)},0n);
  ex.set(k,z);return z;
 }
 const pgt=N.reduce((s,n,i)=>s+(g[i]>price?n:0),0),pge=N.reduce((s,n,i)=>s+(g[i]>=price?n:0),0);
 const hard=Number(V(H,B))/Number(2n*F**BigInt(H)), rational=Number(BigInt(y.exactNumerator))/Number(BigInt(y.exactDenominator));
 const sameGain=Math.abs(x.meanRelax-hard)<eps, noOverflow=y.atMostMeanMinV<eps;
 must(Math.abs(hard-x.hardExact)<eps&&Math.abs(bin(H,B,H)-x.relaxPathwiseFailure)<eps&&Math.abs(rational-y.exactMeanMinV)<eps,"independent replay");
 must(sameGain===noOverflow,"equivalence");
 const forcedAny=price>0&&pge*H===10*B, mandatoryOnly=price===0||price>0&&pgt*H===10*B;
 if(forcedAny||mandatoryOnly)must(Math.abs(bin(H,forcedAny?pge:pgt,10)-y.atMostMeanMinV)<eps,"boundary analytic");
 return {H,P,g,price,hardExact:hard,expectationOptimum:x.meanRelax,minimumOverflow:y.atMostMeanMinV,oldLower:y.oldLower,hardEqualsSoft:sameGain,forcedAllAtOrAbove:forcedAny,minimumByStrictlyAbove:mandatoryOnly};
}
function run(a,b){
 must(a.length===108&&b.length===108,"count");const m=new Map(b.map(v=>[key(v),v]));
 must(m.size===b.length&&new Set(a.map(key)).size===a.length,"fixture uniqueness");
 const rows=a.map(x=>{const y=m.get(key(x));must(y&&x.price===y.price,"join");return verify(x,y)});
 const analytical=rows.filter(x=>x.forcedAllAtOrAbove||x.minimumByStrictlyAbove);
 return {rows,summary:{archivedRows:a.length+b.length,distinctFixtures:rows.length,hardEqualsSoft:rows.filter(x=>x.hardEqualsSoft).length,hardStrictlyBelowSoft:rows.filter(x=>!x.hardEqualsSoft).length,closedFormBoundary:analytical.length,forcedAllAtOrAbove:rows.filter(x=>x.forcedAllAtOrAbove).length,extraBeyondOldWitness:rows.filter(x=>x.minimumOverflow>eps&&x.oldLower<eps).length,training:0,formal:0}};
}
const read=d=>JSON.parse(readFileSync(new URL("../"+d+"/results.json",import.meta.url),"utf8"));
const a=read("Q147-EXPECTED-VS-PATHWISE-BUDGET"), b=read("Q148-MINIMUM-OVERFLOW-FRONTIER"), x=run(a,b), y=run(a,b);
if(JSON.stringify(x)!==JSON.stringify(y))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
