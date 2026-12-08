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

const latency=[
 [[1,.65],[2,.35]],[[1,.35],[3,.65]],[[2,.45],[4,.55]]
];
const maxD=l=>l[l.length-1][0];
function sampleD(l,u){let s=0;for(const [d,p] of l){s+=p;if(u<s)return d;}return maxD(l);}
function tape25(seed,n=H){const r=uniform(seed);return Array.from({length:n},()=>Array.from({length:10},()=>r()));}
function sim25(c,U,F,{initial=[0,0,0],prior=[0,0,0],budget=B,trace=false}={}){
 ck(U.length>0&&U.length<=H&&Number.isInteger(budget)&&budget>=0&&budget<=B,"budget/horizon");
 ck(c.latency.length===S&&c.latency.every(l=>l.length>0&&l.every(([d,p],j)=>Number.isInteger(d)&&d>=1&&(j===0||d>l[j-1][0])&&p>0&&p<=1)&&Math.abs(l.reduce((s,x)=>s+x[1],0)-1)<1e-12),"support law");
 ck(["p","stay","eff","sens","fp"].every(k=>c[k].length===S&&c[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"probabilities");
 ck(c.cool.length===S&&c.cool.every(x=>Number.isInteger(x)&&x>=0)&&c.base.length===S&&c.windows.length===S,"cooldown/weights");
 ck(initial.length===S&&initial.every(x=>x===0||x===1)&&prior.length===S&&prior.every(x=>Number.isFinite(x)&&x>=0&&x<=1),"initial state/prior");
 let x=initial.slice(),p=prior.slice(),b=budget,spent=0,risk=0,job=null,lock=0,refunds=0,starts=0,finished=0;const log=[];
 for(let t=0;t<U.length;t++){
  const u=U[t], w=weights(c,t),al=x.map((v,i)=>+(u[i]<(v?c.sens[i]:c.fp[i]))), q=p.map((v,i)=>posterior(v,al[i],c.sens[i],c.fp[i]));
  const mask=[true,...c.latency.map(l=>!job&&!lock&&maxD(l)<=b&&maxD(l)<=U.length-t)];
  const o={t,remaining:U.length-t,balance:b,alerts:al,belief:q.slice(),weights:w.slice(),mask:mask.slice(),job:job?{i:job.i,elapsed:job.age,reserved:job.reserve}:null,lock};
  const a=F(o,c);
  ck(Number.isInteger(a)&&a>=0&&a<=S&&mask[a],"illegal action");
  const idleBefore=!job;
  if(a){const i=a-1,l=c.latency[i],d=sampleD(l,u[9]);job={i,actual:d,age:0,reserve:maxD(l)};b-=job.reserve;starts++;}
  const down=+!!job;spent+=down;let completed=0,refund=0;
  if(job){job.age++;job.reserve--;
   if(job.age===job.actual){
    const i=job.i;refund=job.reserve;b+=refund;refunds+=refund;
    if(u[3+i]<c.eff[i])x[i]=0;
    q[i]*=1-c.eff[i];completed=i+1;finished++;job=null;lock=c.cool[i];
   }
  }else if(idleBefore&&!a&&lock)lock--;
  const r=x.reduce((s,v,i)=>s+w[i]*v,0);risk+=r;
  if(trace)log.push({t,a,r,down,completed,refund,lock,b,mask,remainingJobTicks:job?.reserve??0});
  x=x.map((z,i)=>+(u[6+i]<(z?c.stay[i]:c.p[i])));p=q.map((v,i)=>mass(c,i,v));
  ck(spent+(job?.reserve??0)===budget-b&&b>=0&&spent<=budget,"conservation");
 }
 ck(!job&&starts===finished&&spent===budget-b,"terminal");
 return {risk,downtime:spent,starts,finished,refunds,...(trace?{log}:{})};
}
function policy25(type,price){
 return (o,c)=>{
  let action=0,best=0;
  for(let i=0;i<S;i++)if(o.mask[i+1]){
   const l=c.latency[i],D=maxD(l);
   const z=type==="robust"?[[D,1]]:l;
   let v=0,d=0;
   for(const [K,prob] of z){
    let p=o.belief[i];for(let j=1;j<K;j++)p=mass(c,i,p);
    let q=p*c.eff[i],g=0;for(let j=K-1;j<o.remaining;j++){g+=q*weights(c,o.t+j)[i];q*=c.stay[i]-c.p[i];}
    v+=prob*g;d+=prob*K;
   }
   const score=v-price*d;if(score>best){action=i+1;best=score;}
  }
  return action;
 };
}

const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function hazard(l,age){
 const total=l.reduce((s,[d,p])=>s+(d>age?p:0),0);
 ck(total>0,"age outside support");
 return (l.find(([d])=>d===age+1)?.[1]??0)/total;
}
function mask26(c,t,n,b,job,lock){return [true,...c.latency.map(l=>!job&&!lock&&maxD(l)<=b&&maxD(l)<=n-t)];}
function advance(c,q,b,job,lock,a,w){
 if(a){job={i:a-1,age:0};b-=maxD(c.latency[a-1]);}
 const r=x=>x.reduce((s,v,i)=>s+w[i]*v,0),move=p=>p.map((v,i)=>mass(c,i,v));
 if(!job)return [{prob:1,r:r(q),d:0,p:move(q),b,job:null,lock:Math.max(0,lock-1)}];
 const i=job.i,l=c.latency[i],h=hazard(l,job.age),age=job.age+1,options=[];
 if(h>0){
  const Q=q.slice();Q[i]*=1-c.eff[i];
  options.push({prob:h,r:r(Q),d:1,p:move(Q),b:b+maxD(l)-age,job:null,lock:c.cool[i]});
 }
 if(h<1)options.push({prob:1-h,r:r(q),d:1,p:move(q),b,job:{i,age},lock:0});
 return options;
}
function solve26(c,n,lambda,init,budget,policy=null){
 function go(t,p,b,job,lock){
  if(t===n)return [0,0];
  const pred=p.map((v,i)=>v*c.sens[i]+(1-v)*c.fp[i]),w=weights(c,t),mask=mask26(c,t,n,b,job,lock);let R=0,D=0;
  for(let y=0;y<8;y++){
   const al=p.map((_,i)=>(y>>i)&1),prob=pred.reduce((x,v,i)=>x*(al[i]?v:1-v),1);
   if(!prob)continue;
   const q=p.map((x,i)=>posterior(x,al[i],c.sens[i],c.fp[i]));
   const A=policy?[policy({t,balance:b,remaining:n-t,alerts:al,belief:q,weights:w,mask,job,lock},c)]:[0,1,2,3].filter(a=>mask[a]);
   let best=Infinity,r0=0,d0=0;
   for(const a of A){
    let r=0,d=0;
    for(const z of advance(c,q,b,job,lock,a,w)){
     const [R1,D1]=go(t+1,z.p,z.b,z.job,z.lock);r+=z.prob*(z.r+R1);d+=z.prob*(z.d+D1);
    }
    if(r+lambda*d<best-1e-12){best=r+lambda*d;r0=r;d0=d;}
   }
   R+=prob*r0;D+=prob*d0;
  }
  return [R,D];
 }
 return go(0,init,budget,null,0);
}
function plan26(c,n,lambda){
 const slots=[{job:null,lock:0}];
 for(let lock=1;lock<=Math.max(...c.cool);lock++)slots.push({job:null,lock});
 for(let i=0;i<3;i++)for(let age=1;age<maxD(c.latency[i]);age++)slots.push({job:{i,age},lock:0});
 const sk=(j,l)=>j?"j"+j.i+":"+j.age:"l"+l,sz=slots.length,key=new Map(slots.map((s,i)=>[sk(s.job,s.lock),i]));
 const x=Array.from({length:8},(_,n)=>[0,1,2].map(i=>(n>>i)&1)), V=new Float64Array((n+1)*(B+1)*sz*8);
 const pos=(t,b,s,k)=>(((t*(B+1)+b)*sz+s)*8+k), W=Array.from({length:n},(_,t)=>weights(c,t));
 function tail(t,p,b,job,lock){
  const s=key.get(sk(job,lock));ck(s!==undefined&&b>=0&&b<=B,"tail index");
  const a=pos(t,b,s,0);
  return x.reduce((v,j,k)=>v+(j[0]?p[0]:1-p[0])*(j[1]?p[1]:1-p[1])*(j[2]?p[2]:1-p[2])*V[a+k],0);
 }
 const value=(t,p,b,job,lock,a)=>advance(c,p,b,job,lock,a,W[t]).reduce((s,z)=>s+z.prob*(z.r+lambda*z.d+tail(t+1,z.p,z.b,z.job,z.lock)),0);
 for(let t=n-1;t>=0;t--)for(let b=0;b<=B;b++)for(const [s,{job,lock}] of slots.entries()){
  if(job){const rem=maxD(c.latency[job.i])-job.age;if(rem>n-t||rem+b>B)continue;}
  const A=mask26(c,t,n,b,job,lock);
  for(let k=0;k<8;k++)V[pos(t,b,s,k)]=Math.min(...[0,1,2,3].filter(a=>A[a]).map(a=>value(t,x[k],b,job,lock,a)));
 }
 return {lower:(p,b)=>tail(0,p,b,null,0),policy(o){
  if(o.job||o.lock)return 0;
  let a=0,v=value(o.t,o.belief,o.balance,null,0,0);
  for(let i=1;i<=3;i++)if(o.mask[i]){const r=value(o.t,o.belief,o.balance,null,0,i);if(r<v-1e-12){a=i;v=r;}}
  return a;
 }};
}
function runQ026(){
 const tests=[],test=(x,f)=>{f();tests.push(x);};
 const small={...cases[0],latency:[[[1,.4],[2,.6]],[[1,.2],[3,.8]],[[2,1]]],windows:[[0,3,4],[0,3,2],[2,3,5]]};
 test("conditional hazards and refund match a direct hand calculation",()=>{
  const l=[[1,.2],[2,.3],[4,.5]];
  ck(hazard(l,0)===.2&&Math.abs(hazard(l,1)-.375)<1e-12&&hazard(l,2)===0&&hazard(l,3)===1,"hazard");
  const A=advance(small,[1,0,0],3,null,0,2,[1,1,1]);
  ck(A.length===2&&A[0].b===2&&A[0].d===1&&A[1].b===0&&A[1].job.age===1,"refund");
 });
 test("exact tree agrees with weighted simulation of a scheduled random duration",()=>{
  const c={...small,p:[0,0,0],stay:[1,1,1],sens:[1,1,1],fp:[0,0,0],eff:[1,1,1]},init=[1,0,0],P=o=>o.t===0?1:0;
  const a=solve26(c,3,0,init,5,P),r=[.2,.75].map(v=>sim25(c,Array.from({length:3},()=>Array(9).fill(.5).concat(v)),P,{initial:init,prior:init}));
  ck(Math.abs(a[0]-(.4*r[0].risk+.6*r[1].risk))<1e-12&&Math.abs(a[1]-(.4*r[0].downtime+.6*r[1].downtime))<1e-12,"mixture");
 });
 test("fully observed risk relaxation bounds exact result and becomes equal under perfect alerts",()=>{
  const p=[.23,.4,.32],l=.65;
  for(const c of [small,{...small,sens:[1,1,1],fp:[0,0,0]}]){
   const P=plan26(c,3,l),e=solve26(c,3,l,p,4),z=solve26(c,3,l,p,4,P.policy),v=e[0]+l*e[1];
   ck(P.lower(p,4)<=v+1e-10&&v<=z[0]+l*z[1]+1e-10,"bound");
   if(c!==small)ck(Math.abs(v-P.lower(p,4))<1e-10&&Math.abs(v-z[0]-l*z[1])<1e-10,"perfect information");
  }
 });
 const rows=[],matched=[],prices=[.4,1,1.7],seedSet=new Set();
 for(const [i,z] of cases.entries()){
  const c={...z,latency:i===3?[latency[1],latency[2],latency[0]]:latency};
  const robust={...c,latency:c.latency.map(l=>[[maxD(l),1]])};
  const T=["cal","dev"].flatMap((split,j)=>Array.from({length:36},(_,k)=>{
   const seed=(j?811100000:801100000)+i*21169+k*97;ck(!seedSet.has(seed),"seed");seedSet.add(seed);return {split,seed,U:tape25(seed)};
  }));
  function rate(name,p){
   const R=T.map(({split,seed,U})=>{const e=sim25(c,U,p);ck(e.downtime<=B,"cap");return {scene:c.id,split,seed,name,...e};});
   rows.push(...R);const A=R.filter(v=>v.split==="cal");
   return {name,r:avg(A.map(v=>v.risk)),d:avg(A.map(v=>v.downtime)),dev:R.filter(v=>v.split==="dev")};
  }
  const C=[rate("wait",none19),rate("fill",fill19),
   ...["expectation","robust"].flatMap(m=>[.4,.85,1.4,2].map(p=>rate(m+"_"+p,policy25(m,p)))),
   ...prices.map(p=>rate("max_plan_"+p,plan26(robust,H,p).policy))];
  for(const price of prices){
   const A=rate("dist_plan_"+price,plan26(c,H,price).policy);let best=null;
   for(const a of C)for(const b of C){
    if(a.d>A.d+1e-10||b.d<A.d-1e-10)continue;
    const w=b.d-a.d>1e-12?(A.d-a.d)/(b.d-a.d):0;
    if(w<0||w>1)continue;
    const r=(1-w)*a.r+w*b.r;
    if(!best||r<best.r)best={a,b,w,r,d:(1-w)*a.d+w*b.d};
   }
   if(!best){matched.push({scene:c.id,price,match:null});continue;}
   ck(Math.abs(best.d-A.d)<1e-10,"calibration");
   const diff=k=>avg(A.dev.map((x,j)=>{const a=best.a.dev[j],b=best.b.dev[j];ck(x.seed===a.seed&&x.seed===b.seed,"paired");return x[k]-(1-best.w)*a[k]-best.w*b[k];}));
   matched.push({scene:c.id,price,calD:A.d,match:[best.a.name,best.b.name,best.w],dRisk:diff("risk"),dDown:diff("downtime"),dRefund:diff("refunds")});
  }
 }
 return {tests,rows,matched,prices};
}
console.log(JSON.stringify(runQ026()));
