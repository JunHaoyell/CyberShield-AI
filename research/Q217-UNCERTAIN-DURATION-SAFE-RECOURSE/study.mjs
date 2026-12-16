import {readFileSync} from 'node:fs';
function study(input){
let checks=0;const out=[];
const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error([a,b]);checks++;};
for(const prior of input.filter(x=>x.mix==="mixed")){
 const T=100,W=20,B=5,J=Array(T).fill(null);
 for(const x of prior.J)J[x.t]={...x,uncertain:x.d===2};
 const prune=(t,p)=>p.filter(x=>x>=t-W+1);
 const can=(t,k,p,q)=>k>=q&&t+q<=T&&[...p,...Array.from({length:q},(_,j)=>t+j)].every((v,i,u)=>i<2||v-u[i-2]>=W);
 function solve(prob){
   const cache=new Map();
   function f(t,k,h){
    if(t>=T||k===0)return [0,false];
    h=prune(t,h);const key=[t,k,...h].join(':');if(cache.has(key))return cache.get(key);
    const skip=f(t+1,k,h)[0],a=J[t];let use=-Infinity;
    if(a&&can(t,k,h,a.d)){
      const q=a.uncertain?prob:1;
      const v1=q?f(t+1,k-1,[...h,t].slice(-2))[0]:0;
      const v2=q<1?f(t+2,k-2,[...h,t,t+1].slice(-2))[0]:0;
      use=a.g+q*v1+(1-q)*v2;
    }
    const ans=use>skip+1e-12?[use,true]:[skip,false];
    cache.set(key,ans);return ans;
   }
   const value=f(0,B,[])[0];return {value,choose:(t,k,h)=>f(t,k,h)[1],states:cache.size};
 }
 function paths(fn,pr){
  const branches=[];
  function run(t,k,history,actions,reward,prob){
   while(t<T&&(!J[t]||!fn(t,k,prune(t,history).slice(-2))))t++;
   if(t>=T){
    eq(history.length<=B?1:0,1);
    for(let i=0;i+W<=T;i++)eq(history.filter(x=>x>=i&&x<i+W).length<=2?1:0,1);
    branches.push({history,actions,reward,prob});return;
   }
   const a=J[t]; if(!can(t,k,prune(t,history).slice(-2),a.d))throw Error('unsafe action');
   for(const [d,m] of a.uncertain?[[1,pr],[2,1-pr]]:[[1,1]])if(m>0)
     run(t+d,k-d,history.concat(Array.from({length:d},(_,j)=>t+j)),actions.concat(t),reward+a.g,prob*m);
  }
  run(0,B,[],[],0,1);
  eq(branches.reduce((s,x)=>s+x.prob,0),1);
  return {v:branches.reduce((s,x)=>s+x.prob*x.reward,0),meanDown:branches.reduce((s,x)=>s+x.prob*x.history.length,0),worstDown:Math.max(...branches.map(x=>x.history.length)),n:branches.length,branches};
 }
 const pessimistic=solve(0),full=paths(pessimistic.choose,0),fixed=new Set(full.branches[0].actions);
 eq(full.v,pessimistic.value);eq(full.v,prior.full[prior.max].v);
 const proxyP=[.2,.4,.6,.8], proxy=proxyP.map(solve);
 for(const prob of [.25,.5,.75]){
  const a=solve(prob),opt=paths(a.choose,prob),worstRoll=paths(pessimistic.choose,prob),staticPlan=paths(t=>fixed.has(t),prob);
  eq(opt.v,a.value);eq(staticPlan.v,full.v);
  if(opt.v+1e-8<Math.max(worstRoll.v,staticPlan.v))throw Error('admissible competitor');
  const candidates=proxy.map((x,i)=>({p:proxyP[i],...paths(x.choose,prob)}));
  const strong=[{p:0,...worstRoll},{p:-1,...staticPlan},...candidates].reduce((x,y)=>x.v>=y.v?x:y);
  if(opt.v+1e-8<strong.v)throw Error('proxy admissible bound');
  out.push({phase:prior.phase,period:prior.period,peak:prior.peak,prob,staticPlan,worstRoll,opt,
    value:opt.v-staticPlan.v,candidates:candidates.map(q=>({p:q.p,v:q.v,meanDown:q.meanDown,worstDown:q.worstDown,n:q.n})),strongP:strong.p,strongV:strong.v,strongDown:strong.meanDown,strongGap:opt.v-strong.v,downtimeGap:opt.meanDown-strong.meanDown});
 }
}
const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b),slim=x=>({phase:x.phase,period:x.period,peak:x.peak,prob:x.prob,value:x.value,strongGap:x.strongGap,downtimeGap:x.downtimeGap,opt:x.opt.v,roll:x.worstRoll.v,fixed:x.staticPlan.v,actual:[x.opt.meanDown,x.worstRoll.meanDown,x.staticPlan.meanDown],strongP:x.strongP,strongV:x.strongV,strongDown:x.strongDown});
return {out,summary:{n:out.length,checks,controls:out.length/3,maxFixed:slim(max("value")),maxStrong:slim(max("strongGap")),
over:out.filter(x=>x.strongGap>=1-1e-9).length,matched:out.filter(x=>Math.abs(x.downtimeGap)<=.2+1e-9).length,matchedOver:out.filter(x=>Math.abs(x.downtimeGap)<=.2+1e-9&&x.strongGap>=1-1e-9).length}};
}
const rows=Array.from({length:9},(_,i)=>JSON.parse(readFileSync(new URL('../Q216-VARIABLE-DURATION-ROLLING/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();console.log(JSON.stringify(study(rows)));
