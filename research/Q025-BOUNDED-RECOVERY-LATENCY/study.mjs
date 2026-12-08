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
function runQ025(){
 const tests=[],test=(n,f)=>{f();tests.push(n);},fixture={...cases[0],latency,p:[0,0,0],stay:[1,1,1],sens:[1,1,1],fp:[0,0,0],eff:[1,1,1],base:[1,1,1],cool:[1,1,1]};
 const init=[1,1,1],u=(h,x)=>Array.from({length:h},()=>[.5,.5,.5,.5,.5,.5,.5,.5,.5,x]);
 test("short job refunds the unused capacity before cooldown expires",()=>{
  const r=sim25(fixture,u(8,.1),o=>o.t===0?2:o.t===2?3:0,{initial:init,prior:init,trace:true});
  ck(r.refunds===4&&r.downtime===3&&r.log[0].r===2&&r.log[0].b===4&&r.log[1].mask.slice(1).every(x=>!x)&&r.log[3].completed===3,"short");
 });
 test("long job reserves full duration and public history hides its draw",()=>{
  const snapshots=[];
  for(const x of [.1,.9])sim25(fixture,u(8,x),o=>{if(o.t===0)snapshots.push(JSON.stringify(o));if(o.job)ck(!("actual" in o.job),"duration leaked");return o.t===0?2:0;},{trace:true});
  ck(snapshots[0]===snapshots[1],"leak before choice");
  const r=sim25(fixture,u(8,.9),o=>o.t===0?2:0,{initial:init,prior:init,trace:true});
  ck(r.refunds===0&&r.downtime===3&&r.log[0].r===3&&r.log[1].r===3&&r.log[2].r===2,"long");
 });
 test("worst-case reservation rejects fitting only the mean or the drawn duration",()=>{
  const P=o=>{ck(!o.mask[1]&&!o.mask[2]&&!o.mask[3],"unsafe admission");return 0;};
  ck(sim25(fixture,u(8,.1),P,{budget:1}).downtime===0,"budget");
  ck(sim25(fixture,u(1,.1),P).downtime===0,"deadline");
 });
 test("deterministic law reproduces Q019 physical trajectories",()=>{
  for(const [i,c] of cases.entries())for(let j=0;j<6;j++){
   const T=tape19(784160013+i*2017+j*193),L={...c,latency:c.dur.map(d=>[[d,1]])};
   const P=greedy19("window",1.35),a=episode19(c,T,P,{trace:true}),b=sim25(L,T.map(row=>[...row,.5]),o=>P(o,c),{trace:true});
   ck(a.risk===b.risk&&a.downtime===b.downtime&&a.starts===b.starts&&b.refunds===0&&a.log.every((z,t)=>z.a===b.log[t].a&&z.completed===b.log[t].completed),"deterministic limit");
  }
 });
 test("exhaustive short/long tapes agree with separate greedy scheduler (256 cases)",()=>{
  for(let z=0;z<256;z++){
   const U=u(8,.1);for(let i=0;i<8;i++)U[i][9]=(z>>i)&1?.9:.1;
   const e=sim25(fixture,U,fill19,{trace:true});
   let b=5,t=0,d=0,r=0;const starts=[];
   while(t<8){
    const i=[0,1,2].find(i=>maxD(latency[i])<=Math.min(b,8-t));if(i===undefined)break;
    const k=U[t][9]<.2?latency[i][0][0]:maxD(latency[i]);starts.push(t);b-=k;d+=k;r+=maxD(latency[i])-k;t+=k+1;
   }
   ck(e.downtime===d&&e.refunds===r&&e.log.filter(x=>x.a).map(x=>x.t).join(",")===starts.join(","),"schedule enumeration");
  }
 });
 const policies=[["wait",none19],["fill",fill19],...["expectation","robust"].flatMap(m=>[.75,1.5].map(v=>[m+"_"+v,policy25(m,v)]))];
 const scenes=cases.map((c,i)=>({...c,latency:i===3?[latency[1],latency[2],latency[0]]:latency}));
 const rows=[];for(const [i,c] of scenes.entries())for(let j=0;j<72;j++){
  const seed=784320000+i*24007+j*131,U=tape25(seed);
  for(const [policy,F] of policies)rows.push({scene:c.id,seed,policy,...sim25(c,U,F)});
 }
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const summary=scenes.flatMap(c=>policies.map(([policy])=>{
  const a=rows.filter(x=>x.scene===c.id&&x.policy===policy);
  return {scene:c.id,policy,risk:mean(a.map(x=>x.risk)),down:mean(a.map(x=>x.downtime)),refund:mean(a.map(x=>x.refunds)),maxDown:Math.max(...a.map(x=>x.downtime))};
 }));
 return {tests,rows,summary,scenes};
}
console.log(JSON.stringify(runQ025()));
