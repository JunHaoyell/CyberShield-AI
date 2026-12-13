import {readFileSync,writeFileSync} from "node:fs";
const T=8,B=5,Q=10n,D=2e8;
const must=(v,m)=>{if(!v)throw Error(m)}, scale=t=>Q**BigInt(T-t-1);
function solve(c){
 const {p,len,bonus,low,high}=c,P=[10-Math.round(10*p),Math.round(10*p)].map(BigInt), C=[low,high].map(x=>BigInt(x*2));
 function acts(t,b,s,y,k){return [...(T-t>b?[[0,b,0,0n]]:[]),...(b?[[1,b-1,0,C[y]],...(k&&!s&&T-t>=len&&b>=len?[[2,b-1,1,0n]]:[]),...(k&&s&&!y?[[3,b-1,(s+1)%len,s+1===len?BigInt(2*bonus):0n]]:[])]:[])];}
 const memo=new Map(), rollmemo=new Map();
 function app(t,[,b,s,r],f){return scale(t)*r+(t===T-1?0n:P.reduce((v,q,y)=>v+q*f(t+1,b,s,y),0n))}
 function opt(t,b,s,y,k,pr=false){
  const key=[t,b,s,y,k,Number(pr)].join(",");if(memo.has(key))return memo.get(key);
  const scores=acts(t,b,s,y,k).map(a=>[a,app(t,a,(t,b,s,y)=>opt(t,b,s,y,Math.max(k-1,0),pr).best[1])]);
  const z={scores,best:scores.reduce((a,b)=>b[1]>a[1]||(pr&&b[1]===a[1]&&b[0][0]>a[0][0])?b:a)};memo.set(key,z);return z;
 }
 const pick=(t,b,s,y,k,pr)=>opt(t,b,s,y,k,pr).best[0], base=(t,b,s,y)=>pick(t,b,s,y,len);
 function continuation(t,b,s,y){const k=[t,b,s,y].join(",");if(!rollmemo.has(k))rollmemo.set(k,app(t,base(t,b,s,y),continuation));return rollmemo.get(k)}
 const methods={exact:(t,b,s,y)=>pick(t,b,s,y,T-t),original:(t,b,s,y)=>pick(t,b,s,y,len+1),short:base,priority:(t,b,s,y)=>pick(t,b,s,y,len+1,true),rollout:(t,b,s,y)=>acts(t,b,s,y,true).map(a=>[a,app(t,a,continuation)]).reduce((a,b)=>b[1]>a[1]?b:a)[0]};
 function evalPolicy(fn){
  let total=0n,mass=0n,trace;
  for(let n=0;n<256;n++){
   let b=B,s=0,R=0n,p=1n, local=[];
   for(let t=0;t<T;t++){
    const y=(n>>t)&1, [id,bb,ss,r]=fn(t,b,s,y);
    if(!n){const z=opt(t,b,s,y,len+1);local.push({t,y,b,s,a:id,credit:Number(r)/2,tiedStart:id===0&&z.scores.some(([ac,v])=>ac[0]===2&&v===z.best[1])})}
    must(bb>=0&&bb<=T-t-1&&(id===0?b:b-1)===bb,"budget");b=bb;s=ss;R+=r;p*=P[y];
   }
   must(!b,"terminal");mass+=p;total+=p*R;if(!n)trace=local;
  }
  must(mass===Q**8n,"probability");return {total,trace};
 }
 const m=Object.fromEntries(Object.entries(methods).map(([k,v])=>[k,evalPolicy(v)])), gap=k=>Number(m.exact.total-m[k].total)/D;
 for(const k of Object.keys(m))must(gap(k)>=0,"dominance");
 must(gap("rollout")<=gap("short"),"policy improvement");
 must(Math.abs(gap("original")-c.gapPlus)<1e-9&&Math.abs(gap("short")-c.gapLen)<1e-9&&Math.abs(T*high+2*bonus-Number(m.exact.total)/D-c.risk.exact)<1e-9,"archive mismatch "+JSON.stringify(c));
 return {p,len,bonus,low,high,gapOriginal:gap("original"),gapShort:gap("short"),gapPriority:gap("priority"),gapRollout:gap("rollout"),postponedTies:p===0?m.original.trace.filter(x=>x.tiedStart).length:null,trace:p===0&&gap("original")>=1?Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.trace])):undefined,downtime:5};
}
function run(r){must(r.length===120,"count");const rows=r.map(solve),w=rows.filter(x=>x.gapOriginal>=1);
 return {rows,summary:{n:rows.length,traces:rows.length*5*256,originalAt1:w.length,originalAt1WithTiedDelay:w.filter(x=>x.postponedTies>0).length,deterministicPriorityMax:Math.max(...rows.filter(x=>x.p===0).map(x=>x.gapPriority)),gaps:Object.fromEntries(["gapOriginal","gapShort","gapPriority","gapRollout"].map(k=>[k,{max:Math.max(...rows.map(x=>x[k])),ge1:rows.filter(x=>x[k]>=1).length}])),training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q145-COMPLEMENTARY-RECOVERY/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
