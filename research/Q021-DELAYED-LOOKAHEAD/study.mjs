import {uniform,posterior} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const H=100,B=5, S=3;
const common={p:[.031,.038,.047],stay:[.91,.88,.84],eff:[.91,.86,.88],sens:[.80,.76,.73],fp:[.16,.22,.26],base:[.55,.60,.50]};
const cases=[
 {...common,id:"staggered",dur:[1,2,3],cool:[2,1,2],windows:[[18,27,2.5],[42,50,3],[72,79,3.5]]},
 {...common,id:"overlap",dur:[1,2,3],cool:[1,2,1],windows:[[36,47,3.2],[39,49,4],[44,51,4.4]]},
 {...common,id:"slow_critical",dur:[1,2,3],cool:[2,1,1],windows:[[46,54,1.2],[46,52,2.2],[46,49,7]]},
 {...common,id:"uncertain",sens:[.62,.59,.57],fp:[.31,.33,.34],dur:[2,3,1],cool:[1,2,2],windows:[[23,32,4],[51,58,4],[75,82,2.8]]}
];
const ck=(p,msg)=>{if(!p)throw Error(msg);};
function weights(c,t){return c.windows.map(([l,h,v],i)=>c.base[i]+(t>=l&&t<h?v:0));}
function mass(c,i,z){return c.p[i]+(c.stay[i]-c.p[i])*z;}
function tape19(seed,n=H){
 const r=uniform(seed);return Array.from({length:n},()=>Array.from({length:9},()=>r()));
}
const allowed=(c,t,n,b,job,lock)=>[true,...c.dur.map(d=>!job&&!lock&&d<=b&&d<=n-t)];
function episode19(c,U,policy,{initial=[0,0,0],prior=[0,0,0],budget=B,trace=false}={}){
 ck(Number.isInteger(budget)&&budget>=0&&budget<=B&&U.length>=1&&U.length<=H,"horizon/budget");
 ck(["p","stay","eff","sens","fp"].every(k=>c[k].length===S&&c[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"probabilities");
 ck(c.dur.length===S&&c.dur.every(x=>Number.isInteger(x)&&x>=1)&&c.cool.length===S&&c.cool.every(x=>Number.isInteger(x)&&x>=0),"duration");
 ck(c.base.length===S&&c.base.every(x=>Number.isFinite(x)&&x>=0)&&c.windows.length===S&&c.windows.every(([l,r,v])=>Number.isInteger(l)&&Number.isInteger(r)&&l>=0&&r>l&&Number.isFinite(v)&&v>=0),"weights");
 let x=initial.slice(),p=prior.slice(),risk=0,spent=0,b=budget,job=null,lock=0,starts=0,finished=0;
 const log=[];
 for(let t=0;t<U.length;t++){
  const u=U[t], w=weights(c,t), alerts=x.map((v,i)=>+(u[i]<(v?c.sens[i]:c.fp[i])));
  const q=p.map((v,i)=>posterior(v,alerts[i],c.sens[i],c.fp[i]));
  const mask=allowed(c,t,U.length,b,job,lock);
  const a=policy({t,remaining:U.length-t,balance:b,alerts,belief:q.slice(),weights:w.slice(),mask:mask.slice(),job:job?{...job}:null,lock},c);
  ck(Number.isInteger(a)&&a>=0&&a<=S&&mask[a],"illegal action");
  const idleBefore=!job;
  if(a){const i=a-1;job={i,left:c.dur[i]};b-=job.left;starts++;}
  const down=+(job!==null);spent+=down;
  let completed=0;
  if(job&&--job.left===0){
   const i=job.i;
   if(u[3+i]<c.eff[i])x[i]=0;
   q[i]*=1-c.eff[i];
   completed=i+1;finished++;job=null;lock=c.cool[i];
  }else if(idleBefore&&!a&&lock>0)lock--;
  const r=x.reduce((s,z,i)=>s+z*w[i],0);risk+=r;
  if(trace)log.push({t,a,down,completed,r,remainingJobTicks:job?.left??0,lock,b,mask});
  x=x.map((z,i)=>+(u[6+i]<(z?c.stay[i]:c.p[i])));
  p=q.map((v,i)=>mass(c,i,v));
  ck(spent+(job?.left??0)===budget-b&&spent<=budget&&b>=0,"path conservation");
 }
 ck(!job&&starts===finished&&spent===budget-b,"terminal accounting");
 return {risk,downtime:spent,starts,finished,...(trace?{log}:{})};
}
function potential(o,c,i,window){
 const d=c.dur[i],rho=c.stay[i]-c.p[i];let p=o.belief[i];
 for(let k=1;k<d;k++)p=mass(c,i,p);
 let benefit=0,impact=p*c.eff[i];
 for(let k=d-1;k<o.remaining;k++){benefit+=impact*(window?weights(c,o.t+k)[i]:o.weights[i]);impact*=rho;}
 return benefit;
}
const none19=()=>0,fill19=o=>o.mask.findIndex((p,i)=>i>0&&p)>0?o.mask.findIndex((p,i)=>i>0&&p):0;
function greedy19(kind,th){
 return (o,c)=>{
  let best=th,a=0;
  for(let i=0;i<S;i++)if(o.mask[i+1]){
   const g=kind==="instant"?o.belief[i]*c.eff[i]*o.weights[i]:potential(o,c,i,kind==="window");
   const z=g/c.dur[i];if(z>best){best=z;a=i+1;}
  }
  return a;
 };
}

const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
function reserving(c,n,price,strength){
 const A=Array.from({length:n+1},()=>[0,0,0]);const rho=c.stay.map((x,i)=>x-c.p[i]);
 for(let t=n-1;t>=0;t--)for(let i=0;i<S;i++)A[t][i]=weights(c,t)[i]+rho[i]*A[t+1][i];
 return o=>{
  if(!o.mask.slice(1).some(Boolean))return 0;
  const G=Array.from({length:Math.min(13,o.remaining)},()=>[0,0,0]);
  const p=o.belief.slice();
  for(let k=0;k<G.length;k++){
   for(let i=0;i<S;i++){
    const d=c.dur[i],t=o.t+k+d-1;let b=p[i];
    for(let x=1;x<d;x++)b=mass(c,i,b);
    G[k][i]=t<n?b*c.eff[i]*A[t][i]:0;
    p[i]=mass(c,i,p[i]);
   }
  }
  const best=(u,b)=>{
   let v=0;for(let k=u;k<G.length;k++)for(let i=0;i<S;i++)if(c.dur[i]<=b)v=Math.max(v,G[k][i]);
   return v;
  };
  const wait=best(1,o.balance);let action=0,max=0;
  for(let i=0;i<S;i++)if(o.mask[i+1]){
   const d=c.dur[i],v=G[0][i]-price*d-strength*Math.max(0,wait-best(d+c.cool[i],o.balance-d));
   if(v>max){action=i+1;max=v;}
  }
  return action;
 };
}
function oneTick(c,q,w,b,job,lock,a){
 if(a){job={i:a-1,left:c.dur[a-1]};b-=job.left;}
 else if(job)job={...job};
 else lock=Math.max(0,lock-1);
 const P=q.slice(),down=+!!job;
 if(job&&--job.left===0){P[job.i]*=1-c.eff[job.i];lock=c.cool[job.i];job=null;}
 return {risk:P.reduce((s,x,i)=>s+x*w[i],0),down,p:P.map((x,i)=>mass(c,i,x)),b,job,lock};
}
function exact(c,n,lambda,initial,B,rule=null){
 function walk(t,p,b,job,lock){
  if(t===n)return [0,0];
  const pred=p.map((x,i)=>x*c.sens[i]+(1-x)*c.fp[i]), w=weights(c,t),m=allowed(c,t,n,b,job,lock);let R=0,D=0;
  for(let o=0;o<8;o++){
   const al=p.map((_,i)=>(o>>i)&1),prob=pred.reduce((a,x,i)=>a*(al[i]?x:1-x),1);
   if(!prob)continue;
   const q=p.map((x,i)=>posterior(x,al[i],c.sens[i],c.fp[i]));
   const candidates=rule?[rule({t,remaining:n-t,alerts:al,belief:q,weights:w,balance:b,mask:m,job,lock},c)]:[0,1,2,3].filter(i=>m[i]);
   let best=Infinity,gain=null;
   for(const a of candidates){
    ck(m[a],"legal");
    const k=oneTick(c,q,w,b,job,lock,a),[r,d]=walk(t+1,k.p,k.b,k.job,k.lock),v=[k.risk+r,k.down+d],s=v[0]+lambda*v[1];
    if(s<best-1e-12){best=s;gain=v;}
   }
   R+=prob*gain[0];D+=prob*gain[1];
  }
  return [R,D];
 }
 return walk(0,initial,B,null,0);
}

function makePlan(c,n,price){
 const slots=[{job:null,lock:0}];
 for(let lock=1;lock<=Math.max(...c.cool);lock++)slots.push({job:null,lock});
 for(let i=0;i<S;i++)for(let left=1;left<c.dur[i];left++)slots.push({job:{i,left},lock:0});
 const key=(job,lock)=>job?"j"+job.i+"_"+job.left:"l"+lock;
 const idx=new Map(slots.map((v,i)=>[key(v.job,v.lock),i]));
 const width=slots.length;
 const array=new Float64Array((n+1)*(B+1)*width*8);
 const pos=(t,b,z,x)=>(((t*(B+1)+b)*width+z)*8+x);
 const mental=Array.from({length:8},(_,k)=>[0,1,2].map(i=>(k>>i)&1));
 const allW=Array.from({length:n},(_,t)=>weights(c,t));
 function tail(t,b,job,lock,p){
  const z=idx.get(key(job,lock));ck(z!==undefined,"dispatch state");
  const base=pos(t,b,z,0);let val=0;
  for(let x=0;x<8;x++){
   const bits=mental[x];
   val+=(bits[0]?p[0]:1-p[0])*(bits[1]?p[1]:1-p[1])*(bits[2]?p[2]:1-p[2])*array[base+x];
  }
  return val;
 }
 function cost(t,b,job,lock,p,a){
  const s=oneTick(c,p,allW[t],b,job,lock,a);
  return s.risk+price*s.down+tail(t+1,s.b,s.job,s.lock,s.p);
 }
 for(let t=n-1;t>=0;t--)for(let b=0;b<=B;b++)for(const [z,{job,lock}] of slots.entries()){
  if(job&&job.left>n-t)continue;
  const options=allowed(c,t,n,b,job,lock);
  for(let x=0;x<8;x++){
   let lo=Infinity;
   for(let a=0;a<=S;a++)if(options[a])lo=Math.min(lo,cost(t,b,job,lock,mental[x],a));
   array[pos(t,b,z,x)]=lo;
  }
 }
 return {lower:(p,b)=>tail(0,b,null,0,p),policy:o=>{
   if(o.lock||o.job||!o.mask.slice(1).some(Boolean))return 0;
   let action=0,best=cost(o.t,o.balance,null,0,o.belief,0);
   for(let a=1;a<=S;a++)if(o.mask[a]){
    const s=cost(o.t,o.balance,null,0,o.belief,a);
    if(s<best-1e-12){best=s;action=a;}
   }
   return action;
 }};
}
function runQ021(){
 const checks=[],test=(name,fn)=>{fn();checks.push(name);};
 const c0={...cases[1],windows:[[0,3,2],[1,4,3],[2,4,4]]},prior=[.33,.25,.41];
 test("full-information scalar lower bound versus exact partial observation",()=>{
  for(const p of [.25,1.25]){
   const plan=makePlan(c0,4,p),[r,d]=exact(c0,4,p,prior,4),[q,e]=exact(c0,4,p,prior,4,plan.policy);
   ck(plan.lower(prior,4)<=r+p*d+1e-10&&r+p*d<=q+p*e+1e-10,"relaxation");
  }
 });
 test("perfect observations make lower bound and one-step policy exact",()=>{
  const c={...c0,sens:[1,1,1],fp:[0,0,0]},p=.6, a=makePlan(c,4,p);
  const [r,d]=exact(c,4,p,prior,4),[q,e]=exact(c,4,p,prior,4,a.policy);
  ck(Math.abs(a.lower(prior,4)-(r+p*d))<1e-10&&Math.abs(r+p*d-q-p*e)<1e-10,"perfect observations");
 });
 test("live belief-only planner causal on common prefix",()=>{
  const c=cases[0],h=20,p=makePlan(c,h,.9),u=tape19(685180009,h);
  const a=episode19(c,u,p.policy,{trace:true});
  const b=episode19(c,u.map((row,j)=>j<12?row:row.map(x=>1-x)),p.policy,{trace:true});
  ck(JSON.stringify(a.log.slice(0,12))===JSON.stringify(b.log.slice(0,12)),"lookahead rights");
 });
 const rows=[],matches=[],lowerBounds=[],keys=new Set(),prices=[.25,.85,1.45];
 for(const [i,c] of cases.entries()){
  const S=["cal","dev"].flatMap((split,j)=>Array.from({length:40},(_,k)=>{
   const seed=(j?691100000:686100000)+i*18257+k*101;ck(!keys.has(seed),"split");keys.add(seed);return {split,seed,U:tape19(seed)};
  }));
  function score(name,fn){
   const R=S.map(({split,seed,U})=>{const e=episode19(c,U,fn);ck(e.downtime<=B,"cap");return {scene:c.id,split,seed,name,...e};});
   const C=R.filter(x=>x.split==="cal"); rows.push(...R);return {name,r:mean(C.map(x=>x.risk)),d:mean(C.map(x=>x.downtime)),dev:R.filter(x=>x.split==="dev")};
  }
  const rules=[["wait",none19],["fill",fill19],...["instant","current_weight","window"].flatMap((k,j)=>(j?[.65,1.35,2.35]:[.32,.44,.65]).map(p=>[k+"_"+p,greedy19(k,p)])),
   ...[.65,1.35,2.35].flatMap(p=>[.6,1].map(s=>["reserve_"+p+"_"+s,reserving(c,H,p,s)]))].map(([n,p])=>score(n,p));
  for(const price of prices){
   const P=makePlan(c,H,price),A=score("planner_"+price,P.policy);
   lowerBounds.push({scene:c.id,price,scalarLower:P.lower([0,0,0],B),observedPlannerScalar:mean(A.dev.map(r=>r.risk+price*r.downtime))});
   let best=null;
   for(const a of rules)for(const b of rules){
    if(a.d>A.d+1e-10||b.d<A.d-1e-10)continue;
    const w=b.d-a.d>1e-12?(A.d-a.d)/(b.d-a.d):0;
    if(w<0||w>1)continue;
    const r=(1-w)*a.r+w*b.r;
    if(!best||r<best.r)best={a,b,w,r,d:(1-w)*a.d+w*b.d};
   }
   if(!best){matches.push({scene:c.id,price,match:null});continue;}
   ck(Math.abs(best.d-A.d)<1e-10,"mean downtime budget");
   const dif=k=>mean(A.dev.map((x,j)=>{const a=best.a.dev[j],b=best.b.dev[j];ck(x.seed===a.seed&&x.seed===b.seed,"score pairing");return x[k]-(1-best.w)*a[k]-best.w*b[k];}));
   matches.push({scene:c.id,price,calD:A.d,calRisk:A.r,match:[best.a.name,best.b.name,best.w],dRisk:dif("risk"),dDown:dif("downtime")});
  }
 }
 return {checks,rows,matches,lowerBounds,H,B,prices};
}
console.log(JSON.stringify(runQ021()));
