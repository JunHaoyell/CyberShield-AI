const T=40,B=2;
const variants=[
 {name:"staggered",up:.07,stay:.68,on:[[.04,.04],[.08,.12]],persist:[.87,.91],w:[[1.0,.65],[1.1,3.1]],eff:[.9,.85]},
 {name:"bursty",up:.18,stay:.45,on:[[.04,.04],[.16,.23]],persist:[.82,.92],w:[[1,.8],[2.8,3.0]],eff:[.86,.88]},
 {name:"persistent",up:.035,stay:.90,on:[[.025,.06],[.15,.19]],persist:[.90,.93],w:[[.9,1.3],[3.4,4.6]],eff:[.86,.91]}
];
const check=(x,m)=>{if(!x)throw Error(m);};
// 48 states; // state index: public demand bit, two binary service states, free budget 0..2, pending
const idx=(l,x,b,j)=>(((l*4+x)*3+b)*2+j);
const D=[0,1,2];
function allowed(t,n,b,j){return j?[0]:D.filter(a=>a<=b&&a<=n-t);}
function trans(c,l,x,b,j,a){
 check(a<=b&&(!j||!a),"invalid action");
 const s=[x&1,(x>>1)&1], clearing=j?1:a===1?0:-1;
 const post=s.map((v,k)=>v*(k===clearing?1-c.eff[k]:1)),cost=post.reduce((r,p,k)=>r+p*c.w[l][k],0);
 const prob=post.map((p,k)=>p*c.persist[k]+(1-p)*c.on[l][k]), pLoad=l?c.stay:c.up;
 const next=[];
 for(let u=0;u<2;u++)for(let v=0;v<4;v++){
  const P=(u?pLoad:1-pLoad)*(v&1?prob[0]:1-prob[0])*(v&2?prob[1]:1-prob[1]);
  if(P)next.push([idx(u,v,b-a,a===2?1:0),P]);
 }
 return {cost,down:+!!(a||j),next};
}

const horizon=4;
function step(c,l,q,b,j,a){
 const done=j?1:a===1?0:-1;
 const u=q.map((v,i)=>v*(i===done?1-c.eff[i]:1));
 return {r:u.reduce((s,x,i)=>s+x*c.w[l][i],0),d:+!!(j||a),q:u.map((x,i)=>x*c.persist[i]+(1-x)*c.on[l][i]),b:b-a,j:+(a===2),pl:l?c.stay:c.up};
}
function alerts(q,s,f){
 const out=[];
 for(let z=0;z<4;z++){
  const obs=[z&1,z>>1],L=q.map((x,i)=>obs[i]?x*s+(1-x)*f:x*(1-s)+(1-x)*(1-f));
  if(L[0]*L[1]>0)out.push({p:L[0]*L[1],q:q.map((x,i)=>x*(obs[i]?s:1-s)/L[i])});
 }
 return out;
}
function full(c,n,L){
 const V=Array.from({length:n+1},()=>new Float64Array(48));
 for(let t=n-1;t>=0;t--)for(let l=0;l<2;l++)for(let x=0;x<4;x++)for(let b=0;b<=B;b++)for(let j=0;j<2;j++){
  V[t][idx(l,x,b,j)]=Math.min(...allowed(t,n,b,j).map(a=>{
   const z=trans(c,l,x,b,j,a);
   return z.cost+L*z.down+z.next.reduce((u,[k,p])=>u+p*V[t+1][k],0);
  }));
 }
 return (t,l,q,b,j)=>[0,1,2,3].reduce((v,x)=>v+(x&1?q[0]:1-q[0])*(x&2?q[1]:1-q[1])*V[t][idx(l,x,b,j)],0);
}
function compare(c,n,lambda,s,f,init=[.35,.4],l0=0){
 const F=full(c,n,lambda);
 function av(t,l,q,b,j,a,depth){
  const z=step(c,l,q,b,j,a);
  let u=0;
  if(t+1<n){
   for(const [k,v] of [[0,1-z.pl],[1,z.pl]])if(v){
    if(depth<=1)u+=v*F(t+1,k,z.q,z.b,z.j);
    else for(const o of alerts(z.q,s,f)){
     const m=allowed(t+1,n,z.b,z.j);
     u+=v*o.p*Math.min(...m.map(k2=>av(t+1,k,o.q,z.b,z.j,k2,depth-1)));
    }
   }
  }
  return z.r+lambda*z.d+u;
 }
 const Fns=[["wait",m=>0],["fill",m=>m.at(-1)],...([1,2,n].map((d,i)=>[["qmdp","rolling2","exact"][i],(m,t,l,q,b,j)=>m.map(a=>[a,av(t,l,q,b,j,a,d)]).reduce((a,v)=>v[1]<a[1]-1e-12?v:a)[0]]))];
 const results={};
 for(const [name,fn] of Fns){
  function walk(t,l,q,b,j,used){
   check(used+b+j===B&&used<=B,"reservation");
   if(t===n){check(!j,"end pending");return [0,0];}
   let R=0,D=0;
   for(const o of alerts(q,s,f)){
    const m=allowed(t,n,b,j),a=fn(m,t,l,o.q,b,j),z=step(c,l,o.q,b,j,a);
    check(m.includes(a),"illegal");
    R+=o.p*z.r;D+=o.p*z.d;
    for(const [k,v] of [[0,1-z.pl],[1,z.pl]])if(v){
     const [r,d]=walk(t+1,k,z.q,z.b,z.j,used+z.d);R+=o.p*v*r;D+=o.p*v*d;
    }
   }
   return [R,D];
  }
  const [r,d]=walk(0,l0,init,B,0,0);results[name]={r,d};
 }
 const lb=F(0,l0,init,B,0),x=results.exact;
 check(lb<=x.r+lambda*x.d+1e-9,"full info lower bound");
 for(const z of Object.values(results))check(x.r+lambda*x.d<=z.r+lambda*z.d+1e-9,"exact optimum");
 return {results,lb};
}
function runQ030(){
 const tests=[],test=(s,f)=>{f();tests.push(s);};
 test("perfect alerts yield the fully observed value in all three planners",()=>{
  const v=compare(variants[0],3,.6,1,0);
  for(const k of ["qmdp","rolling2","exact"]){const x=v.results[k];check(Math.abs(x.r+.6*x.d-v.lb)<1e-9,"perfect");}
 });
 test("uninformative alerts leave the joint product belief unchanged",()=>{
  const q=[.31,.77],z=alerts(q,.4,.4);
  check(z.every(x=>x.q.every((v,i)=>Math.abs(v-q[i])<1e-12))&&Math.abs(z.reduce((s,x)=>s+x.p,0)-1)<1e-12,"Bayes");
 });
 test("binary-state belief forecast agrees with Q029 event sequence",()=>{
  const c=variants[2],a=trans(c,1,3,2,0,2),b=step(c,1,[1,1],2,0,2);
  check(a.cost===b.r&&a.down===b.d&&b.j===1&&b.b===0,"start");
  const y=step(c,1,[1,1],0,1,0);
  check(Math.abs(y.r-(c.w[1][0]+(1-c.eff[1])*c.w[1][1]))<1e-12&&y.j===0,"finish");
 });
 const rows=[],matched=[],prices=[0,.25,.6,1.1,1.8,3,8,30];
 for(const c of variants)for(const [name,s,f] of [["moderate",.76,.2],["weak",.58,.39]]){
  const A=prices.map(price=>({price,...compare(c,horizon,price,s,f)}));
  for(const x of A)for(const [policy,v] of Object.entries(x.results))rows.push({scene:c.name,noise:name,price:x.price,policy,risk:v.r,down:v.d,idealScalar:x.lb});
  const Q=A.flatMap(x=>Object.entries(x.results).filter(([k])=>k!=="exact").map(([m,{r,d}])=>({m,r,d,price:x.price})));
  for(const x of A){
   const {r,d}=x.results.exact;let M=null;
   for(const a of Q)for(const b of Q){
    if(a.d>d+1e-10||b.d<d-1e-10)continue;
    const w=b.d-a.d>1e-10?Math.min(1,Math.max(0,(d-a.d)/(b.d-a.d))):0;
    if(Math.abs((1-w)*a.d+w*b.d-d)>1e-9)continue;
    const v=a.r*(1-w)+b.r*w;if(!M||v<M.v)M={v,a,b,w};
   }
   if(M)check(M.v+1e-8>=r,"matched optimum");
   matched.push({scene:c.name,noise:name,price:x.price,d,r,ruleRisk:M?.v??null,gap:M?M.v-r:null,match:M?[M.a.m,M.a.price,M.b.m,M.b.price,M.w]:null});
  }
 }
 return {tests,rows,matched,horizon,prices,variants};
}
console.log(JSON.stringify(runQ030()));
