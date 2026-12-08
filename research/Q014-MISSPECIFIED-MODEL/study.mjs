import {T,B,CFG,tape,posterior,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const EPS=1e-10, ck=(p,m)=>{if(!p)throw Error(m)}, mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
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

function perturb(c,sensor,process){
 const clip=x=>Math.min(.99,Math.max(.01,x));
 return {...c,sens:c.sens.map(x=>clip(x-.13*sensor)),fp:c.fp.map(x=>clip(x+.09*sensor)),p:c.p.map(x=>clip(x+.017*process)),stay:c.stay.map(x=>clip(x+.045*process)),eff:c.eff.map(x=>clip(x-.22*process))};
}
function runQ014(){
 const tests=[],test=(name,fn)=>{fn();tests.push(name);};
 test("known-model byte equality on 16 full tapes",()=>{
  for(const [i,c] of CFG.entries())for(let j=0;j<4;j++){
   const u=tape(375100000+i*2017+j*43);
   ck(JSON.stringify(episode(c,u,immediate(.24),{trace:true}))===JSON.stringify(episodeSplit(c,c,u,immediate(.24),{trace:true})),"trajectory differs");
  }
 });
 test("truth not exposed; generated alert can differ; nominal belief calculation",()=>{
  const n=CFG[0],u=[[.25,.25,.5,.5,.5,.5]], seen=[];
  for(const c of [n,perturb(n,1,1)])episodeSplit(c,n,u,(o,p)=>{
   ck(p===n&&!('truth' in o)&&!('x' in o)&&!('tape' in o),"leak");
   ck(o.belief.every((v,i)=>v===posterior(.4,o.alerts[i],n.sens[i],n.fp[i])),"filter");
   seen.push(o.alerts);return 0;
  },{prior:[.4,.4]});
  ck(JSON.stringify(seen[0])!==JSON.stringify(seen[1]),"sensor split not exercised");
 });
 test("public cost mismatch rejected before decision",()=>{
  let good=false;try{episodeSplit({...CFG[0],dur:[2,2]},CFG[0],tape(375199001),none);}catch(e){good=e.message==="public physical fields differ";}ck(good,"cost validation");
 });
 test("short-horizon mask and zero budget persist under misspecification",()=>{
  const n=CFG[0], c=perturb(n,1,1);
  ck(episodeSplit(c,n,tape(375199002,1),o=>{ck(!o.mask[2],"terminal");return 1;}).downtime===1,"cost");
  ck(episodeSplit(c,n,tape(375199003),immediate(0),{budget:0}).downtime===0,"zero");
 });
 const regimes=[[0,0],[1,0],[0,1],[1,1]], nPer=48, prices=[.25,.65,1.1], rows=[], calibration=[], summaries=[];
 const allKeys=new Set();
 for(const [i,n] of CFG.entries()){
  const plans=prices.map(p=>["nominal_"+p,plan(n,p).policy(2)]);
  const conservative=perturb(n,.5,.5);
  const candidates=prices.map(p=>["shift_"+p,plan(conservative,p).policy(2)]);
  const groups=regimes.map(([a,b],j)=>{
   const ks=base=>Array.from({length:nPer},(_,k)=>{const x=base+i*19121+j*2003+k*37;ck(!allKeys.has(x),"overlap");allKeys.add(x);return x;});
   return {j,c:perturb(n,a,b),cal:ks(375400000),dev:ks(378100000)};
  });
  const base=[...rules,...plans];
  const score=([name,policy],split)=>{const ds=groups.flatMap(g=>g[split].map(seed=>{
   const m=episodeSplit(g.c,n,tape(seed),policy);
   ck(m.downtime<=B,"hard cap"); return {fixture:n.id,regime:g.j,split,seed,policy:name,risk:m.risk,downtime:m.downtime};
  }));rows.push(...ds);return {name,ds,r:mean(ds.map(z=>z.risk)),d:mean(ds.map(z=>z.downtime))};};
  const C=base.map(p=>score(p,"cal")),D=base.map(p=>score(p,"dev"));
  for(const p of candidates){
   const u=score(p,"cal"),v=score(p,"dev");
   let best=null;
   for(const [a,A] of C.entries())for(const [b,B] of C.entries()){
    if(A.d>u.d+EPS||B.d<u.d-EPS)continue;
    const w=B.d-A.d>EPS?(u.d-A.d)/(B.d-A.d):0;
    if(w<-EPS||w>1+EPS)continue;
    const R=A.r*(1-w)+B.r*w;
    if(!best||R<best.r)best={a,b,w,r:R,d:A.d*(1-w)+B.d*w};
   }
   if(best)ck(Math.abs(best.d-u.d)<EPS,"pooled match");
   calibration.push({fixture:n.id,candidate:u.name,calRisk:u.r,calDowntime:u.d,match:best&&{...best,a:C[best.a].name,b:C[best.b].name}});
   if(!best)continue;
   const dr=v.ds.map((z,k)=>({j:z.regime,r:z.risk-(1-best.w)*D[best.a].ds[k].risk-best.w*D[best.b].ds[k].risk,d:z.downtime-(1-best.w)*D[best.a].ds[k].downtime-best.w*D[best.b].ds[k].downtime}));
   for(const j of [-1,0,1,2,3]){const q=dr.filter(z=>j<0||z.j===j);summaries.push({fixture:n.id,policy:u.name,regime:j,n:q.length,dRisk:mean(q.map(z=>z.r)),dDowntime:mean(q.map(z=>z.d))});}
  }
 }
 return {tests,regimes,nPer,calibration,summaries,rows};
}
console.log(JSON.stringify(runQ014()));
