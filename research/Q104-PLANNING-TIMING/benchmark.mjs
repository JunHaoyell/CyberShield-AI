import {readFileSync,writeFileSync} from "node:fs";
const ck=(x,m)=>{if(!x)throw Error(m)},gcd=(a,b)=>b?gcd(b,a%b):a,J=[0,1,2],K=[0,1];
function job(r,mode) {
 const q=Math.round(10*r.q),p=Math.round(4*r.p),mod=r.modes,w=r.w,d=r.d;
 const pack=(a,b)=>{const g=gcd(a,b);return [a/g,b/g];},zero=[0,0,0,0,0,0],base=pack(4-p,p);
 const done=(s,m,j)=>s[m*3+j]>=mod[m][j];
 const move=(s,a)=>s.map((v,k)=>{const m=k>=3?1:0,j=k%3;return done(s,m,j)?v:j===a?v+1:Math.max(0,v-d);});
 const val=(s,b)=>K.reduce((z,m)=>z+b[m]*J.reduce((x,j)=>x+(done(s,m,j)?w[j]:0),0),0)/(b[0]+b[1]);
 function branch(a,s,b){
  const l=K.map(m=>done(s,m,a)?q:10-q),p=b.map((v,i)=>v*l[i]),n=b.map((v,i)=>v*(10-l[i]));
  return [p,n].map(([z,x])=>[z+x,z+x?pack(z,x):b]);
 }
 let n=0,hits=0;const cache=new Map, use=mode!=="plain", limit=mode==="rolling2"?2:4;
 function Q(s,b,t,k){
  let tag;if(use){tag=t+"|"+k+"|"+s.join("")+"|"+b.join();if(cache.has(tag)){hits++;return cache.get(tag);}}
  const v=J.map(a=>{
   n++;const ns=move(s,a);if(t===1)return val(ns,b);
   if(!k)return Math.max(...Q(ns,b,t-1,0));
   const u=branch(a,ns,b), denom=u[0][0]+u[1][0];
   return u.reduce((sum,[m,x])=>m?sum+m*Math.max(...Q(ns,x,t-1,k-1)):sum,0)/denom;
  });
  if(use)cache.set(tag,v);return v;
 }
 function rollout(s,b,t){
  if(!t)return val(s,b);
  const v=Q(s,b,t,Math.min(t-1,limit)),a=v.findIndex(x=>x>=Math.max(...v)-1e-12),ns=move(s,a);
  const u=branch(a,ns,b),denom=u[0][0]+u[1][0];return u.reduce((sum,[m,x])=>m?sum+m*rollout(ns,x,t-1):sum,0)/denom;
 }
 return {v:rollout(zero,base,5),n,hits};
}
const orders=[["plain","memo","rolling2"],["rolling2","memo","plain"],["memo","plain","rolling2"],["rolling2","plain","memo"],["plain","rolling2","memo"],["memo","rolling2","plain"]];
function benchmark(rows,now){
 const checks=Object.fromEntries(orders[0].map(k=>[k,[]]));
 function batch(mode,input){
  let count=0,hit=0;
  for(const [i,r] of input.entries()){
   const x=job(r,mode);ck(Math.abs(x.v-r.full)<1e-9,"rollout agrees with Q102");
   count+=x.n;hit+=x.hits;
   if(input.length===rows.length)checks[mode][i]=x.v;
  }
  return {count,hit};
 }
 for(const mode of orders[0])batch(mode,rows.slice(0,24));
 const runs=[];
 for(const [block,order] of orders.entries())for(const mode of order){
  const before=now(),record=batch(mode,rows),time=now()-before;runs.push({block,mode,time,...record});
 }
 const med=a=>{const s=a.slice().sort((a,b)=>a-b);return (s[2]+s[3])/2;};
 const stats=orders[0].map(mode=>{const r=runs.filter(x=>x.mode===mode),ms=r.map(x=>x.time);ck(r.every(x=>x.count===r[0].count),"repeat count");return {mode,ms,median:med(ms),min:Math.min(...ms),max:Math.max(...ms),count:r[0].count,hit:r[0].hit};});
 const ratios=orders.map((_,block)=>{const find=k=>runs.find(x=>x.block===block&&x.mode===k).time;return find("rolling2")/find("memo");});
 return {runs,summary:{n:rows.length,stats,ratios,medianRatio:med(ratios),training:0,formal:0}};
}

const rows=JSON.parse(readFileSync(new URL("../Q102-THIRD-RECOVERY-JOB/results.json",import.meta.url),"utf8"));const s=benchmark(rows,()=>Date.now());
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(s.runs,null,2)+"\n");process.stdout.write(JSON.stringify(s.summary,null,2)+"\n");
