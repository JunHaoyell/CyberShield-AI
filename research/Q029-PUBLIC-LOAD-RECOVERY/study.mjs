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
function experiment(c,n,lambda){
 const N=48;
 const tables={}, policies={};
 function evaluate(name,choose){
  const R=Array.from({length:n+1},()=>new Float64Array(N)), D=Array.from({length:n+1},()=>new Float64Array(N)), A=Array.from({length:n},()=>new Int8Array(N));
  const f=(t,l,x,b,j,a)=>{
   const z=trans(c,l,x,b,j,a);let r=z.cost,d=z.down;
   for(const [k,p] of z.next){r+=p*R[t+1][k];d+=p*D[t+1][k];}
   return [r,d];
  };
  for(let t=n-1;t>=0;t--)for(let l=0;l<2;l++)for(let x=0;x<4;x++)for(let b=0;b<=B;b++)for(let j=0;j<2;j++){
   const mask=allowed(t,n,b,j),k=idx(l,x,b,j),a=choose({t,l,x,b,j,mask,k,f});
   check(mask.includes(a),"infeasible policy");
   A[t][k]=a;const [r,d]=f(t,l,x,b,j,a);R[t][k]=r;D[t][k]=d;
   check(d<=b+j+1e-10,"budget expectation");
  }
  policies[name]=A;tables[name]={R,D};
  return {r:R[0][idx(0,0,B,0)],d:D[0][idx(0,0,B,0)]};
 }
 function estimate(tab,s,a){
  const z=trans(c,s.l,s.x,s.b,s.j,a);let v=z.cost+lambda*z.down;
  for(const [k,p] of z.next)v+=p*(tab.R[s.t+1][k]+lambda*tab.D[s.t+1][k]);
  return v;
 }
 function minimum(A,val){
  let a=A[0],g=val(a);for(const k of A.slice(1)){const b=val(k);if(b<g-1e-12){a=k;g=b;}}return a;
 }
 const no=evaluate("wait",()=>0);
 const greedy=evaluate("instant",s=>minimum(s.mask,a=>{
   const z=trans(c,s.l,s.x,s.b,s.j,a);
   const b=a===2?(s.x&2?c.w[s.l][1]*c.eff[1]*.7:0):0;
   return z.cost+lambda*a-b;
 }));
 const look=evaluate("passive",s=>minimum(s.mask,a=>estimate(tables.wait,s,a)));
 const rollout=evaluate("roll",s=>minimum(s.mask,a=>estimate(tables.passive,s,a)));
 const opt=evaluate("exact",s=>minimum(s.mask,a=>{const [r,d]=s.f(s.t,s.l,s.x,s.b,s.j,a);return r+lambda*d;}));
 for(const v of [no,greedy,look,rollout])check(opt.r+lambda*opt.d<=v.r+lambda*v.d+1e-9,"optimality");
 // Verify every possible public path under the chosen exact policy.
 const initial=idx(0,0,B,0),walk=new Map([[initial,0]]);
 let layer=walk;
 for(let t=0;t<n;t++){
  const Z=new Map();
  for(const [k,spent] of layer){
   const j=k%2,m=(k-j)/2,b=m%3,w=(m-b)/3,x=w%4,l=(w-x)/4;
   const a=policies.exact[t][k],v=trans(c,l,x,b,j,a),d=spent+v.down;
   check(d<=B,"hard path budget");
   for(const [p,prob] of v.next)if(prob){
    check(d+(p%2)+((p>>1)%3)===B,"reservation identity");
    if(Z.has(p))check(Z.get(p)===d,"consistent history accounting");
    Z.set(p,d);
   }
  }
  layer=Z;
 }
 for(const k of layer.keys())check(!(k%2),"terminal pending");
 return {no,greedy,look,rollout,opt};
}
function runQ029(){
 const tests=[],test=(s,f)=>{f();tests.push(s);};
 test("two-tick late completion affects only the second tick",()=>{
  const c={...variants[0],up:0,stay:0,on:[[0,0],[0,0]],persist:[1,1],eff:[1,1],w:[[1,2],[1,2]]};
  const a=trans(c,0,2,2,0,2),b=trans(c,0,2,0,1,0);
  check(a.cost===2&&a.down===1&&a.next[0][0]===idx(0,2,0,1)&&b.cost===0&&b.down===1&&b.next[0][0]===idx(0,0,0,0),"timing");
 });
 test("risk-free case makes waiting optimal and budget unspent",()=>{
  const c={...variants[0],on:[[0,0],[0,0]]},z=experiment(c,6,.2).opt;
  check(z.r===0&&z.d===0,"zero");
 });
 test("transition mass and marginal workload match the hand model",()=>{
  const c=variants[2],a=trans(c,1,3,2,0,1),sum=a.next.reduce((s,x)=>s+x[1],0),load=a.next.filter(x=>x[0]>=24).reduce((s,x)=>s+x[1],0);
  check(Math.abs(sum-1)<1e-12&&Math.abs(load-c.stay)<1e-12,"probability");
 });
 const prices=[0,.15,.3,.5,.8,1.2,1.8,2.7,4,6,10,1000],rows=[],matches=[];
 for(const c of variants)for(const variant of [0,1,2]){
  const z=variant===0?c:variant===1?{...c,up:.08,stay:.08}:{...c,w:[c.w[0],c.w[0]]};
  const set=prices.map(price=>({price,...experiment(z,T,price)}));
  for(const v of set)for(const name of ["no","greedy","look","rollout","opt"])rows.push({scene:c.name,variant,price:v.price,policy:name,risk:v[name].r,down:v[name].d});
  const ref=set.flatMap(v=>["no","greedy","look","rollout"].map(n=>({...v[n],name:n,price:v.price})));
  for(const v of set){
   const d=v.opt.d;let M=null;
   for(const a of ref)for(const b of ref){
    if(a.d>d+1e-10||b.d<d-1e-10)continue;
    const w=b.d-a.d>1e-10?Math.min(1,Math.max(0,(d-a.d)/(b.d-a.d))):0;
    if(Math.abs((1-w)*a.d+w*b.d-d)>1e-9)continue;
    const r=(1-w)*a.r+w*b.r;if(!M||r<M.r)M={a,b,w,r};
   }
   if(M)check(M.r+1e-8>=v.opt.r,"exact constrained support");
   matches.push({scene:c.name,variant,price:v.price,d,risk:v.opt.r,ruleRisk:M?.r??null,gap:M?M.r-v.opt.r:null,match:M?[M.a.name,M.a.price,M.b.name,M.b.price,M.w]:null});
  }
 }
 return {tests,prices,variants,rows,matches};
}
console.log(JSON.stringify(runQ029()));
