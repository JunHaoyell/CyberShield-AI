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
function runQ020(){
 const checks=[],test=(s,f)=>{f();checks.push(s);};
 const C={...cases[0],windows:[[1,4,2],[2,4,4],[0,2,3]]};
 test("deterministic event order agrees with complete simulation",()=>{
  const c={...C,p:[0,0,0],stay:[1,1,1],eff:[1,1,1],sens:[1,1,1],fp:[0,0,0]},x=[1,1,1],P=o=>o.t===0?2:0;
  const [r,d]=exact(c,4,0,x,B,P),e=episode19(c,Array.from({length:4},()=>Array(9).fill(.5)),P,{initial:x,prior:x});
  ck(Math.abs(r-e.risk)<1e-10&&d===e.downtime,"complete simulation");
 });
 test("one-step recovery under perfect observations matches hand sum",()=>{
  const c={...C,sens:[1,1,1],fp:[0,0,0]},x=[.2,.4,.5],lambda=.15,w=weights(c,0);
  const val=x.reduce((s,p,i)=>s+p*w[i],0)-x[0]*Math.max(0,w[0]*c.eff[0]-lambda);
  const [r,d]=exact(c,1,lambda,x,B);ck(Math.abs(r+lambda*d-val)<1e-10,"one-step");
 });
 test("reserve without opportunity penalty agrees with direct benefit calculation",()=>{
  const c=cases[1],F=reserving(c,H,1.3,0);
  for(let t=0;t<H;t++){
   const o={t,remaining:H-t,balance:B,belief:[.45,.6,.28],weights:weights(c,t),mask:allowed(c,t,H,B,null,0)};
   let v=0,k=0;for(let i=0;i<3;i++)if(o.mask[i+1]){const p=potential(o,c,i,true)-1.3*c.dur[i];if(p>v){v=p;k=i+1;}}
   ck(F(o)===k,"cached gain");
  }
 });
 const diagnostic=[.1,.5,1].map(lambda=>{
  const n=4,x=[.36,.4,.42],f=exact(C,n,lambda,x,2),r=exact(C,n,lambda,x,2,reserving(C,n,lambda,1));
  const gap=(r[0]+lambda*r[1])-(f[0]+lambda*f[1]);ck(gap>=-1e-10&&f[1]<=2+1e-10&&r[1]<=2+1e-10,"exact optimum");
  return {lambda,exactRisk:f[0],exactDown:f[1],reserveRisk:r[0],reserveDown:r[1],penalizedGap:gap};
 });
 const baselines=[["wait",none19],["fill",fill19],...["instant","current_weight","window"].flatMap((kind,i)=>(i?[.65,1.35,2.35]:[.32,.44,.65]).map(v=>[kind+"_"+v,greedy19(kind,v)]))];
 const rows=[],matched=[],keys=new Set();
 for(const [i,c] of cases.entries()){
  const tapes=["cal","dev"].flatMap((split,j)=>Array.from({length:48},(_,k)=>{
   const seed=(j?671100000:661100000)+i*20347+k*97;ck(!keys.has(seed),"seeds");keys.add(seed);return {split,seed,U:tape19(seed)};
  }));
  const rate=([name,f])=>{
   const A=tapes.map(({seed,split,U})=>{const e=episode19(c,U,f);ck(e.downtime<=B&&e.starts===e.finished,"cap");return {scene:c.id,split,seed,name,...e};});
   rows.push(...A);
   const v=A.filter(x=>x.split==="cal");
   return {name,cd:mean(v.map(x=>x.downtime)),cr:mean(v.map(x=>x.risk)),dev:A.filter(x=>x.split==="dev")};
  };
  const R=baselines.map(rate);
  for(const price of [.65,1.35,2.35])for(const strength of [.6,1]){
   const M=rate(["reserve_"+price+"_"+strength,reserving(c,H,price,strength)]);let P=null;
   for(const a of R)for(const b of R){
    if(a.cd>M.cd+1e-12||b.cd<M.cd-1e-12)continue;
    const w=b.cd-a.cd>1e-12?(M.cd-a.cd)/(b.cd-a.cd):0;
    if(w<0||w>1)continue;
    const r=(1-w)*a.cr+w*b.cr;
    if(!P||r<P.r)P={a,b,w,r,d:(1-w)*a.cd+w*b.cd};
   }
   if(!P){matched.push({scene:c.id,name:M.name,match:null});continue;}
   ck(Math.abs(P.d-M.cd)<1e-10,"mean match");
   const diff=k=>mean(M.dev.map((r,j)=>r[k]-(1-P.w)*P.a.dev[j][k]-P.w*P.b.dev[j][k]));
   matched.push({scene:c.id,name:M.name,match:[P.a.name,P.b.name,P.w],calDown:M.cd,calRisk:M.cr,dRisk:diff("risk"),dDown:diff("downtime")});
  }
 }
 return {checks,diagnostic,rows,matched,H,B};
}
console.log(JSON.stringify(runQ020()));
