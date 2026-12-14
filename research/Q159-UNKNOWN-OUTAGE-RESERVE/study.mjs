import {readFileSync,writeFileSync} from "node:fs";
const H=8,B=5,E=1e-9;
const ok=(x,m)=>{if(!x)throw Error(m)};
function choose(n,k){if(k<0||k>n)return 0;let x=1;for(let i=1;i<=k;i++)x=x*(n-i+1)/i;return x}
function solve(L,U,h,p,f,M){
 const prior=[[L,1-h],[U,h]],support=(n,r)=>prior.filter(([K,w])=>w>0&&K>=r&&K<=r+n);
 const pd=(n,r)=>{const a=support(n,r).map(([K,w])=>[K,w*choose(n,K-r)/choose(H,K)]),z=a.reduce((s,x)=>s+x[1],0);ok(z>0,"posterior");return a.reduce((s,[k,w])=>s+w*(k-r)/n,0)/z};
 if(U>B&&h>0)return {L,U,h,p,f,M,infeasible:true,minimumOverflow:h};
 const mem=new Map(), py=(y,dep)=>p+(dep?f*(y-p):0);
 function V(n,r,a,m,y,j,stat){
  if(!n)return 0;
  const k=[n,r,a,m,y,j,Number(stat)].join(",");if(mem.has(k))return mem.get(k);
  const prob=pd(n,r);let v=0;
  for(const d of [0,1])if(d?prob>0:prob<1)v+=(d?prob:1-prob)*select(n,r,a,m,y,d,j,stat).v;
  mem.set(k,v);return v;
 }
 function select(n,r,a,m,y,d,j,stat){
  const r1=r+d, cap=stat?U:Math.max(...support(n-1,r1).map(x=>x[0]));
  const ops=m>0&&(d||a+1+cap<=B)?[0,1]:[0];
  return ops.map(q=>{
   const aa=a+q*(1-d),p1=py(y,j>0),k=Math.max(0,j-1);
   const v=q*(y?3:.5)+(1-p1)*V(n-1,r1,aa,m-q,0,k,stat)+p1*V(n-1,r1,aa,m-q,1,k,stat);
   return {q,v};
  }).reduce((a,b)=>b.v>a.v+1e-12?b:a);
 }
 function replay(k,stat){
  let v=0,dt=0,mass=0,cap=0,checks=0;
  // Forward independent conditional tapes by true latent total.
  for(const [K,w0] of prior)if(w0>0){
   function fwd(n,r,a,m,y,w){
    if(!n){ok(r===K&&r+a<=B,"path cap");dt+=w*(r+a);cap=Math.max(cap,r+a);mass+=w;return}
    for(const d of [0,1]){
     const p1=d?(K-r)/n:1-(K-r)/n;if(!p1)continue;
     const {q}=select(n,r,a,m,y,d,k,stat),z=w*p1,pp=py(y,true);v+=z*q*(y?3:.5);checks++;
     fwd(n-1,r+d,a+q*(1-d),m-q,0,z*(1-pp));fwd(n-1,r+d,a+q*(1-d),m-q,1,z*pp);
    }
   }
   fwd(H,0,0,M,0,w0*(1-p));fwd(H,0,0,M,1,w0*p);
  }
  ok(Math.abs(mass-1)<E,"mass");return {v,dt,cap,checks};
 }
 const exact=replay(H,false),short=replay(2,false),staticQ=replay(H,true);
 ok(Math.abs(exact.v-((1-p)*V(H,0,0,M,0,H,false)+p*V(H,0,0,M,1,H,false)))<E&&exact.v+E>=Math.max(short.v,staticQ.v),"value");
 if(!f)ok(Math.abs(exact.v-short.v)<E,"iid");
 return {L,U,h,p,f,M,exact,short,staticQ,matched:Math.abs(exact.dt-short.dt)<=.2+E,staticMatched:Math.abs(exact.dt-staticQ.dt)<=.2+E,rollGap:exact.v-short.v,staticGap:exact.v-staticQ.v};
}
function run(old){
 ok(old.n===144,"continuity");const rows=[];
 for(const [L,U] of [[1,4],[2,4],[2,5],[2,6]])for(const h of [.2,.5,.8])for(const p of [.25,.6])for(const f of [0,.4,.8])for(const M of [3,5])rows.push(solve(L,U,h,p,f,M));
 const a=rows.filter(x=>!x.infeasible),s=a.filter(x=>x.matched),q=a.filter(x=>x.staticMatched);
 return {rows,summary:{n:rows.length,infeasible:rows.length-a.length,matched:s.length,staticMatched:q.length,rollMax:Math.max(...s.map(x=>x.rollGap)),rollAt1:s.filter(x=>x.rollGap>=1).length,staticMax:Math.max(...q.map(x=>x.staticGap)),staticAllMax:Math.max(...a.map(x=>x.staticGap)),forwardBranches:a.reduce((s,x)=>s+x.exact.checks+x.short.checks+x.staticQ.checks,0),formal:0,training:0}};
}
const old=JSON.parse(readFileSync(new URL("../Q158-EXOGENOUS-DOWNTIME-OVERLAP/summary.json",import.meta.url),"utf8"));
const a=run(old),b=run(old);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
