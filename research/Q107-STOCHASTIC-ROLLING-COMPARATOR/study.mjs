import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)};
function solve(r,h,cap){
 const {p,s,spread,order,times}=r,N=times.length,w=times.flatMap(t=>[t,t+1]),K=2*N;
 const prob=v=>p+s*(v-p),reward=(i,v)=>order[i]+spread*v;
 const legalCache=new Map;function good(mask){
  if(legalCache.has(mask))return legalCache.get(mask);
  const a=w.filter((_,j)=>mask&(1<<j));
  let l=0,ok=a.length<=5;for(let j=0;j<a.length;j++){while(a[j]-a[l]>=20)l++;if(j-l+1>cap)ok=false;}
  legalCache.set(mask,ok);return ok;
 }
 const next=(m,i,d)=>m|(((1<<d)-1)<<(2*i));
 const allowed=(m,i)=>good(next(m,i,h>0?2:1));
 const M=new Map;function exact(i,m,v){
  if(i===N)return [0,0];const key=(i*(1<<K)+m)*2+v;if(M.has(key))return M.get(key);
  const a=c(i,m,v),b=allowed(m,i)?reward(i,v)+(1-h)*c(i,next(m,i,1),v)+h*c(i,next(m,i,2),v):-Infinity;
  const out=b>a+1e-12?[b,1]:[a,0];M.set(key,out);return out;
 }
 function c(i,m,v){const z=prob(v);return (1-z)*exact(i+1,m,0)[0]+z*exact(i+1,m,1)[0];}
 const memo=new Map,evalMemo=new Map;let writes=0;
 function suffix(i,m,forecast){
  if(i===N)return 0;
  const k=i+"|"+m+"|"+forecast;if(memo.has(k))return memo.get(k);
  const x=suffix(i+1,m,p+s*(forecast-p));let y=-Infinity;
  if(allowed(m,i)){
   y=reward(i,forecast)+(1-h)*suffix(i+1,next(m,i,1),p+s*(forecast-p));
   if(h)y+=h*suffix(i+1,next(m,i,2),p+s*(forecast-p));
  }
  const z=Math.max(x,y);memo.set(k,z);return z;
 }
 function roll(i,m,v,k){
  if(i===N)return [0,0];
  const akey=i+"|"+m+"|"+v+"|"+k;if(evalMemo.has(akey))return evalMemo.get(akey);
  const z=prob(v),f=ms=>k===0?suffix(i+1,ms,z):(1-z)*roll(i+1,ms,0,k-1)[0]+z*roll(i+1,ms,1,k-1)[0];
  const a=f(m),b=allowed(m,i)?reward(i,v)+(1-h)*f(next(m,i,1))+(h?h*f(next(m,i,2)):0):-Infinity;
  const x=b>a+1e-12?[b,1]:[a,0];evalMemo.set(akey,x);writes++;return x;
 }
 function actual(policy){
  const F=new Map;
  function walk(i,m,v){
   if(i===N){A(good(m),"pathwise legality");return [0,w.filter((_,j)=>m&(1<<j)).length];}
   const k=(i*(1<<K)+m)*2+v;if(F.has(k))return F.get(k);
   const a=policy(i,m,v);if(a)A(allowed(m,i),"same precheck");
   let x=a*reward(i,v),y=0;const z=prob(v);
   for(const [d,u] of a?[[1,1-h],[2,h]]:[[0,1]])if(u)for(const [j,b] of [[0,1-z],[1,z]])if(b){const f=walk(i+1,next(m,i,d),j);x+=b*u*f[0];y+=b*u*f[1];}
   const out=[x,y];F.set(k,out);return out;
  }
  const a=walk(0,0,0),b=walk(0,0,1);return {gain:(1-p)*a[0]+p*b[0],spent:(1-p)*a[1]+p*b[1],realStates:F.size};
 }
 const oracle=actual((i,m,v)=>exact(i,m,v)[1]);oracle.planStates=M.size;
 const policies=[0,1,2].map(k=>{memo.clear();evalMemo.clear();writes=0;const a=actual((i,m,v)=>roll(i,m,v,k)[1]);return {...a,planStates:writes+memo.size,forecastStates:memo.size};});
 A(policies.every(x=>x.gain<=oracle.gain+1e-9),"oracle");
 return {oracle,policies};
}
function run(base,archive){
 const rows=[];
 for(const z of archive){
  const r=base[z.i],{oracle,policies}=solve(r,z.h,z.cap);
  A(Math.abs(oracle.gain-z.a.gain)<1e-9&&Math.abs(oracle.spent-z.a.spent)<1e-9,"Q106 benchmark");
  if(z.h===0)A(Math.abs(policies[0].gain-z.b.gain)<1e-9,"h=0 certainty equivalence");
  const gap=oracle.gain-Math.max(...policies.map(x=>x.gain),z.b.gain,z.l.gain);
  const match=[...policies,z.b,z.l].filter(x=>Math.abs(x.spent-oracle.spent)<=.20+1e-10);
  rows.push({i:z.i,cap:z.cap,h:z.h,oracle,policies,gap,matchedGap:match.length?oracle.gain-Math.max(...match.map(x=>x.gain)):null});
 }
 const slices=[0,.25,.75].map(h=>{const r=rows.filter(x=>x.h===h),m=r.filter(x=>x.matchedGap!==null);return {h,n:r.length,matched:m.length,gapAt1:r.filter(x=>x.gap>=1).length,matchedAt1:m.filter(x=>x.matchedGap>=1).length,maxGap:Math.max(...r.map(x=>x.gap)),maxMatched:Math.max(...m.map(x=>x.matchedGap))};});
 return {rows,summary:{n:rows.length,slices,biggest:rows.reduce((a,b)=>a.gap>b.gap?a:b),countPlan:rows.reduce((a,r)=>a.map((x,i)=>x+[r.oracle,...r.policies][i].planStates),[0,0,0,0]),training:0,formal:0}};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));const a=run(read("../Q105-ROLLING-DOWNTIME-CAP/results.json"),read("../Q106-RANDOM-REPAIR-DURATION/results.json"));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
