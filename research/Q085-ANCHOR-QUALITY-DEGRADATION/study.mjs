import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-7;
function bin(n,p){
 const a=[(1-p)**n];for(let k=1;k<=n;k++)a.push(a[k-1]*(n-k+1)/k*p/(1-p));return a;
}

const channels={
 clean:[[1,0,0],[0,1,0]],
 erase25:[[.75,0,.25],[0,.75,.25]],
 erase50:[[.50,0,.50],[0,.50,.50]],
 asymmetric:[[.90,.10,0],[.30,.70,0]],
 selective:[[.85,.05,.10],[.10,.35,.55]]
};
function profiles(x,n,design,type){
 const q=x.q, Y=x.models.map(z=>[z.p*(1-z.t)/(1-q),z.p*z.t/q]);
 const ms=design===null?bin(n,q):Array.from({length:n+1},(_,i)=>+(i===design));
 const kernel=channels[type],out=[];
 const cond=(p)=>kernel[0].map((v,j)=>(1-p)*v+p*kernel[1][j]);
 const counts=(n,p)=>{
  const list=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
   const k=n-i-j;let c=1;for(let s=1;s<=i;s++)c*= (n-s+1)/s;
   for(let s=1;s<=j;s++)c*= (n-i-s+1)/s;
   list.push(c*p[0]**i*p[1]**j*p[2]**k);
  }return list;
 };
 for(let m=0;m<=n;m++)if(ms[m]>0){
   const A=Y.map(z=>[counts(n-m,cond(z[0])),counts(m,cond(z[1]))]);
   for(let i=0;i<A[0][0].length;i++)for(let j=0;j<A[0][1].length;j++){
    const prob=A.map(z=>ms[m]*z[0][i]*z[1][j]);if(prob[0]||prob[1])out.push(prob);
   }
 }
 ck([0,1].every(i=>Math.abs(out.reduce((s,x)=>s+x[i],0)-1)<eps),"evidence probability");
 return out;
}
function vectors
(x,cost){
 const B=5-cost,loss=(z,k)=>{const a=z===0?k:B-k,d=[7,9][z];
  return x.w[z]*(x.kind==="gate"?d*(a>=x.req[z]?0:1):Math.max(0,d-a*x.req[z]));};
 const v=[];
 for(let i=0;i<=B;i++)for(let j=0;j<=B;j++){
  ck([i,j].every(k=>cost+k+(B-k)===5),"hard budget");
  v.push(x.models.map((u,z)=>(1-u.p)*((1-u.f)*loss(0,i)+u.f*loss(0,j))+u.p*((1-u.t)*loss(1,i)+u.t*loss(1,j))-x.oracle[z]));
 }
 return v.filter((a,i)=>!v.some((b,j)=>j!==i&&b[0]<=a[0]+1e-12&&b[1]<=a[1]+1e-12&&(b[0]<a[0]-1e-12||b[1]<a[1]-1e-12||j<i)));
}
function experiment(x,n,design,cost,type){
 const ev=profiles(x,n,design,type),v=vectors(x,cost);
 const Q=ev.map(m=>v.map(a=>[m[0]*a[0],m[1]*a[1]]));
 const test=t=>{
   let a=0,b=0;
   for(const z of Q){
    const i=z.reduce((a,b)=>(1-t)*a[0]+t*a[1]<=(1-t)*b[0]+t*b[1]?a:b);a+=i[0];b+=i[1];
   }
   return {a,b,expected:(1-t)*a+t*b,sl:b-a,t};
 };
 let low=test(0),hi=test(1),dual=0,primal=0;
 if(low.sl<=0){dual=low.expected;primal=Math.max(low.a,low.b);}
 else if(hi.sl>=0){dual=hi.expected;primal=Math.max(hi.a,hi.b);}
 else{
  for(let i=0;i<48;i++){const z=test((low.t+hi.t)/2);if(z.sl>0)low=z;else hi=z;}
  dual=Math.max(low.expected,hi.expected);
  const m=low.sl/(low.sl-hi.sl);primal=Math.max((1-m)*low.a+m*hi.a,(1-m)*low.b+m*hi.b);
 }
 ck(primal+eps>=dual&&primal-dual<eps,"certified minimax gap");
 return {n,design,cost,v:primal,dual,patterns:ev.length};
}
function run85(q,r84,r83,raw){
 ck(q.n===72&&r84.length===72&&r83.length===72&&raw.length===432,"history recovered");
 const key=x=>JSON.stringify(x),index=new Map(raw.map(x=>[key([x.kind,x.center,x.delta,x.q,x.J,x.w,x.req]),x]));
 const rows=[],types=Object.keys(channels);
 for(const y of r83.filter(x=>x.n===2)){
   const x=index.get(key([y.kind,...y.params]));
   const ref=r84.find(r=>r.i===y.i&&r.cap===1);
   ck(x&&ref&&Math.abs(x.mm.cert-ref.base)<eps,"same fixture");
   for(const n of [2,4]){
    const cost=n/2,group=[];
    for(const type of types){
      const random=experiment(x,n,null,cost,type);
      const seq=Array.from({length:n+1},(_,i)=>experiment(x,n,i,cost,type));
      const fixed=seq.reduce((a,b)=>a.v<=b.v?a:b),best=Math.min(random.v,fixed.v);
      if(n===2&&type==="clean")ck(Math.abs(fixed.v-y.compare[1].best.v)<eps&&Math.abs(random.v-y.compare[1].random.v)<eps&&ref.fixed.v<=Math.min(x.mm.cert,fixed.v)+eps,"replay Q083, nest Q084 random schedules");
      group.push({i:y.i,kind:y.kind,n,cost,type,random,fixed,best,base:x.mm.cert,net:x.mm.cert-best,delta:random.v-fixed.v});
    }
    const [clean,e25,e50]=group;
    ck(e25.best+eps>=clean.best&&e50.best+eps>=e25.best&&group.every(v=>v.best+eps>=clean.best),"garbling monotonicity");
    rows.push(...group);
   }
 }
 const agg=types.map(type=>{
   const a=rows.filter(x=>x.type===type),top=k=>a.reduce((u,v)=>u[k]>=v[k]?u:v);
   return {type,n:a.length,paid1:a.filter(x=>x.net>=1-eps).length,
   harmed:a.filter(x=>x.net<-eps).length,top:top("net"),maxDesign:top("delta"),design1:a.filter(x=>x.delta>=1-eps).length,
   avgNet:a.reduce((s,x)=>s+x.net,0)/a.length};
 });
 return {n:rows.length,rows,agg,training:0,formal:0};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));console.log(JSON.stringify(run85(read("../Q084-INCREMENTAL-ANCHOR-STOPPING/summary.json"),read("../Q084-INCREMENTAL-ANCHOR-STOPPING/results.json"),read("../Q083-COSTED-STRATIFIED-ANCHORS/results.json"),read("../Q082-PRIOR-CHANNEL-IDENTIFIABILITY/results.json")),null,2));
