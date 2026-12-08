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
function runQ019(){
 const tests=[],test=(name,f)=>{f();tests.push(name);};
 const pure={...cases[0],p:[0,0,0],stay:[1,1,1],eff:[1,1,1],sens:[1,1,1],fp:[0,0,0],base:[1,1,1],windows:[[6,7,1],[6,7,1],[6,7,1]],cool:[1,2,1]};
 const U=n=>Array.from({length:n},()=>Array(9).fill(.5));
 test("delayed risk reduction and exact duration, shared cooldown",()=>{
  const A=episode19(pure,U(8),o=>o.t===0?3:o.t===4?1:0,{initial:[1,0,1],prior:[1,0,1],trace:true});
  ck(A.log.map(r=>r.r).join(",")==="2,2,1,1,0,0,0,0","delayed risk");
  ck(A.log[2].completed===3&&A.log[3].mask.slice(1).every(x=>!x)&&A.log[4].completed===1&&A.downtime===4,"capacity");
 });
 test("no recovery completes after horizon and zero budget rejects all",()=>{
  const A=episode19(pure,U(2),o=>{ck(!o.mask[3],"late mask");return 0;});
  const Z=episode19(pure,U(8),o=>{ck(o.mask.slice(1).every(x=>!x),"zero mask");return 0;},{budget:0});
  ck(A.downtime===0&&Z.downtime===0,"zero");
 });
 test("risk-free boundary and zero effectiveness",()=>{
  const c={...pure,eff:[0,0,0]},N=episode19(c,U(8),none19,{initial:[0,0,1]}),Y=episode19(c,U(8),o=>o.t===0?3:0,{initial:[0,0,1]});
  ck(N.risk===Y.risk&&Y.downtime===3&&episode19(pure,U(8),none19).risk===0,"boundary");
 });
 test("manual weighted benefit equals deterministic realized paired gain",()=>{
  const obs={t:4,belief:[0,0,1],weights:weights(pure,4),remaining:4};
  const a=episode19(pure,U(8),none19,{initial:[0,0,1]});
  const b=episode19(pure,U(8),o=>o.t===4?3:0,{initial:[0,0,1]});
  ck(a.risk-b.risk===3&&a.risk-b.risk===potential(obs,pure,2,true),"manual pair");
 });
 test("completion does not overwrite another service or reveal future",()=>{
  const c=cases[0],u=tape19(610000013),p=greedy19("window",.65),A=episode19(c,u,p,{trace:true});
  const B=episode19(c,u.map((r,i)=>i<37?r:r.map(x=>1-x)),p,{trace:true});
  ck(JSON.stringify(A.log.slice(0,37))===JSON.stringify(B.log.slice(0,37)),"future");
  const z=episode19(pure,U(4),o=>o.t===0?3:0,{initial:[1,0,1],trace:true});
  ck(z.log[2].r===1&&z.log[3].r===1,"other service");
 });
 const baseline=[["wait",none19],["fill",fill19],["instant",greedy19("instant",.44)],...["current_weight","window"].flatMap(k=>[.65,1.35].map(p=>[k+"_"+p,greedy19(k,p)]))];
 const data=[],keys=new Set();
 for(const [i,c] of cases.entries())for(let j=0;j<96;j++){
  const seed=610240013+i*25771+j*113;ck(!keys.has(seed),"seed repeat");keys.add(seed);
  const u=tape19(seed);
  for(const [policy,f] of baseline)data.push({scene:c.id,seed,policy,...episode19(c,u,f)});
 }
 const summary=cases.flatMap(c=>baseline.map(([policy])=>{
  const a=data.filter(x=>x.scene===c.id&&x.policy===policy);ck(a.length===96&&a.every(x=>x.downtime<=B&&x.starts===x.finished),"results");
  return {scene:c.id,policy,n:a.length,risk:a.reduce((s,x)=>s+x.risk,0)/a.length,down:a.reduce((s,x)=>s+x.downtime,0)/a.length,maxDown:Math.max(...a.map(x=>x.downtime))};
 }));
 return {tests,H,B,cases,data,summary};
}
console.log(JSON.stringify(runQ019()));
