import {T,B,CFG,tape,uniform,posterior,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const H=8,EPS=1e-10, ck=(p,m)=>{if(!p)throw Error(m)},mean=x=>x.reduce((a,b)=>a+b,0)/x.length,check=ck;
function episodeSplit(c,nom,U,policy,{budget=B,initial=[0,0],prior=[0,0],trace=false}={}){
 check(Number.isInteger(budget)&&budget>=0&&budget<=B,"supported budget");
 check(U.length<=T&&U.length>0&&Array.isArray(initial)&&initial.length===2&&initial.every(x=>x===0||x===1),"supported horizon and initial state");
 check(["p","stay","eff","sens","fp"].every(k=>c[k]?.length===2&&c[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"model probabilities");
 check(c.dur?.length===2&&c.dur.every(x=>Number.isInteger(x)&&x>0)&&c.cool?.length===2&&c.cool.every(x=>Number.isInteger(x)&&x>=0),"duration/cooldown");
 check(["p","stay","eff","sens","fp"].every(k=>nom[k]?.length===2&&nom[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"nominal probabilities");
 check(["dur","cool","w"].every(k=>c[k].every((v,j)=>v===nom[k][j])),"public physical fields differ");
 let x=initial.slice(),b=prior.slice(),downLeft=0,lock=0,balance=budget,risk=0,spent=0,actions=[0,0,0];
 const hist=[];
 for(let t=0;t<U.length;t++){
   const u=U[t];
   const alerts=x.map((v,i)=>+(u[i]<(v?c.sens[i]:c.fp[i])));
   const belief=b.map((p,i)=>posterior(p,alerts[i],nom.sens[i],nom.fp[i]));
   const mask=[true,...c.dur.map(d=>lock===0&&balance>=d&&U.length-t>=d)];
   const obs={t,ticksLeft:U.length-t,alerts:alerts.slice(),belief:belief.slice(),balance,lock,downLeft,mask:mask.slice()};
   const a=policy(obs,nom);
   check(Number.isInteger(a)&&a>=0&&a<=2&&mask[a],"illegal action");
   actions[a]++;
   if(a){
     const j=a-1,d=c.dur[j];
     balance-=d;downLeft=d;lock=d+c.cool[j];
     if(u[2+j]<c.eff[j])x[j]=0;
     belief[j]*=1-nom.eff[j];
   }
   const oneRisk=x[0]*c.w[0]+x[1]*c.w[1], oneDowntime=+(downLeft>0);
   risk+=oneRisk;spent+=oneDowntime;
   if(trace)hist.push({t,a,alerts,balance,risk:oneRisk,down:oneDowntime,available:mask,lock});
   downLeft=Math.max(0,downLeft-1);lock=Math.max(0,lock-1);
   b=belief.map((p,i)=>p*nom.stay[i]+(1-p)*nom.p[i]);
   x=x.map((v,i)=>+(u[4+i]<(v?c.stay[i]:c.p[i])));
   check(spent<=budget&&downLeft<=lock&&balance>=0&&spent+downLeft===budget-balance,"reserve/conservation");
 }
 check(downLeft===0&&spent===budget-balance,"end accounting");
 return {risk,downtime:spent,actions,...(trace?{hist}:{})};
}


function mask(c,t,b,l,H){return [0,...[1,2].filter(a=>!l&&c.dur[a-1]<=b&&c.dur[a-1]<=H-t)];}
function forward(c,p,a){
 const q=p.slice();if(a)q[a-1]*=1-c.eff[a-1];
 return {r:q[0]*c.w[0]+q[1]*c.w[1],p:q.map((x,i)=>c.p[i]+(c.stay[i]-c.p[i])*x)};
}
function plan(c,lambda,H=T){
 const L=Math.max(...c.dur.map((d,i)=>d+c.cool[i]))+1,N=(H+1)*(B+1)*L*4;
 const V=new Float64Array(N),idx=(t,b,l,x)=>(((t*(B+1)+b)*L+l)<<2)+x;
 function ev(t,b,l,p){
  const [u,v]=p;
  return (1-u)*(1-v)*V[idx(t,b,l,0)]+u*(1-v)*V[idx(t,b,l,1)]+(1-u)*v*V[idx(t,b,l,2)]+u*v*V[idx(t,b,l,3)];
 }
 function transition(a,b,l){
  const d=a?c.dur[a-1]:0;return [d,b-d,a?d+c.cool[a-1]-1:Math.max(0,l-1)];
 }
 for(let t=H-1;t>=0;t--)for(let b=0;b<=B;b++)for(let l=0;l<L;l++)for(let x=0;x<4;x++){
   let best=Infinity;
   for(const a of mask(c,t,b,l,H)){
    const f=forward(c,[x&1,x>>1],a),[d,br,lr]=transition(a,b,l);
    best=Math.min(best,f.r+lambda*d+ev(t+1,br,lr,f.p));
   }
   V[idx(t,b,l,x)]=best;
 }
 function forecast(t,b,l,p,k){
   if(t===H)return 0;
   if(!k)return ev(t,b,l,p);
   const s=p.map((x,i)=>x*c.sens[i]+(1-x)*c.fp[i]);
   let z=0;
   for(let a=0;a<4;a++){
     const u=a&1,v=a>>1,px=(u?s[0]:1-s[0])*(v?s[1]:1-s[1]);
     if(px>0)z+=px*step(t,b,l,[posterior(p[0],u,c.sens[0],c.fp[0]),posterior(p[1],v,c.sens[1],c.fp[1])],k).value;
   }
   return z;
 }
 function step(t,b,l,p,k){
   let a=0,best=Infinity;
   for(const j of mask(c,t,b,l,H)){
     const f=forward(c,p,j),[d,br,lr]=transition(j,b,l);
     const z=f.r+lambda*d+forecast(t+1,br,lr,f.p,k-1);
     if(z<best-EPS){a=j;best=z;}
   }
   return {action:a,value:best};
 }
 return {bound:(t,b,l,p)=>ev(t,b,l,p),exact:(t,b,l,p)=>forecast(t,b,l,p,H-t),
   policy:k=>o=>{ck(mask(c,o.t,o.balance,o.lock,H).every(a=>o.mask[a]),"model / simulator mask");return step(o.t,o.balance,o.lock,o.belief,k).action;}};
}

function variant(c,mode){
 const clip=x=>Math.min(.99,Math.max(.01,x));
 if(mode==="sensor")return {...c,sens:c.sens.map(x=>clip(x-.13)),fp:c.fp.map(x=>clip(x+.09))};
 if(mode==="transition")return {...c,p:c.p.map(x=>clip(x+.017)),stay:c.stay.map(x=>clip(x+.045))};
 if(mode==="efficiency")return {...c,eff:c.eff.map(x=>clip(x-.22))};
 return c;
}
function transition(c,i,x,next,repair){
 const hi=x?(repair?c.p[i]*c.eff[i]+c.stay[i]*(1-c.eff[i]):c.stay[i]):c.p[i];
 return next?hi:1-hi;
}
function emit(c,i,x,y){const u=x?c.sens[i]:c.fp[i];return y?u:1-u;}
function dist(c,i,h,a){
 return Array.from({length:1<<h},(_,y)=>{
  let low=1,high=0;
  for(let t=0;t<h;t++){
   low*=emit(c,i,0,(y>>t)&1); high*=emit(c,i,1,(y>>t)&1);
   const r=a===i+1&&t===2;
   [low,high]=[low*transition(c,i,0,0,r)+high*transition(c,i,1,0,r),low*transition(c,i,0,1,r)+high*transition(c,i,1,1,r)];
  }
  return low+high;
 });
}

function filt(q,l0,l1,h){
 const p=h+(1-2*h)*q,z=(1-p)*l0+p*l1;
 return {p,z,q:p*l1/z};
}
function pred(p,l0,l1){return {p,z:(1-p)*l0+p*l1};}
function fromOdds(o){return 1/(1+Math.exp(-o));}

function opp(p){return (o,c)=>{
 let a=0,best=0;
 for(let i=0;i<2;i++)if(o.mask[i+1]){
  let h=0;for(let t=0;t<Math.min(10,o.ticksLeft);t++)h+=(c.stay[i]-c.p[i])**t;
  const score=o.belief[i]*c.eff[i]*c.w[i]*h-p*c.dur[i]*(.35+Math.min(2,o.ticksLeft/(20*(o.balance+.5))))-.08*c.cool[i];
  if(score>best){a=i+1;best=score;}
 }
 return a;
};}
const fill=(o,c)=>[1,2].filter(a=>o.mask[a]).sort((a,b)=>c.dur[a-1]-c.dur[b-1])[0]??0;
const rules=[["never",none],["fill",fill],["im24",immediate(.24)],["im48",immediate(.48)],
 ["persist28",persistence(.28)],["persist48",persistence(.48)],...[.2,.4,.7,1.1].map(x=>["opp_"+x,opp(x)])];


const HS=[0,.02,.15,.5], R=[["persistent",.02],["fast",.15],["iid",.5]], EP=20, pc=[.35,.85,1.35];
const methods=[["wait","wait",0],["fill_after_prefix","fill",0],["opportunity","opp",.7],
 ...["nominal","static","rolling","constant"].flatMap(m=>pc.map(p=>[m+"_"+p,m,p])),
 ...pc.map(p=>["mixture_"+p,"mix",p])];
function tracker(n){
 const probs=[n,variant(n,"sensor")].map(c=>[0,1].map(i=>dist(c,i,H,0)));
 let Q=HS.map(()=>.5),W=HS.map(()=>.25),history=[],c=.5;
 return function observe(Y){
  const [a,b]=probs.map(x=>x[0][Y[0]]*x[1][Y[1]]);
  const parts=Q.map((q,j)=>filt(q,a,b,HS[j]));
  const Z=parts.reduce((s,v,j)=>s+W[j]*v.z,0);
  Q=parts.map(v=>v.q);
  W=parts.map((v,j)=>W[j]*v.z/Z);
  const old=fromOdds(history.reduce((x,y)=>x+y,0));
  const p={nominal:0,static:filt(.5,a,b,0).q,rolling:filt(old,a,b,0).q,constant:filt(c,a,b,0).q,mix:Q.reduce((s,x,j)=>s+x*W[j],0)};
  c=p.constant;history.push(Math.log(b/a));if(history.length>8)history.shift();return p;
 };
}
function blended(n,q){
 const v=variant(n,"sensor");
 return {...n,sens:n.sens.map((x,i)=>x+(v.sens[i]-x)*q),fp:n.fp.map((x,i)=>x+(v.fp[i]-x)*q)};
}
function makeFactory(n){
 const cache=new Map();
 return ([name,m,price],observe)=>{
  let Y=[0,0],prev=[0,0],prior=[0,0],model,choose,q=null;
  return {q:()=>q, policy(o){
   if(o.t<H){for(let i=0;i<2;i++)Y[i]|=o.alerts[i]<<o.t;return 0;}
   if(o.t===H){
    const candidates=observe(Y);
    q=Math.max(0,Math.min(8,Math.round((candidates[m]??0)*8)))/8; model=blended(n,q);
    const key=price+"_"+q;
    if(!cache.has(key))cache.set(key,plan(model,price).policy(1));
    choose=m==="wait"?none:m==="fill"?fill:m==="opp"?opp(price):cache.get(key);
    for(let t=0;t<H;t++)prior=prior.map((b,i)=>{const s=posterior(b,(Y[i]>>t)&1,model.sens[i],model.fp[i]);return model.p[i]+(model.stay[i]-model.p[i])*s;});
   }
   prev=prior.map((b,i)=>posterior(b,o.alerts[i],model.sens[i],model.fp[i]));
   const a=choose({...o,belief:prev},model);
   if(a)prev[a-1]*=1-model.eff[a-1];
   prior=prev.map((v,i)=>model.p[i]+(model.stay[i]-model.p[i])*v);
   return a;
  }};
 };
}
function runQ017(){
 const tests=[],test=(name,fn)=>{fn();tests.push(name);};
 test("suffix after first active choice cannot change prefix or first choice",()=>{
  const n=CFG[0],U=tape(517719009),A=makeFactory(n);
  const o=A(["m","mix",.85],tracker(n)),p=A(["m","mix",.85],tracker(n));
  const x=episodeSplit(n,n,U,o.policy,{trace:true}),y=episodeSplit(n,n,U.map((r,t)=>t<=H?r:r.map(x=>1-x)),p.policy,{trace:true});
  ck(o.q()===p.q()&&JSON.stringify(x.hist.slice(0,H+1))===JSON.stringify(y.hist.slice(0,H+1)),"suffix");
 });
 test("known-model nominal replays posterior planning after passive prefix",()=>{
  const n=CFG[1],U=tape(517719011),P=plan(n,.85).policy(1);
  const o=makeFactory(n)(["n","nominal",.85],tracker(n));
  const b=episodeSplit(n,n,U,z=>z.t<H?0:P(z),{trace:true});
  ck(JSON.stringify(b)===JSON.stringify(episodeSplit(n,n,U,o.policy,{trace:true})),"nominal replay");
 });
 test("known public prefix plus fixed half prior reproduces likelihood odds",()=>{
  const n=CFG[3],obs=[237,18],T=tracker(n),v=T(obs),s=variant(n,"sensor");
  const n0=dist(n,0,H,0)[obs[0]]*dist(n,1,H,0)[obs[1]],n1=dist(s,0,H,0)[obs[0]]*dist(s,1,H,0)[obs[1]];
  ck(Math.abs(v.static-n1/(n0+n1))<1e-12&&Math.abs(v.mix-v.static)<1e-12,"known odds");
 });
 const data=[],keys=new Set(),calibration=[],comparisons=[];
 for(const [i,n] of CFG.entries()){
  const F=makeFactory(n),truths=[n,variant(n,"sensor")],tapes=[];
  for(const [j,[regime,h]] of R.entries())for(const [split,count,base] of [["cal",6,521000000],["dev",8,531000000]])for(let k=0;k<count;k++){
   const seed=base+i*249017+j*50639+k*1201;
   ck(!keys.has(seed),"duplicate sequence key");keys.add(seed);
   const rng=uniform(seed);let z=+(rng()<.5);
   const steps=Array.from({length:EP},(_,e)=>{
    if(e&&rng()<h)z=1-z;
    const key=seed+37*(e+1);
    ck(!keys.has(key),"duplicate tape key");keys.add(key);
    return {trueMode:z,key,U:tape(key)};
   });
   tapes.push({split,regime,seed,steps});
  }
  const scores=methods.map(M=>{
   const out=tapes.map(({split,regime,seed,steps})=>{
    const observe=tracker(n), results=steps.map(({trueMode,key,U})=>{
     const p=F(M,observe),r=episodeSplit(truths[trueMode],n,U,p.policy);
     ck(r.downtime<=B,"hard budget");return {key,trueMode,q:p.q(),risk:r.risk,down:r.downtime};
    });
    const row={fixture:n.id,split,regime,seed,policy:M[0],risk:mean(results.map(x=>x.risk)),down:mean(results.map(x=>x.down)),results};
    data.push(row);return row;
   });
   const cal=out.filter(r=>r.split==="cal"),dev=out.filter(r=>r.split==="dev");
   return {name:M[0],m:M[1],cal:mean(cal.map(r=>r.down)),calRisk:mean(cal.map(r=>r.risk)),dev};
  });
  const base=scores.filter(x=>x.m!=="mix");
  for(const cand of scores.filter(x=>x.m==="mix")){
   let best=null;
   for(const a of base)for(const b of base){
    if(a.cal>cand.cal+EPS||b.cal<cand.cal-EPS)continue;
    const w=b.cal-a.cal>EPS?(cand.cal-a.cal)/(b.cal-a.cal):0;
    if(w<0||w>1)continue;
    const risk=(1-w)*a.calRisk+w*b.calRisk;
    if(!best||risk<best.risk)best={a,b,w,risk,d:(1-w)*a.cal+w*b.cal};
   }
   if(!best){calibration.push({fixture:n.id,policy:cand.name,match:null});continue;}
   ck(Math.abs(best.d-cand.cal)<EPS,"not matched");
   calibration.push({fixture:n.id,policy:cand.name,calDowntime:cand.cal,match:{a:best.a.name,b:best.b.name,w:best.w,d:best.d}});
   const x=cand.dev.map((r,k)=>({regime:r.regime,seed:r.seed,dRisk:r.risk-(1-best.w)*best.a.dev[k].risk-best.w*best.b.dev[k].risk,dDown:r.down-(1-best.w)*best.a.dev[k].down-best.w*best.b.dev[k].down}));
   for(const regime of ["pooled",...R.map(v=>v[0])]){
    const a=regime==="pooled"?x:x.filter(v=>v.regime===regime);
    comparisons.push({fixture:n.id,policy:cand.name,regime,n:a.length,dRisk:mean(a.map(v=>v.dRisk)),dDown:mean(a.map(v=>v.dDown))});
   }
  }
 }
 return {tests,data,calibration,comparisons,episodes:data.length*EP,EP,pc,regimes:R};
}
console.log(JSON.stringify(runQ017()));
