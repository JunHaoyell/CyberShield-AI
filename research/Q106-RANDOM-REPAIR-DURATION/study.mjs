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
 function roll(i,m,v,d){
  if(!allowed(m,i))return 0;
  const cache=new Map;
  function future(j,mask){
   if(j===N)return 0;const key=j*(1<<K)+mask;if(cache.has(key))return cache.get(key);
   const ns=next(mask,j,d),a=future(j+1,mask),b=good(ns)?reward(j,p+(v-p)*s**(j-i))+future(j+1,ns):-Infinity;
   const y=Math.max(a,b);cache.set(key,y);return y;
  }
  const a=future(i+1,m),b=reward(i,v)+(1-h)*future(i+1,next(m,i,1))+h*future(i+1,next(m,i,2));
  return Number(b>a+1e-12);
 }
 const measures=policy=>{
  let leaves=0;
  function evalp(i,m,v){
   if(i===N){A(good(m),"pathwise feasibility");leaves++;return [0,w.filter((_,j)=>m&(1<<j)).length,1];}
   const action=policy(i,m,v);
   if(action)A(allowed(m,i),"shared robust precheck");
   const out=[action*reward(i,v),0,0],z=prob(v),ds=action?[[1,1-h],[2,h]]:[[0,1]];
   for(const [d,u] of ds)if(u)for(const [j,t] of [[0,1-z],[1,z]])if(t){
    const x=evalp(i+1,next(m,i,d),j);out.forEach((_,i)=>out[i]+=t*u*x[i]);
   }
   return out;
  }
  const a=evalp(0,0,0),b=evalp(0,0,1),x=a.map((v,i)=>(1-p)*v+p*b[i]);
  A(Math.abs(x[2]-1)<1e-9,"forward probability");return {gain:x[0],spent:x[1],leaves};
 };
 const a=measures((i,m,v)=>exact(i,m,v)[1]),b=measures((i,m,v)=>roll(i,m,v,1)),l=measures((i,m,v)=>roll(i,m,v,h>0?2:1));
 A(Math.abs(a.gain-((1-p)*exact(0,0,0)[0]+p*exact(0,0,1)[0]))<1e-9,"backward / forward agreement");
 A(a.gain+1e-9>=Math.max(b.gain,l.gain),"optimal order");
 return {a,b,l};
}
function run(old){
 A(old.length===216,"Q105 input");const rows=[];
 for(const [i,r] of old.entries()){
  if(r.local!==2||r.s===.8||r.spread===2)continue;
  for(const cap of [2,3])for(const h of [0,.25,.75]){
   if(!h&&cap!==2)continue;
   const {a,b,l}=solve(r,h,cap);
   if(!h)A(Math.abs(a.gain-r.ex.gain)<1e-9&&Math.abs(b.gain-r.rolling.gain)<1e-9,"Q105 deterministic recovery");
   const matches=[b,l].filter(x=>Math.abs(a.spent-x.spent)<=.20+1e-10);
   rows.push({i,cap,h,a,b,l,gap:a.gain-Math.max(b.gain,l.gain),matchedGap:matches.length?a.gain-Math.max(...matches.map(x=>x.gain)):null});
  }
 }
 const slices=[0,.25,.75].map(h=>{const r=rows.filter(x=>x.h===h),m=r.filter(x=>x.matchedGap!==null);return {h,n:r.length,matched:m.length,at1:r.filter(x=>x.gap>=1).length,matchedAt1:m.filter(x=>x.matchedGap>=1).length,maxGap:Math.max(...r.map(x=>x.gap)),maxMatched:m.length?Math.max(...m.map(x=>x.matchedGap)):null};});
 return {rows,summary:{n:rows.length,slices,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q105-ROLLING-DOWNTIME-CAP/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
