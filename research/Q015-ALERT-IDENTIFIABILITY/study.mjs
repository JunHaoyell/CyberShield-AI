import {T,B,CFG,tape,posterior} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const check=(p,m)=>{if(!p)throw Error(m);};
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


const must=(p,m)=>{if(!p)throw Error(m)}, sum=a=>a.reduce((x,y)=>x+y,0), H=8, N=256;
const modes=["nominal","sensor","transition","efficiency"];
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
function runQ015(){
 const cases=[],rows=[],tests=[],seeds=new Set();
 const test=(s,fn)=>{fn();tests.push(s);};
 test("forward likelihood agrees with exhaustive hidden path sum (short case)",()=>{
  const c=CFG[0],i=0,h=4,X=dist(c,i,h,1);
  for(let y=0;y<1<<h;y++){
   let e=0;
   for(let x=0;x<1<<h;x+=2){let z=1;
    for(let t=0;t<h;t++){
     z*=emit(c,i,(x>>t)&1,(y>>t)&1);
     if(t+1<h)z*=transition(c,i,(x>>t)&1,(x>>(t+1))&1,t===2);
    }
    e+=z;
   }
   must(Math.abs(e-X[y])<1e-13,"hidden path disagreement");
  }
 });
 test("no action makes efficiency exactly invisible for either service",()=>{
  for(const c of CFG)for(let i=0;i<2;i++)must(JSON.stringify(dist(c,i,H,0))===JSON.stringify(dist(variant(c,"efficiency"),i,H,0)),"efficiency changed wait history");
 });
 test("hand conditional recovery transition and first alert marginal",()=>{
  const n=CFG[0], a=transition(n,0,1,1,true);
  must(Math.abs(a-(.9*.035+.1*.87))<1e-13,"repair event order");
  const w=dist(n,0,H,1);
  must(Math.abs(sum(w.filter((_,j)=>j%2===1))-n.fp[0])<1e-13,"initial state");
 });
 test("schedule changes only the selected service and only after action",()=>{
  const c=CFG[0],x=dist(c,0,H,1),z=dist(c,0,H,0);
  must(JSON.stringify(x)!==JSON.stringify(z),"selected service unchanged");
  must(JSON.stringify(dist(c,1,H,1))===JSON.stringify(dist(c,1,H,0)),"cross-service leak");
  for(let j=0;j<8;j++)must(Math.abs(sum(x.filter((_,k)=>k%8===j))-sum(z.filter((_,k)=>k%8===j)))<1e-13,"pre-action causal margin");
 });
 const schedules=[0,1,2];
 for(const [ci,n] of CFG.entries())for(const a of schedules){
  const P=modes.map(m=>[0,1].map(i=>dist(variant(n,m),i,H,a)));
  must(P.flat().every(p=>Math.abs(sum(p)-1)<1e-12&&p.every(x=>x>=0)),"law invalid");
  const expected=a?n.dur[a-1]:0;
  const local=[];
  for(const [mi,mode] of modes.entries())for(let k=0;k<N;k++){
   const seed=415200000+ci*500003+a*130003+mi*21169+k*43;
   must(!seeds.has(seed),"duplicate synthetic tape");seeds.add(seed);
   let code=[0,0];
   const e=episodeSplit(variant(n,mode),n,tape(seed,H),(o)=>{for(let i=0;i<2;i++)code[i]|=o.alerts[i]<<o.t;return o.t===2?a:0;});
   must(e.downtime===expected&&e.downtime<=B,"schedule cap");
   const R={fixture:n.id,schedule:a,mode,seed,alert0:code[0],alert1:code[1],downtime:e.downtime};
   rows.push(R);local.push(R);
  }
  for(let u=0;u<modes.length;u++)for(let v=u+1;v<modes.length;v++){
   let tv=0,af=0;
   for(let x=0;x<1<<H;x++)for(let y=0;y<1<<H;y++){
    const l=P[u][0][x]*P[u][1][y],r=P[v][0][x]*P[v][1][y];
    tv+=Math.abs(l-r)/2;af+=Math.sqrt(l*r);
   }
   const ll=(m,x,y)=>P[m][0][x]*P[m][1][y];
   let hits=0;
   for(const q of local){
    if(q.mode!==modes[u]&&q.mode!==modes[v])continue;
    const d=ll(u,q.alert0,q.alert1)-ll(v,q.alert0,q.alert1);
    hits+=d===0?.5: +(q.mode===(d>0?modes[u]:modes[v]));
   }
   must(tv>=0&&tv<=1+1e-12&&af>0&&af<=1+1e-12,"distance invalid");
   cases.push({fixture:n.id,schedule:a,left:modes[u],right:modes[v],tv,balancedOptimalAccuracy:(1+tv)/2,affinity:af,simAccuracy:hits/(2*N),scheduledDowntime:expected});
  }
 }
 return {H,N,modes,tests,cases,rows};
}
console.log(JSON.stringify(runQ015()));
