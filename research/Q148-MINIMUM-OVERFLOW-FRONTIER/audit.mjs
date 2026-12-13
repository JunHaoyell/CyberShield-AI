import {readFileSync,writeFileSync} from "node:fs";
const Q=10n,B=5, must=(ok,m)=>{if(!ok)throw Error(m)};
const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
function hull(xs){
 const unique=new Map();
 for(const [x,y] of xs){if(!unique.has(x)||unique.get(x)>y)unique.set(x,y)}
 const a=[...unique].sort(([x],[y])=>x<y?-1:x>y?1:0), h=[];
 for(const z of a){while(h.length>=2&&cross(h.at(-2),h.at(-1),z)<=0n)h.pop();h.push(z)}
 return h;
}
function solve(row){
 const {H,P,g,price}=row, p=P.map(x=>BigInt(Math.round(10*x))), scale=Q**BigInt(H), target=BigInt(B)*scale;
 const kind=g.map(x=>x>price?[1]:x<price?[0]:[0,1]);
 const memo=new Map();
 let widths=0;
 function frontier(t,n){
  if(!t)return [[BigInt(n),n>B?1n:0n]];
  const key=t+":"+n;if(memo.has(key))return memo.get(key);
  let N=[[0n,0n]];
  for(let k=0;k<3;k++){
   const branches=hull(kind[k].flatMap(a=>frontier(t-1,n+a)));
   N=hull(N.flatMap(([x,y])=>branches.map(([u,v])=>[x+p[k]*u,y+p[k]*v])));
  }
  widths=Math.max(widths,N.length);memo.set(key,N);return N;
 }
 const f=frontier(H,0);must(f[0][0]<=target&&f.at(-1)[0]>=target,"target bracket");
 const right=f.findIndex(([x])=>x>=target);
 const [r,s]=f[right], [l,u]=r===target?f[right]:f[right-1];
 const mixDen=r===l?1n:r-l;
 const num=r===l?s:u*(r-target)+s*(target-l),den=scale*mixDen;
 // Verify supporting line with independent scalar backward recursion.
 const next=f[right+1]??f[right], prev=f[right-1]??f[right];
 const dx=r!==l?r-l:next[0]>r?next[0]-r:r>prev[0]?r-prev[0]:1n;
 const dy=r!==l?s-u:next[0]>r?next[1]-s:r>prev[0]?s-prev[1]:0n;
 const M=new Map();
 function scalar(t,n){
  if(!t)return dx*(n>B?1n:0n)-dy*BigInt(n);
  const key=t+":"+n;if(M.has(key))return M.get(key);
  const z=p.reduce((v,q,k)=>v+q*kind[k].map(a=>scalar(t-1,n+a)).reduce((a,b)=>a<b?a:b),0n);
  M.set(key,z);return z;
 }
 must(scalar(H,0)===dx*s-dy*r,"scalar supporting line");
 const minV=Number(num)/Number(den), lower=Number(f[0][1])/Number(scale), budgetCap=price===0?lower:minV;
 must(Math.abs(lower-row.violationLowerAnyExpectedOptimal)<1e-9&&minV+1e-9>=lower&&minV<=row.relaxPathwiseFailure+1e-9,"archived bounds");
 return {H,P,g,price,rootVertices:f.length,maxStateVertices:widths,exactMeanMinV:minV,atMostMeanMinV:budgetCap,oldLower:lower,iidOverflow:row.relaxPathwiseFailure,exactNumerator:String(num),exactDenominator:String(den),mixRight:r===l?"0":String(target-l)+"/"+String(mixDen)};
}
function run(old){
 must(old.length===108,"input rows");
 const rows=old.map(solve), max=k=>Math.max(...rows.map(x=>x[k])), count=k=>rows.filter(x=>x[k]>1e-9).length;
 return {rows,summary:{n:rows.length,unavoidableExactMean:count("exactMeanMinV"),unavoidableAtMostMean:count("atMostMeanMinV"),oldWitnessCount:count("oldLower"),newBeyondOld:rows.filter(x=>x.atMostMeanMinV>x.oldLower+1e-9).length,exactMeanMax:max("exactMeanMinV"),atMostMeanMax:max("atMostMeanMinV"),maxHull:max("maxStateVertices"),positivePrice:rows.filter(x=>x.price>0).length,zeroPriceDifferences:rows.filter(x=>x.exactMeanMinV>x.atMostMeanMinV+1e-9).length,training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q147-EXPECTED-VS-PATHWISE-BUDGET/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
