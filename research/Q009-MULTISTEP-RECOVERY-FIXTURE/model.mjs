const T=100,B=5;
const CFG=[
 {id:"balanced",p:[.035,.049],stay:[.87,.80],w:[1,1],dur:[1,2],cool:[4,4],eff:[.9,.88],sens:[.79,.78],fp:[.20,.21]},
 {id:"weighted",p:[.032,.048],stay:[.89,.83],w:[1,1.7],dur:[1,2],cool:[5,3],eff:[.87,.91],sens:[.82,.76],fp:[.16,.25]},
 {id:"persistent_long",p:[.025,.042],stay:[.93,.89],w:[1.2,1],dur:[2,2],cool:[5,6],eff:[.93,.83],sens:[.72,.69],fp:[.24,.25]},
 {id:"noisy",p:[.040,.052],stay:[.84,.79],w:[1,1.35],dur:[1,2],cool:[3,3],eff:[.88,.88],sens:[.61,.58],fp:[.34,.37]}
];
const check=(x,m)=>{if(!x)throw Error(m);};
function uniform(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};
}
function tape(seed,n=T){
 const u=uniform(seed);
 return Array.from({length:n},()=>Array.from({length:6},()=>u()));
}
function posterior(prior,alert,sens,fp){
 const p=prior*(alert?sens:1-sens),q=(1-prior)*(alert?fp:1-fp);
 return p+q>0?p/(p+q):prior;
}
function episode(c,U,policy,{budget=B,initial=[0,0],prior=[0,0],trace=false}={}){
 check(Number.isInteger(budget)&&budget>=0&&budget<=B,"supported budget");
 check(U.length<=T&&U.length>0&&Array.isArray(initial)&&initial.length===2&&initial.every(x=>x===0||x===1),"supported horizon and initial state");
 check(["p","stay","eff","sens","fp"].every(k=>c[k]?.length===2&&c[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"model probabilities");
 check(c.dur?.length===2&&c.dur.every(x=>Number.isInteger(x)&&x>0)&&c.cool?.length===2&&c.cool.every(x=>Number.isInteger(x)&&x>=0),"duration/cooldown");
 let x=initial.slice(),b=prior.slice(),downLeft=0,lock=0,balance=budget,risk=0,spent=0,actions=[0,0,0];
 const hist=[];
 for(let t=0;t<U.length;t++){
   const u=U[t];
   const alerts=x.map((v,i)=>+(u[i]<(v?c.sens[i]:c.fp[i])));
   const belief=b.map((p,i)=>posterior(p,alerts[i],c.sens[i],c.fp[i]));
   const mask=[true,...c.dur.map(d=>lock===0&&balance>=d&&U.length-t>=d)];
   const obs={t,ticksLeft:U.length-t,alerts:alerts.slice(),belief:belief.slice(),balance,lock,downLeft,mask:mask.slice()};
   const a=policy(obs,c);
   check(Number.isInteger(a)&&a>=0&&a<=2&&mask[a],"illegal action");
   actions[a]++;
   if(a){
     const j=a-1,d=c.dur[j];
     balance-=d;downLeft=d;lock=d+c.cool[j];
     if(u[2+j]<c.eff[j])x[j]=0;
     belief[j]*=1-c.eff[j];
   }
   const oneRisk=x[0]*c.w[0]+x[1]*c.w[1], oneDowntime=+(downLeft>0);
   risk+=oneRisk;spent+=oneDowntime;
   if(trace)hist.push({t,a,alerts,balance,risk:oneRisk,down:oneDowntime,available:mask,lock});
   downLeft=Math.max(0,downLeft-1);lock=Math.max(0,lock-1);
   b=belief.map((p,i)=>p*c.stay[i]+(1-p)*c.p[i]);
   x=x.map((v,i)=>+(u[4+i]<(v?c.stay[i]:c.p[i])));
   check(spent<=budget&&downLeft<=lock&&balance>=0&&spent+downLeft===budget-balance,"reserve/conservation");
 }
 check(downLeft===0&&spent===budget-balance,"end accounting");
 return {risk,downtime:spent,actions,...(trace?{hist}:{})};
}
const none=()=>0;
function immediate(th){
 return (o,c)=>{
   let top=th,index=0;
   for(let i=0;i<2;i++)if(o.mask[i+1]){
     const gain=o.belief[i]*c.eff[i]*c.w[i]/c.dur[i];
     if(gain>=top){top=gain;index=i+1;}
   }
   return index;
 };
}
function persistence(th){
 return (o,c)=>{
   let top=th,index=0;
   for(let i=0;i<2;i++)if(o.mask[i+1]){
     const a=c.stay[i]-c.p[i],span=Math.min(o.ticksLeft,c.dur[i]+c.cool[i]+1);
     let sum=0,term=1;
     for(let k=0;k<span;k++){sum+=term;term*=a;}
     const gain=o.belief[i]*c.eff[i]*c.w[i]*sum/(c.dur[i]+.35*c.cool[i]);
     if(gain>=top){top=gain;index=i+1;}
   }
   return index;
 };
}
function run(){
 const tests=[],test=(name,f)=>{f();tests.push(name);};
 const u=(n,v=.5)=>Array.from({length:n},()=>Array(6).fill(v));
 const c={id:"fixture",p:[0,0],stay:[1,1],w:[1,2],dur:[1,2],cool:[2,1],eff:[1,1],sens:[1,1],fp:[0,0]};
 test("zero risk and zero downtime",()=>{const a=episode(c,u(6),none);check(a.risk===0&&a.downtime===0,"zero");});
 test("action changes future weighted risk",()=>{
   const a=episode(c,u(6),none,{initial:[1,1]}),z=episode(c,u(6),o=>o.t===0?2:0,{initial:[1,1]});
   check(a.risk===18&&z.risk===6&&z.downtime===2,"hand total");
 });
 test("reserve, cooldown and end mask",()=>{
   const a=episode(c,u(6),o=>o.t===0?2:o.t===3?1:0,{initial:[1,1],trace:true});
   check(a.downtime===3&&a.risk===3&&a.hist[1].available[1]===false&&a.hist[2].available[1]===false&&a.hist[3].available[1]===true,"hand cooldown");
   check(a.hist[5].available[2]===false,"censoring refused");
 });
 test("zero budget forbids recoveries",()=>{const a=episode(c,u(6),immediate(0),{budget:0});check(a.actions[0]===6&&a.downtime===0,"zero cap");});
 test("invalid model probability rejected",()=>{let hit=false;try{episode({...c,sens:[1,1.01]},u(6),none);}catch(e){hit=e.message==="model probabilities";}check(hit,"probability");});
 test("invalid action rejected",()=>{let hit=false;try{episode(c,u(6),()=>2,{budget:1});}catch(e){hit=e.message==="illegal action";}check(hit,"censor");});
 test("Bayes limiting cases and manual calculation",()=>{
   check(posterior(.3,1,1,0)===1&&posterior(.3,0,1,0)===0,"perfect");
   check(Math.abs(posterior(.3,1,.5,.5)-.3)<1e-12,"noise");
   check(Math.abs(posterior(.25,1,.9,.2)-.6)<1e-12,"manual Bayes");
 });
 test("public observations exclude truth and future",()=>{
   const source=tape(9300001),cut=19, changed=source.map((r,i)=>i<cut?r:r.map(v=>1-v)),obs=[];
   const x=episode(CFG[0],source,(o,c)=>{obs.push(Object.keys(o));check(!("x" in o)&&!("tape" in o),"oracle");return immediate(.3)(o,c);},{trace:true});
   const y=episode(CFG[0],changed,immediate(.3),{trace:true});
   check(JSON.stringify(x.hist.slice(0,cut))===JSON.stringify(y.hist.slice(0,cut))&&obs.length===T,"future");
 });
 test("different tape keys and deterministic reset",()=>{
   const x=tape(9300001),y=tape(9300002);check(JSON.stringify(x)!==JSON.stringify(y),"key");
   check(JSON.stringify(episode(CFG[1],x,persistence(.35)))===JSON.stringify(episode(CFG[1],x,persistence(.35))),"reset");
 });
 const policies=[["no_recovery",none],["immediate_0.24",immediate(.24)],["immediate_0.48",immediate(.48)],["persistence_0.28",persistence(.28)],["persistence_0.48",persistence(.48)]];
 const results=[];
 for(let i=0;i<CFG.length;i++)for(let j=0;j<64;j++){
   const seed=9300001+i*30011+j*59,U=tape(seed);
   for(const [policy,p] of policies)results.push({scenario:CFG[i].id,seed,policy,...episode(CFG[i],U,p)});
 }
 const summaries=CFG.flatMap(c=>policies.map(([p])=>{
   const a=results.filter(x=>x.scenario===c.id&&x.policy===p);
   check(a.every(x=>x.downtime<=B),"sample cap");
   return {scenario:c.id,policy:p,risk:a.reduce((s,x)=>s+x.risk,0)/a.length,downtime:a.reduce((s,x)=>s+x.downtime,0)/a.length,violations:0};
 }));
 return {T,B,CFG,tests,results,summaries};
}
export { T,B,CFG,tape,uniform,posterior,episode,none,immediate,persistence,run };
