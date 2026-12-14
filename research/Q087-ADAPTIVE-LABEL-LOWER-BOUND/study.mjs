import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-8;
function minAdaptive(S,N){
 const a=[0,1].map(z=>S.flatMap(x=>x.laws[z])),radix=N+1,steps=Array.from({length:6},(_,i)=>radix**i);
 const memo=new Map();
 function rec(k,n,m0,m1){
   if(!n||m0===0||m1===0)return Math.min(m0,m1);
   if(memo.has(k))return memo.get(k);
   let ans=Math.min(m0,m1);
   for(const j of [0,3]){
    let v=0;
    for(let i=j;i<j+3;i++)v+=rec(k+steps[i],n-1,m0*a[0][i],m1*a[1][i]);
    ans=Math.min(ans,v);
   }
   memo.set(k,ans);return ans;
 }
 return rec(0,N,1,1);
}
function twoCheck(S){
 let best=Infinity;
 for(let j=0;j<2;j++)for(let m=0;m<8;m++){
  let sum=0;
  for(let x=0;x<3;x++)for(let y=0;y<3;y++){
    const k=(m>>x)&1;
    sum+=Math.min(S[j].laws[0][x]*S[k].laws[0][y],S[j].laws[1][x]*S[k].laws[1][y]);
  }best=Math.min(best,sum);
 }
 return best;
}
function run87(raw,q){
 ck(raw.length===1440&&q.length===7&&q.every(x=>x.training===0&&x.formal===0),"inputs");
 const rows=raw.map(x=>{
  const D=Math.max(...x.S.map(a=>a.tv)),out=[];
  for(const y of x.d){
    const adaptive=minAdaptive(x.S,y.n),coupling=(1-D)**y.n;
    ck(adaptive>=coupling-eps&&adaptive<=y.overlap+eps,"adaptive / fixed / coupling ordering");
    if(y.n===2)ck(Math.abs(adaptive-twoCheck(x.S))<eps,"all depth-two procedures");
    if(x.both)ck(Math.abs(adaptive-1)<eps,"identical response kernels");
    out.push({n:y.n,adaptive,fixed:y.overlap,coupling,bound:adaptive*x.noLabels,safer:coupling*x.noLabels});
  }
  return {i:x.i,rho:x.rho,kind:x.kind,noLabels:x.noLabels,out};
 });
 const agg=[0,.25,.5,.75,1].map(rho=>{
   const a=rows.filter(x=>x.rho===rho);
   return {rho,n:a.length,atLeast1By2:a.filter(x=>x.out[0].bound>=1-eps).length,atLeast1By8:a.filter(x=>x.out[1].bound>=1-eps).length,
    max8:Math.max(...a.map(x=>x.out[1].bound)),adaptFaster8:a.filter(x=>x.out[1].fixed-x.out[1].adaptive>eps).length};
 });
 return {n:rows.length,rows,agg,formal:0,training:0};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const q=["Q080-PRIOR-AMBIGUITY-MINIMAX","Q081-FINITE-PRIOR-CALIBRATION","Q082-PRIOR-CHANNEL-IDENTIFIABILITY","Q083-COSTED-STRATIFIED-ANCHORS","Q084-INCREMENTAL-ANCHOR-STOPPING","Q085-ANCHOR-QUALITY-DEGRADATION","Q086-UNKNOWN-RETURN-IDENTIFICATION"].map(x=>read("../"+x+"/summary.json"));const raw=[0,25,50,75,100].flatMap(r=>read("../Q086-UNKNOWN-RETURN-IDENTIFICATION/results-"+r+".json"));console.log(JSON.stringify(run87(raw,q),null,2));
