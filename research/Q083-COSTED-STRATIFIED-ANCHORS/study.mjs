import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-7;
function bin(n,p){
 const a=[(1-p)**n];for(let k=1;k<=n;k++)a.push(a[k-1]*(n-k+1)/k*p/(1-p));return a;
}
function profiles(x,n,design){
 const q=x.q;
 const Y=x.models.map(z=>[z.p*(1-z.t)/(1-q),z.p*z.t/q]);
 const ms=design===null?bin(n,q):Array.from({length:n+1},(_,i)=>+(i===design));
 const out=[];
 for(let m=0;m<=n;m++)if(ms[m]>0){
   const A=Y.map(z=>[bin(n-m,z[0]),bin(m,z[1])]);
   for(let i=0;i<=n-m;i++)for(let j=0;j<=m;j++)out.push(A.map(z=>ms[m]*z[0][i]*z[1][j]));
 }
 ck([0,1].every(i=>Math.abs(out.reduce((s,x)=>s+x[i],0)-1)<eps),"evidence probability");
 return out;
}
function vectors(x,cost){
 const B=5-cost,loss=(z,k)=>{const a=z===0?k:B-k,d=[7,9][z];
  return x.w[z]*(x.kind==="gate"?d*(a>=x.req[z]?0:1):Math.max(0,d-a*x.req[z]));};
 const v=[];
 for(let i=0;i<=B;i++)for(let j=0;j<=B;j++){
  ck([i,j].every(k=>cost+k+(B-k)===5),"hard budget");
  v.push(x.models.map((u,z)=>(1-u.p)*((1-u.f)*loss(0,i)+u.f*loss(0,j))+u.p*((1-u.t)*loss(1,i)+u.t*loss(1,j))-x.oracle[z]));
 }
 return v.filter((a,i)=>!v.some((b,j)=>j!==i&&b[0]<=a[0]+1e-12&&b[1]<=a[1]+1e-12&&(b[0]<a[0]-1e-12||b[1]<a[1]-1e-12||j<i)));
}
function experiment(x,n,design,cost){
 const ev=profiles(x,n,design),v=vectors(x,cost);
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
function run83(q,raw){
 ck(q.nonidentical.n===288&&q.nonidentical.bound===65&&raw.length===432,"Q082 recovery");
 const fixtures=[];
 for(const kind of ["concave","gate"]){
   const a=raw.filter(x=>x.kind===kind&&x.delta>0);
   for(const [label,key,count] of [["bound",x=>x.mm.cert,4],["nominalGap",x=>x.gap,4],["signalGain",x=>x.signalGain,4]]){
     const z=[...a].sort((x,y)=>key(y)-key(x)||x.center-y.center||x.q-y.q||x.J-y.J).slice(0,count);
     for(const x of z)if(!fixtures.some(y=>y.x===x))fixtures.push({x,label});
   }
 }
 const rows=[];
 for(const [i,{x,label}] of fixtures.entries()){
   const base=experiment(x,0,0,0);ck(Math.abs(base.v-x.mm.cert)<eps,"Q082 minimax replay");
   for(const n of [2,4,8]){
     const compare=[0,1].map(cost=>{
       const random=experiment(x,n,null,cost),fixed=Array.from({length:n+1},(_,k)=>experiment(x,n,k,cost));
       const best=fixed.reduce((a,b)=>a.v<=b.v+1e-10?a:b);
       const v=base.v-best.v,delta=random.v-best.v;
       ck(Number.isFinite(delta),"valid fixed/random contrast");
       if(cost===0)ck(v>=-eps,"free information monotonicity");
       return {cost,random,best,fixed,net:v,designGap:delta};
     });
     rows.push({i,label,kind:x.kind,params:[x.center,x.delta,x.q,x.J,x.w,x.req],n,base,compare});
   }
 }
 const ag=[0,1].map(cost=>{
   const r=rows.map(x=>({i:x.i,n:x.n,kind:x.kind,...x.compare[cost]})),top=k=>r.reduce((a,b)=>a[k]>=b[k]?a:b);
   return {cost,n:r.length,topNet:top("net"),maxDesign:top("designGap"),practical:r.filter(x=>x.net>=1-eps).length,practicalDesign:r.filter(x=>x.designGap>=1-eps).length,
    randomBetter:r.filter(x=>x.designGap<-eps).length,harms:r.filter(x=>x.net<-eps).length};
 });
 return {n:rows.length,fixtureN:fixtures.length,rows,ag,training:0,formal:0};
}

const read=x=>JSON.parse(readFileSync(new URL("../Q082-PRIOR-CHANNEL-IDENTIFIABILITY/"+x+".json",import.meta.url),"utf8"));console.log(JSON.stringify(run83(read("summary"),read("results")),null,2));
