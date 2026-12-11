import {readFileSync} from "node:fs";
function uniform(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};
}
function posterior(prior,alert,sens,fp){
 const p=prior*(alert?sens:1-sens),q=(1-prior)*(alert?fp:1-fp);
 return p+q>0?p/(p+q):prior;
}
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
function plan26(c,n,lambda,depth=1){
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
 function next(t,p,b,job,lock){
  if(t===n)return 0;
  const mask=mask26(c,t,n,b,job,lock);
  if(!mask.slice(1).some(Boolean))return value(t,p,b,job,lock,0);
  const pred=p.map((v,i)=>v*c.sens[i]+(1-v)*c.fp[i]); let total=0;
  for(let y=0;y<8;y++){
   const al=p.map((_,i)=>(y>>i)&1),prob=pred.reduce((z,v,i)=>z*(al[i]?v:1-v),1);
   if(!prob)continue;
   const q=p.map((x,i)=>posterior(x,al[i],c.sens[i],c.fp[i]));
   total+=prob*Math.min(...[0,1,2,3].filter(a=>mask[a]).map(a=>value(t,q,b,job,lock,a)));
  }
  return total;
 }
 const look=(t,p,b,a)=>depth===1?value(t,p,b,null,0,a):advance(c,p,b,null,0,a,W[t]).reduce((s,z)=>s+z.prob*(z.r+lambda*z.d+next(t+1,z.p,z.b,z.job,z.lock)),0);
 return {lower:(p,b)=>tail(0,p,b,null,0),policy(o){
  if(o.job||o.lock)return 0;
  let a=0,v=look(o.t,o.belief,o.balance,0);
  for(let i=1;i<=3;i++)if(o.mask[i]){const r=look(o.t,o.belief,o.balance,i);if(r<v-1e-12){a=i;v=r;}}
  return a;
 }};
}
function unified(c,nom,U,F,{initial=[0,0,0],prior=[0,0,0],budget=B,trace=false}={}){
 ck(U.length>0&&U.length<=H&&Number.isInteger(budget)&&budget>=0&&budget<=B,"budget/horizon");
 ck(c.latency.length===S&&c.latency.every(l=>l.length>0&&l.every(([d,p],j)=>Number.isInteger(d)&&d>=1&&(j===0||d>l[j-1][0])&&p>0&&p<=1)&&Math.abs(l.reduce((s,x)=>s+x[1],0)-1)<1e-12),"support law");
 ck(["p","stay","eff","sens","fp"].every(k=>c[k].length===S&&c[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"probabilities");
 ck(c.cool.length===S&&c.cool.every(x=>Number.isInteger(x)&&x>=0)&&c.base.length===S&&c.windows.length===S,"cooldown/weights");
 ck(initial.length===S&&initial.every(x=>x===0||x===1)&&prior.length===S&&prior.every(x=>Number.isFinite(x)&&x>=0&&x<=1),"initial state/prior");
 validatePair(c,nom);
 let x=initial.slice(),p=prior.slice(),b=budget,spent=0,risk=0,job=null,lock=0,refunds=0,starts=0,finished=0;const log=[];
 for(let t=0;t<U.length;t++){
  const u=U[t], w=weights(c,t),al=x.map((v,i)=>+(u[i]<(v?c.sens[i]:c.fp[i]))), q=p.map((v,i)=>posterior(v,al[i],nom.sens[i],nom.fp[i]));
  const mask=[true,...c.latency.map(l=>!job&&!lock&&maxD(l)<=b&&maxD(l)<=U.length-t)];
  const o={t,remaining:U.length-t,balance:b,alerts:al,belief:q.slice(),weights:w.slice(),mask:mask.slice(),job:job?{i:job.i,elapsed:job.age,reserved:job.reserve}:null,lock};
  const a=F(o);
  ck(Number.isInteger(a)&&a>=0&&a<=S&&mask[a],"illegal action");
  const idleBefore=!job;
  if(a){const i=a-1,l=c.latency[i],d=sampleD(l,u[9]);job={i,actual:d,age:0,reserve:maxD(l)};b-=job.reserve;starts++;}
  const down=+!!job;spent+=down;let completed=0,refund=0;
  if(job){job.age++;job.reserve--;
   if(job.age===job.actual){
    const i=job.i;refund=job.reserve;b+=refund;refunds+=refund;
    if(u[3+i]<c.eff[i])x[i]=0;
    q[i]*=1-nom.eff[i];completed=i+1;finished++;job=null;lock=c.cool[i];
   }
  }else if(idleBefore&&!a&&lock)lock--;
  const r=x.reduce((s,v,i)=>s+w[i]*v,0);risk+=r;
  if(trace)log.push({t,a,r,down,completed,refund,lock,b,mask,remainingJobTicks:job?.reserve??0});
  x=x.map((z,i)=>+(u[6+i]<(z?c.stay[i]:c.p[i])));p=q.map((v,i)=>mass(nom,i,v));
  ck(spent+(job?.reserve??0)===budget-b&&b>=0&&spent<=budget,"conservation");
 }
 ck(!job&&starts===finished&&spent===budget-b,"terminal");
 return {risk,downtime:spent,starts,finished,refunds,...(trace?{log}:{})};
}

function validatePair(c,m){
 for(const k of ["base","windows","cool"])ck(JSON.stringify(c[k])===JSON.stringify(m[k]),"public structure mismatch: "+k);
 ck(m.latency.length===S&&m.latency.every((l,i)=>JSON.stringify(l.map(x=>x[0]))===JSON.stringify(c.latency[i].map(x=>x[0]))&&l.every(([,p])=>p>0&&p<=1)&&Math.abs(l.reduce((s,x)=>s+x[1],0)-1)<1e-12),"nominal support");
 ck(["p","stay","eff","sens","fp"].every(k=>m[k].length===S&&m[k].every(x=>Number.isFinite(x)&&x>=0&&x<=1)),"nominal probabilities");
}
function mix32(x){
 x=Math.imul(x^(x>>>16),0x21f0aaad);
 x=Math.imul(x^(x>>>15),0x735a2d97);
 return (x^(x>>>15))>>>0;
}
function input32(split,j,scene){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(2000000000+split*100000000+scene*1000000+j*1000+10*t+i)/4294967296));
}
const base32={...cases[1],latency};
const shiftSensor=c=>({...c,sens:[.62,.61,.59],fp:[.29,.28,.31]});
const shiftProc=c=>({...c,p:[.062,.043,.074],stay:[.94,.92,.89],eff:[.76,.82,.71]});
const shiftDelay=c=>({...c,latency:c.latency.map(l=>l.map(([d,p],i)=>[d,l[l.length-1-i][1]]))});
const scenario32=[
 {id:"fixed",nom:{...cases[0],latency:cases[0].dur.map(d=>[[d,1]])}},
 {id:"variable",nom:base32},
 {id:"sensor_shift",nom:base32,truth:shiftSensor(base32)},
 {id:"process_shift",nom:base32,truth:shiftProc(base32)},
 {id:"latency_shift",nom:base32,truth:shiftDelay(base32)},
 {id:"joint",nom:{...cases[2],latency},truth:shiftDelay(shiftProc(shiftSensor({...cases[2],latency})))}
];
const methods32=["maximum_1","distribution_1","distribution_2","window_gain"];
const prices32=[0,1,2,4,7,11,17,28,50,100];
const avg32=x=>x.reduce((s,v)=>s+v,0)/x.length;
const near32=(a,b)=>Math.abs(a-b)<1e-9;
const jsame32=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function checks32(){
 const passed={};
 function check(name,fn){passed[name]=fn();ck(passed[name]>0,name);}
 check("same_truth_replay",()=>{
  let n=0;
  for(const {nom} of scenario32)for(let j=0;j<12;j++)for(const mode of ["robust","distribution"]){
   const U=tape25(91500+j),P=policy25(mode,3);
   ck(jsame32(unified(nom,nom,U,o=>P(o,nom),{trace:true}),sim25(nom,U,P,{trace:true})),"Q025 exact trace");n++;
  }
  return n;
 });
 check("legacy_deterministic_limit",()=>{
  let n=0;for(const c of cases)for(let j=0;j<12;j++){
   const P=greedy19("window",2),nom={...c,latency:c.dur.map(d=>[[d,1]])},U=tape19(31300+j);
   const a=episode19(c,U,P,{trace:true}),b=unified(nom,nom,U.map(u=>[...u,.5]),o=>P(o,c),{trace:true});
   const render=x=>x.log.map(({a,down,completed,r,lock,b,mask,remainingJobTicks})=>[a,down,completed,r,lock,b,mask,remainingJobTicks]);
   ck(jsame32(render(a),render(b)),"Q019 exact trace");n++;
  }return n;
 });
 check("same_view_under_controlled_hidden_shift",()=>{
  const U=Array.from({length:6},()=>Array(10).fill(.999)),rec=[];
  for(const t of [base32,shiftDelay(shiftProc(shiftSensor(base32)))]){
   const obs=[]; unified(t,base32,U,(...args)=>{
    ck(args.length===1,"callback contains extra data");const o=args[0];obs.push(o);
    ck(jsame32(Object.keys(o).sort(),["alerts","balance","belief","job","lock","mask","remaining","t","weights"]),"unexpected fields");
    ck(o.job===null||jsame32(Object.keys(o.job).sort(),["elapsed","i","reserved"]),"hidden duration");return o.mask[2]?2:0;
   });rec.push(obs);
  }
  ck(jsame32(...rec),"true parameters changed fixed public history");
  return rec[0].length;
 });
 check("support_not_only_max",()=>{
  let fail=false;try{validatePair(base32,{...base32,latency:base32.latency.map(l=>[[maxD(l),1]])});}catch(e){fail=e.message==="nominal support";}
  ck(fail,"expected support rejection");return 1;
 });
 check("zero_budget_and_end_horizon",()=>{
  const r=unified(base32,base32,[[.5,.5,.5,.5,.5,.5,.5,.5,.5,.5]],o=>{
   ck(o.mask.slice(1).every(v=>!v),"action accepted without room"); return 0;
  },{budget:0,trace:true});ck(r.downtime===0&&r.starts===0,"zero");return 1;
 });
 check("disjoint_cal_dev_tapes",()=>{
  const set=new Set(); for(let split=0;split<2;split++)for(let i=0;i<scenario32.length;i++)for(let j=0;j<48;j++){
   const k=input32(split,j,i)[0][0]; ck(!set.has(k),"overlap");set.add(k);
  }return set.size;
 });
 check("two_tick_belief_exact_reference",()=>{
  let n=0;
  for(const c0 of [cases[0],cases[3]])for(const init of [[.1,.4,.7],[.6,.2,.2]])for(const price of [0,.6,3]){
   const c={...c0,latency:[[[1,.7],[2,.3]],[[1,.4],[2,.6]],[[1,1]]]};
   const plan=plan26(c,2,price,2),opt=solve26(c,2,price,init,2),run=solve26(c,2,price,init,2,plan.policy);
   ck(near32(opt[0]+price*opt[1],run[0]+price*run[1]),"short exact");n++;
  }return n;
 });
 return passed;
}
function calibrate32(rows,target){
 const s=rows.map((ep,i)=>({i,d:avg32(ep.map(x=>x.downtime)),r:avg32(ep.map(x=>x.risk))}));
 let ans=null;
 for(const l of s)for(const h of s)if(l.d<=target&&target<=h.d){
  const w=h.d===l.d?0:(target-l.d)/(h.d-l.d),R=(1-w)*l.r+w*h.r;
  if(!ans||R<ans.calRisk-1e-12)ans={lo:l.i,hi:h.i,w,calRisk:R,calDowntime:(1-w)*l.d+w*h.d};
 }
 ck(ans!==null,"calibration target unbracketed");return ans;
}
function run32(){
 const tests=checks32(),raw=[],selected=[],deltas=[]; const target=2.5;
 let calCalls=0,devCalls=0;
 for(const [si,{id,nom,truth=nom}] of scenario32.entries()){
  const cal=Array.from({length:32},(_,j)=>input32(0,j,si)),dev=Array.from({length:48},(_,j)=>input32(1,j,si));
  const max={...nom,latency:nom.latency.map(l=>[[maxD(l),1]])};
  const rs=[];
  for(const method of methods32){
   const F=prices32.map(p=>method==="window_gain"?o=>policy25("distribution",p)(o,nom):plan26(method==="maximum_1"?max:nom,H,p,method==="distribution_2"?2:1).policy);
   const measure=(U,i,split,j)=>{
    const ep=unified(truth,nom,U,F[i]); ck(ep.downtime<=B&&ep.starts===ep.finished,"episode integrity");
    raw.push([id,method,split,j,i,prices32[i],ep.risk,ep.downtime,ep.starts,ep.refunds].join(","));return ep;
   };
   const all=F.map((_,i)=>cal.map((U,j)=>measure(U,i,"cal",j)));calCalls+=cal.length*F.length;
   const a=calibrate32(all,target);ck(near32(a.calDowntime,target),"cal match");
   const vals=dev.map((U,j)=>{
    const lo=measure(U,a.lo,"dev",j),hi=a.hi===a.lo?lo:measure(U,a.hi,"dev",j);devCalls+=a.hi===a.lo?1:2;
    return {risk:(1-a.w)*lo.risk+a.w*hi.risk,d:(1-a.w)*lo.downtime+a.w*hi.downtime};
   });
   selected.push({id,method,...a,devRisk:avg32(vals.map(x=>x.risk)),devDowntime:avg32(vals.map(x=>x.d))});
   rs.push(vals);
  }
  for(const [i,v] of rs.entries())if(i!==1){
   const summary=k=>{
    const d=v.map((x,j)=>x[k]-rs[1][j][k]),mean=avg32(d),se=Math.sqrt(d.reduce((s,x)=>s+(x-mean)**2,0)/(d.length*(d.length-1)));
    return {mean,se};
   };
   deltas.push({id,method:methods32[i],ref:"distribution_1",risk:summary("risk"),downtime:summary("d")});
  }
 }
 return {report:{tests,target,prices:prices32,calCalls,devCalls,formal:0,train:0,over_cap:0,selected,deltas},raw:"scenario,method,split,tape,price_index,price,risk,downtime,start_count,refund_ticks\n"+raw.join("\n")+"\n"};
}

const M33=["maximum_1","distribution_1","distribution_2"];
const labels33=["sensor","process","latency"];
const mods33=[shiftSensor,shiftProc,shiftDelay];
const C33=48,D33=64,target33=2.5;
const basis33=(mask,k)=>mask&(1<<k)?1:-1;
const fact33=(values,bits)=>values.reduce((s,v,mask)=>s+v*labels33.reduce((p,_,j)=>p*(bits&(1<<j)?basis33(mask,j):1),1),0)/4;
function tape33(s,j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(3180000000+s*100000000+j*1000+10*t+i)/4294967296));
}
function stats33(x){
 const mean=avg32(x);
 return {mean,se:Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/(x.length*(x.length-1)))};
}
function recovery33(raw,fit){
 const R=raw.trim().split("\n").slice(1).map(s=>s.split(",")), ans=[];
 for(const f of fit)for(const [split,N] of [["cal",32],["dev",48]]){
  const z=i=>{const x=R.filter(r=>r[1]===f.method&&r[2]===split&&Number(r[4])===i);ck(x.length===N,"historical rows");return [avg32(x.map(r=>+r[6])),avg32(x.map(r=>+r[7]))];};
  const [l,h]=[z(f.lo),z(f.hi)],v=l.map((a,j)=>(1-f.w)*a+f.w*h[j]);
  ck(near32(v[0],f[split+"Risk"])&&near32(v[1],f[split+"Downtime"]),"historical aggregate mismatch");ans.push([f.method,split]);
 }
 return ans.length;
}
function study33(fitted,raw){
 const fit=M33.map(m=>fitted.find(x=>x.id==="variable"&&x.method===m));
 ck(fit.every(f=>f&&f.w>0&&f.w<1&&f.lo!==f.hi),"frozen choices");
 const check={prior_reaggregation:recovery33(raw,fit)};
 const truths=Array.from({length:8},(_,k)=>mods33.reduce((c,f,j)=>k&(1<<j)?f(c):c,base32));
 for(const [mask,s] of truths.entries()){
  validatePair(s,base32);
  const fields=[["sens","fp"],["p","stay","eff"],["latency"]];
  for(const k of fields.flat())ck(!jsame32(s[k],base32[k])===Boolean(mask&(1<<fields.findIndex(g=>g.includes(k)))),"shift factor mismatch");
 }
 check.factor_isolation=8;
 const dummy=truths.map((_,m)=>7+1.5*basis33(m,1)-3*basis33(m,0)*basis33(m,2));
 ck(near32(fact33(dummy,2),3)&&near32(fact33(dummy,5),-6)&&near32(fact33(dummy,7),0),"factor contrast");
 check.known_factor_contrasts=3;
 const [cal,dev]=[C33,D33].map((N,s)=>Array.from({length:N},(_,j)=>tape33(s,j)));
 ck(new Set([...cal,...dev].map(U=>U[0][0])).size===C33+D33,"distinct tapes");
 check.split_keys=C33+D33;
 const max={...base32,latency:base32.latency.map(l=>[[maxD(l),1]])};
 const planners=fit.map((f,i)=>[f.lo,f.hi].map(p=>plan26(i===0?max:base32,H,prices32[p],i===2?2:1).policy));
 const csv=["mask,method,split,tape,endpoint,price,risk,downtime,starts,refunds"], which=["fixed_transfer","reweighted"];
 const out=[], gaps=[], diffs={}, maxDSeen={d:0};
 for(const [mask,c] of truths.entries()){
  const vals=planners.map((P,i)=>{
   const f=fit[i],run=(U,s,j)=>P.map((p,k)=>{
    const v=unified(c,base32,U,p);
    ck(v.downtime<=B&&v.starts===v.finished,"cap");
    maxDSeen.d=Math.max(maxDSeen.d,v.downtime);
    csv.push([mask,M33[i],s,j,k,prices32[k===0?f.lo:f.hi],v.risk,v.downtime,v.starts,v.refunds].join(","));
    return [v.risk,v.downtime];
   });
   const C=cal.map((U,j)=>run(U,"cal",j));
   const [l,h]=[0,1].map(k=>avg32(C.map(x=>x[k][1])));
   const w=l!==h?(target33-l)/(h-l):l===target33?f.w:null;
   const rw=w!==null&&w>=0&&w<=1?w:null;
   if(rw!==null)ck(near32(l+(h-l)*rw,target33),"bad calibration");
   const E=dev.map((U,j)=>run(U,"dev",j));
   return [f.w,rw].map((w,k)=>{
    const ep=w===null?null:E.map(([a,b])=>a.map((v,j)=>(1-w)*v+w*b[j]));
    out.push({mask,method:M33[i],mode:which[k],calEndpointDowntime:[l,h],w,calDowntime:w===null?null:(1-w)*l+w*h,dev:ep===null?null:[0,1].map(k=>stats33(ep.map(x=>x[k])))});
    return ep;
   });
  });
  for(const [i,byMode] of vals.entries())if(i!==2){
   for(const [k,a] of byMode.entries()){
    const b=vals[2][k],xy=a&&b?a.map((x,j)=>x.map((v,r)=>v-b[j][r])):null;
    gaps.push({mask,method:M33[i],ref:M33[2],mode:which[k],delta:xy&&[0,1].map(k=>stats33(xy.map(row=>row[k])))});
    const key=M33[i]+":"+which[k];(diffs[key]??=[]).push(xy);
   }
  }
 }
 const factorial={};
 for(const [key,a] of Object.entries(diffs))if(a.every(Boolean)){
  factorial[key]=Array.from({length:7},(_,j)=>({factors:labels33.filter((_,k)=>(j+1)&(1<<k)),effects:[0,1].map(k=>stats33(dev.map((_,t)=>fact33(a.map(x=>x[t][k]),j+1))))}));
 }
 ck(csv.length-1===8*3*2*(C33+D33),"rows");
 ck(out.length===48&&gaps.length===32,"report shape");
 check.aggregation_shape=80;
 return {summary:{checks:check,fit,rawRows:csv.length-1,maxDowntime:maxDSeen.d,formalRuns:0,trainingRuns:0,out,gaps,factorial},csv:csv.join("\n")+"\n"};
}

const P34=[0,1,2,4,7,17,"idle"];
const C34=32,D34=48,T34=2.5;
function tape34(s,j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(3400000000+s*100000000+j*1000+10*t+i)/4294967296));
}
function weights34(a,b,target){
 if(a===b)return a===target?0:null;
 const w=(target-a)/(b-a);
 return w>=0&&w<=1?w:null;
}
function closest34(D,target){
 let fit=null;
 for(let i=0;i<D.length;i++)for(let j=i;j<D.length;j++){
  const w=weights34(D[i],D[j],target),width=Math.abs(D[i]-D[j]);
  if(w!==null&&(!fit||width<fit.score-1e-12))fit={i,j,w,score:width};
 }
 return fit;
}
function minimax34(all,target){
 let best=null;
 for(let i=0;i<all[0].length;i++)for(let j=i;j<all[0].length;j++){
  const lines=all.flatMap(D=>[1,-1].map(s=>[s*(D[i]-target),s*(D[j]-D[i])])), grid=[0,1];
  for(const [c,a] of lines)for(const [d,b] of lines)if(a!==b){const w=(d-c)/(a-b); if(w>0&&w<1)grid.push(w);}
  for(const w of grid){
   const score=Math.max(...lines.map(([c,a])=>c+a*w));
   if(!best||score<best.score-1e-12)best={i,j,w,score};
  }
 }
 return best;
}
function replayAudit34(prior,raws){
 let n=0;
 for(const r of raws){
  const rows=r.trim().split("\n").slice(1).map(l=>l.split(","));n+=rows.length;
  ck(rows.length===672&&rows.every(x=>+x[7]<=5),"Q033 raw");
  for(const method of M33){
   const mask=+rows[0][0], fit=prior.out.find(x=>x.mask===mask&&x.method===method&&x.mode==="reweighted");
   const cal=[0,1].map(k=>avg32(rows.filter(x=>x[1]===method&&x[2]==="cal"&&+x[4]===k).map(x=>+x[7])));
   ck(cal.every((v,i)=>near32(v,fit.calEndpointDowntime[i])),"Q033 endpoints");
   ck((weights34(...cal,2.5)===null)===(fit.w===null),"Q033 lack overlap");
  }
 }return n;
}
function study34(prior,raws){
 const checks={priorRows:replayAudit34(prior,raws)};
 ck(near32(minimax34([[1,4],[2,3]],2.5).score,0),"minimax zero");
 ck(near32(minimax34([[0,4],[1,5]],2.5).score,.5),"minimax positive floor");
 let checked=0;
 for(const A of [[[1,5,4],[3,2,3]],[[2,4,5],[0,2,3],[1,3,4]],[[0,1,4],[4,3,1],[2,3,4]]]){
  const opt=minimax34(A,T34);let grid=Infinity;
  for(let i=0;i<A[0].length;i++)for(let j=i;j<A[0].length;j++)for(let k=0;k<=1000;k++)
   grid=Math.min(grid,Math.max(...A.map(v=>Math.abs(v[i]+(v[j]-v[i])*k/1000-T34))));
  ck(opt.score<=grid+1e-10&&grid-opt.score<.003,"dense grid crosscheck");checked++;
 }
 checks.gridOptima=checked;
 const scenarios=Array.from({length:8},(_,m)=>mods33.reduce((c,f,j)=>m&(1<<j)?f(c):c,base32));
 const [cal,dev]=[C34,D34].map((n,s)=>Array.from({length:n},(_,j)=>tape34(s,j)));
 ck(new Set([...cal,...dev].map(U=>U[0][0])).size===C34+D34,"split overlap");checks.uniqueTapeKeys=C34+D34;
 const max={...base32,latency:base32.latency.map(l=>[[maxD(l),1]])};
 const plans=M33.map((_,i)=>P34.map(p=>p==="idle"?()=>0:plan26(i===0?max:base32,H,p,i===2?2:1).policy));
 const rows=["mask,method,split,tape,index,price,risk,downtime,starts,refunds"],out=[],calibrators=[],gaps=[],support=[];
 const run=(c,m,i,split,U,t)=>{
  const ep=unified(scenarios[c],base32,U,plans[m][i]);ck(ep.downtime<=B&&ep.starts===ep.finished,"cap");
  rows.push([c,M33[m],split,t,i,P34[i],ep.risk,ep.downtime,ep.starts,ep.refunds].join(","));
  return [ep.risk,ep.downtime];
 };
 const fits=plans.map((F,m)=>{
  const calMeans=scenarios.map((_,c)=>F.map((_,i)=>avg32(cal.map((U,t)=>run(c,m,i,"cal",U,t)[1]))));
  const loo=calMeans.map((_,c)=>minimax34(calMeans.filter((_,j)=>j!==c),T34));
  const nominal=closest34(calMeans[0],T34),local=calMeans.map(D=>closest34(D,T34));
  ck(nominal&&local.every(Boolean),"missing target support");
  calibrators.push({method:M33[m],calMeans,local,nominal,leaveOneOut:loo});
  support.push({method:M33[m],range:calMeans.map(D=>[Math.min(...D),Math.max(...D)])});
  return {calMeans,local,nominal,loo};
 });
 for(let c=0;c<scenarios.length;c++){
  const V=fits.map(({calMeans,local,nominal,loo},m)=>{
   const choices=[["local",local[c]],["nominal",nominal],["leave_one_shift_out",loo[c]]];
   const endpoints=new Set(choices.flatMap(([,f])=>[f.i,f.j]));
   const raw=new Map([...endpoints].map(i=>[i,dev.map((U,t)=>run(c,m,i,"dev",U,t))]));
   return choices.map(([mode,f])=>{
    const ep=raw.get(f.i).map((a,t)=>a.map((v,j)=>(1-f.w)*v+f.w*raw.get(f.j)[t][j]));
    const meanCal=(1-f.w)*calMeans[c][f.i]+f.w*calMeans[c][f.j];
    out.push({mask:c,method:M33[m],mode,fit:f,observedCalDowntime:meanCal,dev:[0,1].map(k=>stats33(ep.map(x=>x[k])))});
    return ep;
   });
  });
  for(const m of [0,1])for(let k=0;k<3;k++){
   const a=V[m][k],b=V[2][k];
   gaps.push({mask:c,ref:M33[m],mode:["local","nominal","leave_one_shift_out"][k],delta:[0,1].map(f=>stats33(a.map((x,j)=>x[f]-b[j][f])))});
  }
 }
 ck(out.length===72&&gaps.length===48,"shape");
 const window=[Math.max(...support.flatMap(x=>x.range.map(y=>y[0]))),Math.min(...support.flatMap(x=>x.range.map(y=>y[1])))];
 return {summary:{checks,rawRows:rows.length-1,formal:0,training:0,prices:P34,localSupport:window,support,calibrators,out,gaps},csv:rows.join("\n")+"\n"};
}

const targets35=[.5,1,1.5,2,2.5,3,3.5,4], N35=64;
const names35=[...M33,"portfolio"];
function tape35(j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(3650000000+j*1000+10*t+i)/4294967296));
}
function frontier35(P,d){
 let best=null;
 for(const a of P)for(const b of P)if(a.d<=d&&b.d>=d){
  const w=a.d===b.d?0:(d-a.d)/(b.d-a.d),risk=(1-w)*a.r+w*b.r;
  if(!best||risk<best.risk-1e-12)best={a:a.key,b:b.key,w,risk};
 }
 ck(best!==null,"outside common support");return best;
}
function hull35(P,d){
 const S=[...P].sort((a,b)=>a.d-b.d||a.r-b.r).filter((a,j,A)=>!j||a.d!==A[j-1].d);
 const H=[];
 const slope=(a,b)=>(b.r-a.r)/(b.d-a.d);
 for(const p of S){
  while(H.length>1&&slope(H.at(-2),H.at(-1))>=slope(H.at(-1),p))H.pop();
  H.push(p);
 }
 const i=H.findIndex(p=>p.d>=d);ck(i>=0,"outside hull");
 if(H[i].d===d)return H[i].r;
 const a=H[i-1],b=H[i];return a.r+(b.r-a.r)*(d-a.d)/(b.d-a.d);
}
function study35(prior,raws){
 const rows=["scenario,method,tape,index,price,risk,downtime,starts,refunds"],choices=[],results=[],gaps=[];
 const Q=raws.map(x=>x.trim().split("\n").slice(1).map(s=>s.split(",")));
 ck(Q.flat().length===prior.rawRows&&Q.flat().every(r=>+r[7]<=5),"prior raw integrity");
 const d=prior.calibrators.map(x=>x.calMeans);
 const C=Q.map((q,m)=>M33.map((name,j)=>P34.map((_,i)=>{
   const A=q.filter(r=>r[1]===name&&r[2]==="cal"&&+r[4]===i);
   ck(A.length===32&&new Set(A.map(r=>r[3])).size===32,"prior calibration keys");
   const v={key:j+":"+i,d:avg32(A.map(r=>+r[7])),r:avg32(A.map(r=>+r[6]))};
   ck(near32(v.d,d[j][m][i]),"prior mean");
   return v;
 })));
 const U=Array.from({length:N35},(_,j)=>tape35(j));
 const old=[...Array.from({length:32},(_,j)=>tape34(0,j)[0][0]),...Array.from({length:48},(_,j)=>tape34(1,j)[0][0])];
 ck(new Set([...old,...U.map(x=>x[0][0])]).size===80+N35,"reused tape");
 const max={...base32,latency:base32.latency.map(l=>[[maxD(l),1]])},plans=new Map();
 let maxDowntime=0,checks=0,dom=0;
 for(const [m,groups] of C.entries()){
  const c=mods33.reduce((x,f,k)=>m&(1<<k)?f(x):x,base32);
  const G=[...groups,[...groups[0],...groups[1]]];
  const selected=G.map((P,k)=>targets35.map(dt=>{
   const f=frontier35(P,dt);ck(near32(f.risk,hull35(P,dt)),"exact lower convex envelope");checks++;
   choices.push({mask:m,method:names35[k],target:dt,...f});return f;
  }));
  for(const [j] of targets35.entries()){
   ck(selected[3][j].risk<=Math.min(selected[0][j].risk,selected[1][j].risk)+1e-9,"strict portfolio inclusion");
   dom++;
  }
  const keys=new Set(selected.flat().flatMap(f=>[f.a,f.b]));
  const raw=new Map([...keys].map(key=>{
   const [j,i]=key.split(":").map(Number),p=P34[i];
   if(!plans.has(key))plans.set(key,p==="idle"?()=>0:plan26(j===0?max:base32,H,p,j===2?2:1).policy);
   return [key,U.map((u,t)=>{
    const ep=unified(c,base32,u,plans.get(key));ck(ep.downtime<=B&&ep.starts===ep.finished,"cap");
    maxDowntime=Math.max(maxDowntime,ep.downtime);
    rows.push([m,M33[j],t,i,p,ep.risk,ep.downtime,ep.starts,ep.refunds].join(","));
    return [ep.risk,ep.downtime];
   })];
  }));
  const V=selected.map((fits,k)=>fits.map(({a,b,w},j)=>{
   const v=raw.get(a).map((A,t)=>A.map((x,i)=>(1-w)*x+w*raw.get(b)[t][i]));
   results.push({mask:m,method:names35[k],target:targets35[j],dev:[0,1].map(i=>stats33(v.map(x=>x[i])))});
   return v;
  }));
  for(const j of targets35.keys())for(const k of [0,1,3]){
   const a=V[k][j],b=V[2][j];gaps.push({mask:m,target:targets35[j],ref:names35[k],delta:[0,1].map(i=>stats33(a.map((x,t)=>x[i]-b[t][i])))});
  }
 }
 return {summary:{archiveRows:Q.flat().length,archivedCalibrationMeans:168,hullChecks:checks,subsetChecks:dom,distinctTapes:80+N35,rawRows:rows.length-1,maxDowntime,formal:0,training:0,choices,results,gaps},csv:rows.join("\n")+"\n"};
}

const M36=[0,1,4], N36=80, R36=1024;
function tape36(j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(3850000000+j*1000+10*t+i)/4294967296));
}
function pick36(base,r,n){return Array.from({length:n},(_,j)=>Math.floor(mix32(base+r*100+j)/4294967296*n));}
function xy36(A,I){
 const sum=I.reduce((s,j)=>[s[0]+A[j][0],s[1]+A[j][1]],[0,0]);return sum.map(x=>x/I.length);
}
function mix36(f,V){
 return V.get(f.a).map((a,j)=>a.map((x,k)=>x+f.w*(V.get(f.b)[j][k]-x)));
}
function has36(g){return g[0]>=1&&Math.abs(g[1])<=.2&&g[1]>=0;}
function bootSummary36(A){
 const B=A.filter(Boolean);
 if(!B.length)return {eligible:0,total:A.length};
 const quant=(i,p)=>B.map(x=>x[i]).sort((a,b)=>a-b)[Math.floor(p*(B.length-1))];
 return {eligible:B.length,total:A.length,screen:B.filter(has36).length,
  risk:[.025,.5,.975].map(p=>quant(0,p)),downtime:[.025,.5,.975].map(p=>quant(1,p))};
}
function select36(P,d){
 if(Math.min(...P.map(x=>x.d))>d||Math.max(...P.map(x=>x.d))<d)return null;
 return frontier35(P,d);
}
function study36(prev,raw34,raw35){
 const pairs=prev.gaps.filter(x=>x.ref==="portfolio"&&has36(x.delta.map(x=>x.mean)));
 ck(pairs.length===9&&jsame32([...new Set(pairs.map(x=>x.mask))],M36),"archived screen");
 const calRows=raw34.map(x=>x.trim().split("\n").slice(1).map(s=>s.split(",")));
 const priorRows=raw35.map(x=>x.trim().split("\n").slice(1).map(s=>s.split(",")));
 const rows=["mask,method,tape,index,price,risk,downtime,starts,refunds"],boots=["mask,target,replicate,feasible,ref_a,ref_b,ref_weight,two_a,two_b,two_weight,cal_reselect_risk,cal_reselect_downtime,joint_risk,joint_downtime,frozen_resample_risk,frozen_resample_downtime"],summary=[];
 const old=[...[32,48].flatMap((n,s)=>Array.from({length:n},(_,j)=>tape34(s,j)[0][0])),...Array.from({length:64},(_,j)=>tape35(j)[0][0])];
 const U=Array.from({length:N36},(_,j)=>tape36(j)), ids=new Set([...old,...U.map(x=>x[0][0])]); ck(ids.size===144+N36,"reused tape");
 const idx=Array.from({length:N36},(_,j)=>j), cidx=Array.from({length:32},(_,j)=>j);
 const calBoot=Array.from({length:R36},(_,r)=>pick36(3950000000,r,32)), devBoot=Array.from({length:R36},(_,r)=>pick36(4090000000,r,N36));
 const max={...base32,latency:base32.latency.map(l=>[[maxD(l),1]])};
 const plans=M33.map((_,m)=>P34.map(p=>p==="idle"?()=>0:plan26(m===0?max:base32,H,p,m===2?2:1).policy));
 let oldAudit=0, original=0, maxDSeen=0;
 for(const m of M36){
  const c=mods33.reduce((x,f,k)=>m&(1<<k)?f(x):x,base32);
  const A=new Map(),V=new Map(),O=new Map();
  for(const [j,name] of M33.entries())for(const [i,p] of P34.entries()){
   const key=j+":"+i,f=calRows[m].filter(x=>x[1]===name&&x[2]==="cal"&&+x[4]===i).sort((a,b)=>+a[3]-+b[3]);
   ck(f.length===32&&f.every((x,t)=>+x[3]===t),"cal indexes");
   A.set(key,f.map(x=>[+x[6],+x[7]]));
   const prior=priorRows[m].filter(x=>x[1]===name&&+x[3]===i).sort((a,b)=>+a[2]-+b[2]);
   if(prior.length){ck(prior.length===64&&prior.every((x,t)=>+x[2]===t),"prior indexes");O.set(key,prior.map(x=>[+x[5],+x[6]]));}
   V.set(key,U.map((u,t)=>{
    const e=unified(c,base32,u,plans[j][i]);ck(e.downtime<=5&&e.starts===e.finished,"cap");
    maxDSeen=Math.max(maxDSeen,e.downtime);
    rows.push([m,name,t,i,p,e.risk,e.downtime,e.starts,e.refunds].join(","));
    return [e.risk,e.downtime];
   }));
  }
  function points(I){
   const p=[...A].map(([key,b])=>{const [r,d]=xy36(b,I);return {key,d,r};});
   return [p.slice(0,14),p.slice(14)];
  }
  const baseP=points(cidx),bootP=calBoot.map(points);
  for(const t of targets35){
   const [f,g]=["portfolio","distribution_2"].map(method=>prev.choices.find(x=>x.mask===m&&x.target===t&&x.method===method));
   const [F,G]=baseP.map(p=>select36(p,t));
   for(const [a,b] of [[f,F],[g,G]])ck(a.a===b.a&&a.b===b.b&&near32(a.w,b.w)&&near32(a.risk,b.risk),"archived calibration choice");
   original+=2;
   function delta(a,b,D){
    const lo=mix36(a,D),hi=mix36(b,D);return lo.map((x,k)=>x.map((v,j)=>v-hi[k][j]));
   }
   const older=delta(F,G,O), archived=prev.gaps.find(x=>x.mask===m&&x.target===t&&x.ref==="portfolio");
   for(const [j,old] of archived.delta.entries()){
    const v=stats33(older.map(x=>x[j]));ck(near32(v.mean,old.mean)&&near32(v.se,old.se),"archived gap");
   }oldAudit++;
   const newD=delta(F,G,V),fixed=xy36(newD,idx),C=[],D=[],E=[];
   for(let r=0;r<R36;r++){
    const [a,b]=bootP[r].map(p=>select36(p,t)), e=xy36(newD,devBoot[r]);E.push(e);
    const valid=!!a&&!!b,x=valid?delta(a,b,V):null;
    const c0=x&&xy36(x,idx), d0=x&&xy36(x,devBoot[r]);C.push(c0);D.push(d0);
    boots.push([m,t,r,+valid,a?.a??"",a?.b??"",a?.w??"",b?.a??"",b?.b??"",b?.w??"",...(c0??["",""]),...(d0??["",""]),...e].join(","));
   }
   summary.push({mask:m,target:t,priorFlag:pairs.some(x=>x.mask===m&&x.target===t),
    prior:archived.delta,freshFrozen:[0,1].map(j=>stats33(newD.map(x=>x[j]))),freshScreen:has36(fixed),
    calibrationOnly:bootSummary36(C),developmentOnly:bootSummary36(E),joint:bootSummary36(D)});
  }
 }
 ck(oldAudit===24&&original===48&&rows.length-1===5040,"counts");
 return {summary:{rows:rows.length-1,maxDowntime:maxDSeen,oldAudit,original,inputs:ids.size,draws:R36,formal:0,train:0,summary},raw:rows.join("\n")+"\n",boot:boots.join("\n")+"\n"};
}
function splitPlan37(c,n,lambda){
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

 function future(t,p,b,job,lock){
  if(t===n)return [0,0,false];
  const actions=[0,1,2,3].filter(a=>mask26(c,t,n,b,job,lock)[a]);
  const blind=Math.min(...actions.map(a=>value(t,p,b,job,lock,a)));
  if(actions.length===1)return [blind,blind,false];
  const pred=p.map((v,i)=>v*c.sens[i]+(1-v)*c.fp[i]);
  let alert=0,probTotal=0;
  for(let y=0;y<8;y++){
   const al=p.map((_,i)=>(y>>i)&1),prob=pred.reduce((z,v,i)=>z*(al[i]?v:1-v),1);
   if(!prob)continue;
   const q=p.map((x,i)=>posterior(x,al[i],c.sens[i],c.fp[i]));
   alert+=prob*Math.min(...actions.map(a=>value(t,q,b,job,lock,a)));probTotal+=prob;
  }
  ck(near32(probTotal,1),"alert normalization");
  ck(blind>=alert-1e-8,"information must not hurt forecast objective");
  return [blind,alert,true];
 }
 return {values(o){
  const vals=[];
  for(const [a,valid] of o.mask.entries())if(valid){
   const one=value(o.t,o.belief,o.balance,null,0,a);
   let blind=0,alert=0,pFree=0;
   for(const z of advance(c,o.belief,o.balance,null,0,a,W[o.t])){
    const [X,Y,free]=future(o.t+1,z.p,z.b,z.job,z.lock);
    const stage=z.r+lambda*z.d;blind+=z.prob*(stage+X);alert+=z.prob*(stage+Y);pFree+=z.prob*(+free);
   }
   ck(one<=alert+1e-8&&alert<=blind+1e-8,"tail information ordering");
   vals.push({a,one,blind,alert,pFree});
  }
  return vals;
 }};
}

const P37=[2,4],N37=64;
const shifts37=()=>{
 const noisy=shiftSensor(base32),none={...base32,sens:[.5,.5,.5],fp:[.5,.5,.5]};
 return [{id:"nominal",nom:base32,truth:base32},{id:"known_noisy",nom:noisy,truth:noisy},{id:"sensor_mismatch",nom:base32,truth:noisy},{id:"no_information",nom:none,truth:none}];
};
function tape37(j){return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(1002000000+j*1000+10*t+i)/4294967296));}
function choose37(v,key){return v.reduce((a,x)=>x[key]<a[key]-1e-12?x:a).a;}
function archive37(previous,raw,boot){
 const all=raw.map(s=>s.trim().split("\n").slice(1).map(x=>x.split(","))).flat();
 ck(all.length===5040&&all.every(x=>+x[6]<=5),"prior raw");
 const target=previous.summary.find(x=>x.mask===1&&x.target===4);
 const B=boot.trim().split("\n").slice(1).map(x=>x.split(","));
 const wins=B.filter(x=>x[12]!==""&&Number(x[12])>=1&&Number(x[13])>=0&&Number(x[13])<=.2).length;
 ck(B.length===1024&&wins===target.joint.screen,"prior bootstrap");
 return {trajectoryRows:all.length,bootstrapRows:B.length,bootstrapJointScreens:wins};
}
function study37(prev,old,boot){
 const archive=archive37(prev,old,boot), tapes=Array.from({length:N37},(_,i)=>tape37(i));
 const oldKeys=Array.from({length:80},(_,j)=>tape36(j)[0][0]);
 ck(new Set([...oldKeys,...tapes.map(U=>U[0][0])]).size===80+N37,"tape overlap");
 const raw=["case,price,tape,policy,risk,downtime,decision_states,candidate_actions,nonzero_nodal_info,sum_nodal_info,max_nodal_info,alert_flip,lookahead_flip,forced_next_actions"];
 const flips=["case,price,tape,t,balance,belief1,belief2,belief3,one,blind,alert,value_info"], results=[];
 const model=new Map();
 let maxD=0,nChecks=0;
 for(const {id,nom,truth} of shifts37())for(const price of P37){
  const key=JSON.stringify([nom,price]);
  if(!model.has(key))model.set(key,{p:splitPlan37(nom,H,price),one:plan26(nom,H,price,1).policy,two:plan26(nom,H,price,2).policy});
  const {p,one,two}=model.get(key),di=[],perf=[[],[],[]];
  for(const [j,tape] of tapes.entries()){
   const tally={n:0,actions:0,nonzero:0,sum:0,max:0,alert:0,lookahead:0,forced:0};
   for(const [i,method] of ["one","blind","alert"].entries()){
    const r=unified(truth,nom,tape,o=>{
     if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return 0;
     const v=p.values(o),a=choose37(v,"one"),b=choose37(v,"blind"),c=choose37(v,"alert");
     if(i===0){
      ck(a===one(o)&&c===two(o),"frozen planner parity");nChecks++;
      const diff=Math.max(0,Math.min(...v.map(x=>x.blind))-Math.min(...v.map(x=>x.alert)));
      tally.n++;tally.actions+=v.length;tally.sum+=diff;tally.max=Math.max(tally.max,diff);tally.nonzero+=+(diff>1e-9);
      tally.alert+=+(b!==c);tally.lookahead+=+(a!==b);
      tally.forced+=v.filter(x=>x.pFree===0).length;
      if(id==="no_information")ck(diff<1e-9&&b===c,"uninformative alert invariant");
      if(b!==c)flips.push([id,price,j,o.t,o.balance,...o.belief,a,b,c,diff].join(","));
     }
     return i===0?a:i===1?b:c;
    });
    ck(r.downtime<=5&&r.starts===r.finished,"cap");maxD=Math.max(maxD,r.downtime);
    perf[i].push([r.risk,r.downtime]);
    const fields=i===0?[tally.n,tally.actions,tally.nonzero,tally.sum,tally.max,tally.alert,tally.lookahead,tally.forced]:Array(8).fill("");
    raw.push([id,price,j,method,r.risk,r.downtime,...fields].join(","));
   }
   di.push(tally);
  }
  const a=Object.fromEntries(Object.keys(di[0]).map(k=>[k,k==="max"?Math.max(...di.map(x=>x[k])):di.reduce((s,x)=>s+x[k],0)]));
  const deltas=perf.slice(1).map((x,i)=>({method:["blind","alert"][i],vs_one:[0,1].map(k=>stats33(x.map((v,j)=>v[k]-perf[0][j][k])))}));
  const info=[0,1].map(k=>stats33(perf[2].map((v,j)=>v[k]-perf[1][j][k])));
  results.push({id,price,tally:a,conditionalGap:a.n?a.sum/a.n:null,deltas,alertVsBlind:info});
 }
 ck(raw.length-1===1536&&nChecks>0,"row counts");
 return {summary:{archive,rawRows:raw.length-1,flipRows:flips.length-1,maxDowntime:maxD,nPlannerParity:nChecks,formal:0,train:0,results},raw:raw.join("\n")+"\n",flips:flips.join("\n")+"\n"};
}

const T38=[2,3,4],Price38=[.5,2],B38=[1,2],Q38=[[.05,.15,.35],[.30,.55,.25],[.72,.19,.50]];
const core38={...base32,cool:[1,0,0],latency:[[[1,.65],[2,.35]],[[1,.35],[2,.65]],[[1,1]]],windows:[[0,1,1],[1,3,2],[2,4,2.8]]};
const models38={nominal:core38,noisy:shiftSensor(core38),perfect:{...core38,sens:[1,1,1],fp:[0,0,0]},uninformative:{...core38,sens:[.5,.5,.5],fp:[.5,.5,.5]}};
const X38=Array.from({length:8},(_,k)=>[0,1,2].map(j=>(k>>j)&1));
function exact38(c,n,lambda){
 const W=Array.from({length:n},(_,t)=>weights(c,t)), memo=new Map();let branches=0;
 const acts=(t,b,j,l)=>mask26(c,t,n,b,j,l).flatMap((ok,a)=>ok?[a]:[]);
 function observed(t,p,b,j,l){
  if(t>=n)return 0;
  // No decision information matters on a forced final step.
  const A=acts(t,b,j,l);
  if(t===n-1&&A.length===1)return candidate(t,p,b,j,l,A[0]);
  const prior=p.map((v,i)=>v*c.sens[i]+(1-v)*c.fp[i]);let s=0,z=0;
  for(const a of X38){
   const px=prior.reduce((s,v,i)=>s*(a[i]?v:1-v),1);
   if(px===0)continue;
   const q=p.map((v,i)=>posterior(v,a[i],c.sens[i],c.fp[i]));
   s+=px*best(t,q,b,j,l);z+=px;branches++;
  }
  ck(near32(z,1),"observation mass");
  return s;
 }
 function candidate(t,q,b,j,l,a){
  return advance(c,q,b,j,l,a,W[t]).reduce((s,x)=>s+x.prob*(x.r+lambda*x.d+observed(t+1,x.p,x.b,x.job,x.lock)),0);
 }
 function best(t,q,b,j,l){
  const key=[t,...q,b,j?.i??-1,j?.age??-1,l].join("|");
  if(memo.has(key))return memo.get(key);
  const val=Math.min(...acts(t,b,j,l).map(a=>candidate(t,q,b,j,l,a)));
  memo.set(key,val);return val;
 }
 return {observed,values:(q,b)=>acts(0,b,null,0).map(a=>({a,j:candidate(0,q,b,null,0,a)})),branches:()=>branches};
}
function audit38(s,raw,flips){
 const a=raw.trim().split("\n").slice(1).map(x=>x.split(",")),f=flips.trim().split("\n").slice(1).map(x=>x.split(","));
 ck(a.length===s.rawRows&&f.length===s.flipRows&&a.every(x=>+x[5]<=5),"history counts");
 let n=0;
 for(const r of s.results){
  const A=a.filter(x=>x[0]===r.id&&+x[1]===r.price&&x[3]==="one");
  ck(A.length===64&&A.reduce((v,x)=>v+(+x[11]),0)===r.tally.alert&&A.reduce((s,x)=>s+(+x[12]),0)===r.tally.lookahead,"history flips");
  n+=A.length;
 }return {historicalRows:a.length,historicalFlips:f.length,oneStepRowsChecked:n};
}
function study38(s,raw,flips){
 const history=audit38(s,raw,flips);
 const rows=["sensor,horizon,price,budget,belief_id,action,J_exact,J_one,J_blind,J_alert"],dec=["sensor,horizon,price,budget,belief_id,policy,action,exact_action,cost_regret,optimism_chosen,optimism_best"];
 let checked=0,twoExact=0,perfectExact=0,reference=0,branches=0;
 const groups=[];
 for(const [sensor,c] of Object.entries(models38))for(const n of T38)for(const lambda of Price38){
  const E=exact38(c,n,lambda),split=splitPlan37(c,n,lambda),Y=[];
  for(const b of B38)for(const [iq,q] of Q38.entries()){
   const O={t:0,belief:q,balance:b,mask:mask26(c,0,n,b,null,0),remaining:n,weights:weights(c,0),job:null,lock:0};
   const actual=E.values(q,b),co=split.values(O).map((x,i)=>({...x,j:actual[i].j}));
   const best=Math.min(...co.map(x=>x.j)),a0=choose37(co,"j");
   for(const x of co){
    ck(x.one<=x.alert+1e-9&&x.alert<=x.j+1e-9,"approximation not optimistic");
    if(n===2){ck(near32(x.alert,x.j),"two-step horizon closure");twoExact++;}
    if(sensor==="perfect"){ck(near32(x.one,x.j),"perfect observations");perfectExact++;}
    rows.push([sensor,n,lambda,b,iq,x.a,x.j,x.one,x.blind,x.alert].join(","));checked++;
   }
   for(const mode of ["one","blind","alert"]){
    const a=choose37(co,mode),x=co.find(v=>v.a===a),regret=Math.max(0,x.j-best),opt=Math.max(0,best-Math.min(...co.map(y=>y[mode])));
    Y.push({mode,regret,chosen:x.j-x[mode],opt});
    dec.push([sensor,n,lambda,b,iq,mode,a,a0,regret,x.j-x[mode],opt].join(","));
   }
   if(n===2||n===3&&iq===0&&b===1){
    const [R,D]=solve26(c,n,lambda,q,b);
    ck(near32(E.observed(0,q,b,null,0),R+lambda*D),"independent exact objective");
    reference++;
   }
  }
  for(const mode of ["one","blind","alert"]){
   const a=Y.filter(x=>x.mode===mode);
   groups.push({sensor,n,lambda,mode,nRoot:a.length,meanOptimism:avg32(a.map(x=>x.chosen)),maxRegret:Math.max(...a.map(x=>x.regret)),meanRegret:avg32(a.map(x=>x.regret)),nonzero:a.filter(x=>x.regret>1e-9).length});
  }
  branches+=E.branches();
 }
 return {summary:{history,checked,twoExact,perfectExact,reference,branches,rootCount:(dec.length-1)/3,formal:0,training:0,groups},raw:rows.join("\n")+"\n",decisions:dec.join("\n")+"\n"};
}

const P39=[0,1,2,4,7,17,"idle"], C39=24, D39=48;
const IDs39=["one","two","feasible"];
function schedule39(c,n,lambda){
 const r=c.p.map((v,i)=>c.stay[i]-v),W=Array.from({length:n},(_,t)=>weights(c,t));
 const L=c.p.map((_,i)=>{const f=Array(n+1).fill(0);for(let t=n-1;t>=0;t--)f[t]=W[t][i]+r[i]*f[t+1];return f;});
 const power=r.map(rho=>Array.from({length:n+1},(_,k)=>rho**k));
 const offset=c.p.map((p,i)=>{const f=[0];for(let t=1;t<=n;t++)f.push(p+r[i]*f.at(-1));return f;});
 const P=(i,q,k)=>offset[i][k]+power[i][k]*q[i];
 function score(o,a,k,l){
  const {t,belief:q,balance:b,remaining:n}=o, j=a-1, l0=l-1;
  let z=0;
  for(const [d,w] of a?c.latency[j]:[[0,1]]){
   const impact=a?P(j,q,d-1)*c.eff[j]:0;
   let v=a?impact*L[j][t+d-1]-lambda*d:0;
   if(l&&k+maxD(c.latency[l0])<=n&&maxD(c.latency[l0])<=b-d&&(!a||k>=d+c.cool[j])){
    for(const [h,p] of c.latency[l0]){
     const u=k+h-1;
     const prob=P(l0,q,u)-(a===l?impact*power[j][u-d+1]:0);
     v+=p*(prob*c.eff[l0]*L[l0][t+u]-lambda*h);
    }
   }
   z+=w*v;
  }
  return z;
 }
 function best(o){
  if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return 0;
  const next=new Set([1,2,4,7,12,20,...c.windows.flatMap(([l,h])=>[l-o.t-2,l-o.t,h-o.t])].filter(k=>k>=1&&k<o.remaining));
  let ba=0,bv=-Infinity;
  for(const [a,ok] of o.mask.entries())if(ok){
   let v=score(o,a,0,0);
   for(const k of next)for(let l=1;l<=3;l++){
    if(maxD(c.latency[l-1])>o.balance||maxD(c.latency[l-1])+k>o.remaining)continue;
    v=Math.max(v,score(o,a,k,l));
   }
   if(v>bv+1e-10){bv=v;ba=a;}
  }
  return ba;
 }
 return {score,best};
}
function verify39(){
 let points=0;
 for(const c of [core38,{...core38,eff:[0,.4,1]}])for(const lambda of [0,.5,4]){
  const n=4,p=[.22,.51,.72],W=Array.from({length:n},(_,i)=>weights(c,i)), F=schedule39(c,n,lambda);
  for(const b of [1,2,3,5]){
   const o={t:0,belief:p,balance:b,remaining:n,mask:mask26(c,0,n,b,null,0),job:null,lock:0};
   function direct(t,q,b,j,l,first,k,second){
    if(t===n)return 0;
    const a=t===0?first:t===k&&mask26(c,t,n,b,j,l)[second]?second:0;
    return advance(c,q,b,j,l,a,W[t]).reduce((s,z)=>s+z.prob*(z.r+lambda*z.d+direct(t+1,z.p,z.b,z.job,z.lock,first,k,second)),0);
   }
   const idle=direct(0,p,b,null,0,0,0,0);
   for(const [a,ok] of o.mask.entries())if(ok)for(let k=1;k<n;k++)for(let j=0;j<=3;j++){
    ck(near32(F.score(o,a,k,j),idle-direct(0,p,b,null,0,a,k,j)),"closed form versus schedule recursion");points++;
   }
  }
 }
 return points;
}
function recover39(prev,cost,choices){
 const rows=cost.trim().split("\n").slice(1).map(x=>x.split(","));
 const dec=choices.trim().split("\n").slice(1).map(x=>x.split(","));
 ck(rows.length===prev.checked&&dec.length===3*prev.rootCount,"prior row count");
 const map=new Map();
 for(const r of rows){const k=r.slice(0,5).join(",");(map.get(k)??(map.set(k,[]),map.get(k))).push(r);}
 for(const d of dec){const R=map.get(d.slice(0,5).join(",")),x=R.find(r=>r[5]===d[6]);ck(near32(Math.max(0,+x[6]-Math.min(...R.map(y=>+y[6]))),+d[8]),"prior regret");}
 return dec.length;
}
function tape39(split,j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(1190000000+split*100000000+j*1000+10*t+i)/4294967296));
}
function study39(prev,cost,choices){
 const checks={prior:recover39(prev,cost,choices),schedule:verify39()};
 const cases=[{id:"nominal",c:base32,m:base32},{id:"known_noisy",c:shiftSensor(base32),m:shiftSensor(base32)},{id:"sensor_mismatch",c:shiftSensor(base32),m:base32},{id:"process_mismatch",c:shiftProc(base32),m:base32}];
 const [CAL,DEV]=[C39,D39].map((n,k)=>Array.from({length:n},(_,i)=>tape39(k,i)));
 ck(new Set([...CAL,...DEV].map(U=>U[0][0])).size===C39+D39,"disjoint");
 const saved=new Map(),rows=["scene,method,split,tape,price_index,price,risk,downtime,starts,refunds"],fit=[],gaps=[];
 let maxSpent=0;
 for(const {id,c,m} of cases){
  const all=[],calibrators=[];
  for(const [j,method] of IDs39.entries()){
   const q=JSON.stringify([m,method]);
   if(!saved.has(q))saved.set(q,P39.map(p=>p==="idle"?()=>0:method==="feasible"?schedule39(m,H,p).best:plan26(m,H,p,j===0?1:2).policy));
   const F=saved.get(q);
   function evaluate(u,s,t,k){
    const e=unified(c,m,u,F[k]);ck(e.downtime<=5&&e.starts===e.finished,"cap");
    maxSpent=Math.max(maxSpent,e.downtime);rows.push([id,method,s,t,k,P39[k],e.risk,e.downtime,e.starts,e.refunds].join(","));
    return e;
   }
   const A=F.map((_,k)=>CAL.map((u,t)=>evaluate(u,"cal",t,k)));
   const result=targets35.filter(x=>x===1.5||x===2.5||x===3.5).map(target=>{
    const P=A.map((e,k)=>({key:k,d:avg32(e.map(v=>v.downtime)),r:avg32(e.map(v=>v.risk))}));
    const valid=Math.max(...P.map(v=>v.d))>=target;
    return {target,f:valid?frontier35(P,target):null};
   });
   const ids=new Set(result.filter(x=>x.f).flatMap(x=>[x.f.a,x.f.b]));
   const raw=new Map([...ids].map(k=>[k,DEV.map((u,t)=>evaluate(u,"dev",t,k))]));
   all.push(result.map(({target,f})=>{
    if(!f){fit.push({id,method,target,f:null});return null;}
    const L=raw.get(f.a),R=raw.get(f.b),V=L.map((v,t)=>[(1-f.w)*v.risk+f.w*R[t].risk,(1-f.w)*v.downtime+f.w*R[t].downtime]);
    fit.push({id,method,target,f,dev:[0,1].map(j=>stats33(V.map(x=>x[j])))});
    return V;
   }));
  }
  for(const [j,target] of [1.5,2.5,3.5].entries())for(const [k,ref] of IDs39.slice(0,2).entries()){
   const a=all[k][j],b=all[2][j];
   const d=a&&b?[0,1].map(i=>stats33(a.map((x,t)=>x[i]-b[t][i]))):null;
   gaps.push({id,target,ref,d});
  }
 }
 return {summary:{checks,rawRows:rows.length-1,maxSpent,formal:0,train:0,fit,gaps},csv:rows.join("\n")+"\n"};
}

const N40=[24,48], PRICE40=[0,1,2,4,7,17,"idle"], TARGET40=[1.5,2.5,3.5];
function schedule40(c,H,lambda){
 const rho=c.p.map((v,i)=>c.stay[i]-v),W=Array.from({length:H},(_,t)=>weights(c,t));
 const L=c.p.map((_,i)=>{const f=Array(H+1).fill(0);for(let t=H-1;t>=0;t--)f[t]=W[t][i]+rho[i]*f[t+1];return f;});
 const pow=rho.map(r=>Array.from({length:H+1},(_,k)=>r**k));
 const off=c.p.map((v,i)=>{const a=[0];for(let k=1;k<=H;k++)a.push(v+rho[i]*a.at(-1));return a;});
 const bel=(i,q,k)=>off[i][k]+pow[i][k]*q[i];
 function values(o,a,forcedGrid=null){
  const {t,remaining:n,balance:b,belief:q}=o,j=a-1;
  const delays=a?c.latency[j]:[[0,1]];
  const mass=delays.map(([d])=>a?bel(j,q,d-1)*c.eff[j]:0);
  const v0=delays.reduce((v,[d,p],s)=>v+p*(a?mass[s]*L[j][t+d-1]-lambda*d:0),0);
  const bestPerDelay=delays.map(()=>0);let fixed=0;
  const allowed=forcedGrid??new Set([1,2,4,7,12,20,...c.windows.flatMap(([l,h])=>[l-t-2,l-t,h-t])].filter(k=>k>=1&&k<n));
  for(const k of allowed)for(let l=0;l<3;l++){
   const k2=maxD(c.latency[l]);
   if(k+k2>n||k2>b)continue;
   let v=0;
   for(const [s,[d,p]] of delays.entries()){
    if(b-d<k2||(a&&k<d+c.cool[j]))continue;
    let gain=0;
    for(const [h,w] of c.latency[l]){
     const u=k+h-1,p0=bel(l,q,u)-(j===l?mass[s]*pow[l][u-d+1]:0);
     gain+=w*(p0*c.eff[l]*L[l][t+u]-lambda*h);
    }
    v+=p*gain;bestPerDelay[s]=Math.max(bestPerDelay[s],gain);
   }
   fixed=Math.max(fixed,v);
  }
  const branch=delays.reduce((v,[,p],s)=>v+p*bestPerDelay[s],0);
  ck(branch>=fixed-1e-9,"recourse option value");
  return [v0+fixed,v0+branch];
 }
 function first(o,r=1){
  if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return 0;
  let a=0,v=-Infinity;
  for(const [j,ok] of o.mask.entries())if(ok){
   const val=values(o,j)[r];if(val>v+1e-10){v=val;a=j;}
  }
  return a;
 }
 return {values,first};
}
function test40(){
 let parity=0,degenerate=0,strict=0;
 for(const orig of [core38,base32])for(const deterministic of [false,true])for(const price of [0,1,4]){
  const c=deterministic?{...orig,latency:orig.latency.map(x=>[[maxD(x),1]])}:orig,n=10;
  const F=schedule40(c,n,price),G=schedule39(c,n,price);
  for(const t of [0,2,5])for(const b of [0,1,2,3,5])for(const belief of Q38){
   const o={t,balance:b,remaining:n-t,belief,mask:mask26(c,t,n,b,null,0),job:null,lock:0};
   ck(F.first(o,0)===G.best(o),"preserved fixed schedule choice");parity++;
   for(const [a,ok] of o.mask.entries())if(ok){const [u,v]=F.values(o,a);
    if(deterministic||a===0){ck(near32(u,v),"no recourse gain without branch");degenerate++;}
    if(v-u>1e-9)strict++;
   }
  }
 }
 return {fixedParity:parity,degenerate,strict};
}
function tape40(s,j){
 return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(1490000000+s*100000000+j*1000+10*t+i)/4294967296));
}
function study40(prev,raw){
 const A=raw.map(x=>x.trim().split("\n").slice(1).map(y=>y.split(","))).flat();
 ck(A.length===prev.rawRows&&A.every(r=>+r[7]<=5),"archive");
 let arch=0;
 for(const f of prev.fit)if(f.f){
  const row=k=>A.filter(x=>x[0]===f.id&&x[1]===f.method&&x[2]==="dev"&&+x[4]===k);
  const l=row(f.f.a),h=row(f.f.b);
  ck(l.length===48&&h.length===48&&[6,7].every((k,i)=>near32(avg32(l.map((x,t)=>(1-f.f.w)*+x[k]+f.f.w*+h[t][k])),f.dev[i].mean)),"archive fit");arch++;
 }
 const tests=test40(), [cal,dev]=N40.map((n,s)=>Array.from({length:n},(_,j)=>tape40(s,j)));
 const old=N40.flatMap((n,s)=>Array.from({length:n},(_,j)=>tape39(s,j)[0][0]));
 ck(new Set([...old,...[...cal,...dev].map(x=>x[0][0])]).size===144,"split");
 const cases=[{id:"nominal",c:base32,n:base32},{id:"known_noisy",c:shiftSensor(base32),n:shiftSensor(base32)},{id:"sensor_mismatch",c:shiftSensor(base32),n:base32},{id:"process_mismatch",c:shiftProc(base32),n:base32}];
 const methods=["fixed","completion_recourse","two"], rows=["case,method,split,tape,index,price,risk,downtime,starts,refunds"], sel=[], gaps=[], probe=[];
 const bank=new Map(), diagRows=['case,tape,decision_states,positive,changes,total,max,low_budget,risk,downtime'];let maxSpent=0;
 for(const {id,c,n} of cases){
  const vs=[];
  for(const [m,method] of methods.entries()){
   const key=JSON.stringify([n,method]);
   if(!bank.has(key))bank.set(key,PRICE40.map(p=>{
    if(p==="idle")return ()=>0;
    if(method==="two")return plan26(n,H,p,2).policy;
    const F=schedule40(n,H,p);return o=>F.first(o,m);
   }));
   const pol=bank.get(key);
   const run=(k,u,split,t)=>{
    const x=unified(c,n,u,pol[k]);ck(x.downtime<=5&&x.starts===x.finished,"cap");
    maxSpent=Math.max(maxSpent,x.downtime);
    rows.push([id,method,split,t,k,PRICE40[k],x.risk,x.downtime,x.starts,x.refunds].join(","));
    return [x.risk,x.downtime];
   };
   const libs=pol.map((_,k)=>cal.map((u,t)=>run(k,u,"cal",t)));
   const C=libs.map((x,k)=>({key:k,d:avg32(x.map(r=>r[1])),r:avg32(x.map(r=>r[0]))}));
   const fs=TARGET40.map(t=>Math.max(...C.map(x=>x.d))>=t?frontier35(C,t):null);
   const runIndex=new Set(fs.filter(Boolean).flatMap(x=>[x.a,x.b]));
   const O=new Map([...runIndex].map(k=>[k,dev.map((u,t)=>run(k,u,"dev",t))]));
   vs.push(fs.map((f,k)=>{
    const v=f?O.get(f.a).map((x,t)=>x.map((a,j)=>(1-f.w)*a+f.w*O.get(f.b)[t][j])):null;
    sel.push({id,method,target:TARGET40[k],f,dev:v&&[0,1].map(j=>stats33(v.map(x=>x[j])))});
    return v;
   }));
  }
  for(const j of TARGET40.keys())for(const k of [0,2]){
   const a=vs[k][j],b=vs[1][j];
   gaps.push({id,target:TARGET40[j],ref:methods[k],delta:a&&b?[0,1].map(i=>stats33(a.map((v,t)=>v[i]-b[t][i]))):null});
  }
  const F=schedule40(n,H,4);const G=[];
  for(const [i,u] of dev.entries()){
   let count=0,positive=0,changes=0,total=0,max=0,forced=0;
   const r=unified(c,n,u,o=>{
   const a=F.first(o,0);
   if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return a;
   const b=F.first(o,1),consider=o.mask.flatMap((yes,j)=>yes?[F.values(o,j)]:[]);
   const d=Math.max(...consider.map(x=>x[1]))-Math.max(...consider.map(x=>x[0]));
   count++;positive+=+(d>1e-9);changes+=+(a!==b);total+=d;max=Math.max(max,d);forced+=+(o.balance<=2);
   return a;
   });
   ck(r.downtime<=5,"probe cap");
   G.push({count,positive,changes,total,max,lowBudget:forced});diagRows.push([id,i,count,positive,changes,total,max,forced,r.risk,r.downtime].join(","));
  }
  const z=Object.fromEntries(Object.keys(G[0]).map(k=>[k,k==="max"?Math.max(...G.map(x=>x[k])):G.reduce((s,x)=>s+x[k],0)]));
  probe.push({id,...z,mean:z.total/z.count});
 }
 return {summary:{historyRows:A.length,historyFits:arch,tests,rawRows:rows.length-1,diagnosticEpisodes:4*N40[1],maxSpent,formal:0,training:0,sel,gaps,probe},csv:rows.join("\n")+"\n",diag:diagRows.join("\n")+"\n"};
}

const K41=[2,3,5],B41=[2,3,5], P41=[0,.7,1.7];
const prior41=[[.20,.48,.26],[.63,.17,.38]];
const scenarios41=[
 {id:"rolling_windows",m:{...core38,windows:[[1,3,3],[4,6,4],[7,10,5]],cool:[0,0,0],eff:[.86,.90,.84]}},
 {id:"competing_windows",m:{...core38,windows:[[2,7,2.5],[2,7,3.5],[4,8,5]],cool:[1,0,2],eff:[.91,.87,.78]}}
];
function latency41(c,kind){
 return {...c,sens:[.5,.5,.5],fp:[.5,.5,.5],latency:kind==="fixed"?[[[1,1]],[[1,1]],[[2,1]]]:[[[1,.65],[2,.35]],[[1,.65],[2,.35]],[[2,1]]]};
}
function solve41(c,n,lambda){
 const W=Array.from({length:n},(_,t)=>weights(c,t)),memo=new Map();
 function dp(t,p,b,job,lock,remaining){
  if(t===n){ck(!job,"end job");return {r:0,d:0,k:0,a:0};}
  const seen=[t,...p,b,job?.i??-1,job?.age??-1,lock,remaining].join(":");
  if(memo.has(seen))return memo.get(seen);
  const mask=mask26(c,t,n,b,job,lock);
  let ans=null;
  for(const [a,ok] of mask.entries())if(ok&&(!a||remaining>0)){
   const sum={r:0,d:0,k:+(a>0),a};
   for(const z of advance(c,p,b,job,lock,a,W[t])){
    const q=dp(t+1,z.p,z.b,z.job,z.lock,remaining-(a>0?1:0));
    sum.r+=z.prob*(z.r+q.r);sum.d+=z.prob*(z.d+q.d);sum.k+=z.prob*q.k;
   }
   if(!ans||sum.r+lambda*sum.d<ans.r+lambda*ans.d-1e-10)ans=sum;
  }
  memo.set(seen,ans);return ans;
 }
 return {go:(p,b,m)=>dp(0,p,b,null,0,m),size:()=>memo.size};
}
// Independent deterministic frontier: enumerate only valid booking sequences and
// accumulate expected risk via forward probability evolution, not Bellman moves.
function enumerate41(c,n,p0){
 const all=Array.from({length:6},()=>Array(6).fill(Infinity)),counts=Array.from({length:6},()=>Array(6).fill(0));
 let paths=0;
 const dur=c.latency.map(l=>l[0][0]),W=Array.from({length:n},(_,t)=>weights(c,t));
 function visit(t,p,d,k,r){
  if(t===n){all[k][d]=Math.min(all[k][d],r);counts[k][d]++;paths++;return;}
  const add=(v,u)=>v.reduce((s,x,i)=>s+x*W[u][i],0);
  const trans=v=>v.map((q,i)=>c.p[i]+q*(c.stay[i]-c.p[i]));
  visit(t+1,trans(p),d,k,r+add(p,t));
  for(let a=0;a<3;a++)if(d+dur[a]<=5&&t+dur[a]<=n){
   let q=p.slice(),R=r;
   for(let u=t;u<t+dur[a];u++){
    if(u===t+dur[a]-1)q[a]*=1-c.eff[a];
    R+=add(q,u);q=trans(q);
   }
   const next=Math.min(n,t+dur[a]+c.cool[a]);
   for(let u=t+dur[a];u<next;u++){R+=add(q,u);q=trans(q);}
   visit(next,q,d+dur[a],k+1,R);
  }
 }
 visit(0,p0,0,0,0);return {all,counts,paths};
}
function from41(F,m,d){return Math.min(...F.slice(0,m+1).map(x=>x[d]));}
function recover41(old,raw,diag){
 const a=raw.map(x=>x.trim().split("\n").slice(1).map(s=>s.split(","))).flat(),b=diag.trim().split("\n").slice(1).map(s=>s.split(","));
 ck(a.length===old.rawRows&&b.length===old.diagnosticEpisodes&&a.every(x=>+x[7]<=5)&&b.every(x=>+x[9]<=5),"historical archive");
 let s=0;
 for(const p of old.probe){
  const R=b.filter(x=>x[0]===p.id);
  ck(R.length===48&&R.reduce((n,x)=>n+ +x[2],0)===p.count&&R.reduce((n,x)=>n+ +x[4],0)===p.changes,"historical diagnostics");
  s+=p.changes;
 }
 return {raw:a.length,diagnostic:b.length,changes:s};
}
function study41(old,raw,diag){
 const history=recover41(old,raw,diag),scalar=[],front=[];
 let deterministic=0,bookingsMonotone=0,low=0,states=0,paths=0;
 for(const {id,m} of scenarios41)for(const n of [8,10])for(const [i,p] of prior41.entries()){
  const fixed=latency41(m,"fixed"),E=enumerate41(fixed,n,p);paths+=E.paths;
  for(const d of [1,2,3,4,5]){
   const C=K41.map(k=>from41(E.all,k,d));
   ck(C[2]<=C[1]+1e-9&&C[1]<=C[0]+1e-9||!Number.isFinite(C[0])&&C[2]<=C[1]+1e-9,"frontier nesting");
   front.push({id,n,prior:i,d,R:C.map(x=>Number.isFinite(x)?x:null),counts:K41.map(k=>E.counts.slice(0,k+1).reduce((s,r)=>s+r[d],0))});
  }
  for(const [kind,c] of [["fixed",fixed],["variable",latency41(m,"variable")]])for(const lambda of P41){
   const S=solve41(c,n,lambda);
   for(const b of B41){
    const policies=K41.map(k=>S.go(p,b,k));
    const J=policies.map(x=>x.r+lambda*x.d);
    ck(J[2]<=J[1]+1e-9&&J[1]<=J[0]+1e-9,"scalar nesting");
    ck(policies.every((x,j)=>x.d<=b+1e-9&&x.k<=K41[j]+1e-9),"budget/booking upper bound");
    bookingsMonotone++;
    if(b<=2){ck(near32(J[0],J[2]),"two bookings cover any two ticks");low++;}
    if(kind==="fixed"){
     for(const [j,k] of K41.entries()){
      const e=Math.min(...Array.from({length:b+1},(_,t)=>from41(E.all,k,t)+lambda*t));
      ck(near32(e,J[j]),"Bellman vs independent schedules");deterministic++;
     }
    }
    for(const [j,k] of K41.entries())scalar.push({id,n,prior:i,kind,lambda,b,limit:k,...policies[j],J:J[j],vsFull:Math.max(0,J[j]-J[2]),deltaD:policies[j].d-policies[2].d,firstActionDiff:policies[j].a!==policies[2].a});
   }
   states+=S.size();
  }
 }
 return {history,checks:{deterministic,bookingsMonotone,low,states,paths},scalar,front,formal:0,train:0};
}

function cap42(c,N){
 const M=c.latency.map(maxD), min=c.latency.map(l=>l[0][0]),F=Array.from({length:N+1},()=>Array(6).fill(0));
 for(let t=N-1;t>=0;t--)for(let b=0;b<=5;b++){
  let out=F[t+1][b];
  for(let j=0;j<3;j++)if(M[j]<=b&&M[j]<=N-t)
   out=Math.max(out,1+F[Math.min(N,t+min[j]+c.cool[j])][b-min[j]]);
  F[t][b]=out;
 }
 return (t,b,job,lock)=>{
  if(!job)return F[Math.min(N,t+lock)][b];
  const i=job.i, d=c.latency[i].find(x=>x[0]>job.age)[0];
  return F[Math.min(N,t+d-job.age+c.cool[i])][b+M[i]-d];
 };
}
function check42(c,n,cap){
 const V=new Map();let count=0;
 function brute(t,b,job,lock){
  if(t===n)return 0;
  const k=[t,b,job?.i??-1,job?.age??-1,lock].join(":");
  if(V.has(k))return V.get(k);
  const mask=mask26(c,t,n,b,job,lock);
  let max=0;
  for(const [a,allowed] of mask.entries())if(allowed)for(const z of advance(c,[0,0,0],b,job,lock,a,[0,0,0]))
   max=Math.max(max,Number(a>0)+brute(t+1,z.b,z.job,z.lock));
  V.set(k,max);ck(max===cap(t,b,job,lock),"booking reachability");count++;return max;
 }
 for(let t=0;t<n;t++)for(let b=0;b<=5;b++)brute(t,b,null,0);
 return count;
}
function optimize42(c,n,price,mode){
 const W=Array.from({length:n},(_,t)=>weights(c,t)), cap=cap42(c,n),A=Array(n+1), V=new Map();let failFast=0;
 A[n]=[0,0,0,0];
 for(let t=n-1;t>=0;t--){
  const P=A[t+1]; A[t]=[P[0]+P.slice(1).reduce((s,v,i)=>s+v*c.p[i],0),...P.slice(1).map((v,i)=>W[t][i]+v*(c.stay[i]-c.p[i]))];
 }
 function dp(t,p,b,j,l,k){
  if(t===n){ck(!j,"terminal reservation");return {R:0,D:0,K:0,a:0};}
  if(mode!=="raw")k=Math.min(k,cap(t,b,j,l));
  if(mode==="fast"&&k===0&&!j){failFast++;return {R:A[t].slice(1).reduce((v,x,i)=>v+x*p[i],A[t][0]),D:0,K:0,a:0};}
  const key=[t,...p,b,j?.i??-1,j?.age??-1,l,k].join("|");
  if(V.has(key))return V.get(key);
  let out=null;
  for(const [a,ok] of mask26(c,t,n,b,j,l).entries())if(ok&&(k||!a)){
   const z={R:0,D:0,K:+(a>0),a};
   for(const x of advance(c,p,b,j,l,a,W[t])){
    const y=dp(t+1,x.p,x.b,x.job,x.lock,k-(a>0?1:0));
    z.R+=x.prob*(x.r+y.R);z.D+=x.prob*(x.d+y.D);z.K+=x.prob*y.K;
   }
   if(!out||z.R+price*z.D<out.R+price*out.D-1e-10)out=z;
  }
  V.set(key,out);return out;
 }
 return {go:(p,b,k)=>dp(0,p,b,null,0,k),stats:()=>[V.size,failFast]};
}
function audit42(summary,scalar,front){
 const sc=scalar.trim().split("\n").slice(1).map(x=>x.split(",")),fr=front.trim().split("\n").slice(1).map(x=>x.split(","));
 ck(sc.length===3*summary.checks.bookingsMonotone&&fr.length===40,"archive shape");
 const found=[];
 for(const f of summary.stats){
  const a=sc.filter(x=>x[3]===f.kind&&+x[5]===f.b&&+x[6]===2);
  ck(a.length===f.n&&near32(Math.max(...a.map(x=>+x[12])),f.max)&&a.filter(x=>+x[12]>1e-8).length===f.nonzero,"archive scalar");
  found.push(a.length);
 }
 for(const d of summary.fixed){
  const g=fr.filter(x=>+x[3]===d.d&&x[4]!==""&&x[6]!=="");
  ck(g.length===d.n&&(!g.length||near32(avg32(g.map(x=>+x[4]-+x[6])),d.mean)),"archive frontier");
 }
 return {scalar:sc.length,front:fr.length,groups:found.length+summary.fixed.length};
}
function study42(s,scalar,front){
 const history=audit42(s,scalar,front);
 const seed=[.56,.18,.37],lo=[.13,.49,.28];
 const c0={...core38,windows:[[1,5,2.5],[4,9,3.5],[9,13,5]],cool:[1,0,1],latency:[[[1,.65],[3,.35]],[[1,.6],[2,.4]],[[2,1]]]};
 const cases=[{id:"uniform_minimum_reserve",model:c0,n:14,prior:seed},{id:"short_action_available",model:{...c0,cool:[0,1,1],latency:[[[1,1]],[[1,.6],[2,.4]],[[2,1]]]},n:12,prior:lo},{id:"late_mixed_windows",model:{...c0,windows:[[8,13,4],[8,13,5],[10,14,6]],cool:[1,2,0]},n:14,prior:lo}];
 const roots=[],compute=[],reach=[];
 for(const {id,model,n,prior} of cases){
  const K=cap42(model,n);reach.push({id,n,count:check42(model,n,K),k:[0,1,2,3,4,5].map(b=>K(0,b,null,0))});
  for(const price of [.35,1]){
   const F=["raw","clamp","fast"].map(m=>optimize42(model,n,price,m));
   for(let b=0;b<=5;b++)for(const k of [2,3,5]){
    const x=F.map(f=>f.go(prior,b,k)),ref=x[0];
    for(const t of x.slice(1)){
     ck(near32(ref.R,t.R)&&near32(ref.D,t.D)&&near32(ref.K,t.K)&&ref.a===t.a,"optimization changed decision");
    }
    roots.push({id,n,price,b,k,possible:K(0,b,null,0),...ref,J:ref.R+price*ref.D});
   }
   compute.push({id,n,price,counts:F.map(f=>f.stats())});
  }
 }
 return {history,roots,compute,reach,formal:0,train:0};
}

const PRICE43=[0,2,4,9,"idle"],T43=[1.5,2.5,3.5],N43=[16,32],H43=8;
function planner43(c,H,lambda,span){
 const W=Array.from({length:H},(_,t)=>weights(c,t)), M=c.latency.map(maxD), opt=new Map();
 const pow=c.p.map((v,i)=>Array.from({length:H+1},(_,k)=>(c.stay[i]-v)**k));
 const off=c.p.map((v,i)=>{const r=[0];for(let k=0;k<H;k++)r.push(v+(c.stay[i]-v)*r.at(-1));return r;});
 const tail=c.p.map((v,i)=>{const r=Array(H+1).fill(0);for(let k=H-1;k>=0;k--)r[k]=W[k][i]+(c.stay[i]-v)*r[k+1];return r;});
 const belief=(p,i,k)=>off[i][k]+pow[i][k]*p[i];
 function root(o,limit,clamp=true){
  if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return {a:0,G:0,nodes:0};
  const end=Math.min(H,o.t+span);if(!opt.has(end))opt.set(end,cap42(c,end));
  const cap=opt.get(end),memo=new Map();let nodes=0;
  function B(t,p,b,k){
   if(clamp)k=Math.min(k,cap(t,b,null,0));
   if(k===0||t>=end||b<Math.min(...M))return {a:0,G:0};
   const ix=[t,...p,b,k].join("|");if(memo.has(ix))return memo.get(ix);
   nodes++;
   let a=0,G=B(t+1,p.map((_,i)=>belief(p,i,1)),b,k).G;
   for(let i=0;i<3;i++)if(M[i]<=b&&M[i]<=end-t){
    let F=0;
    for(const [d,w] of c.latency[i]){
     const effect=c.eff[i]*belief(p,i,d-1),u=t+d-1,delay=Math.min(end-t,d+c.cool[i]);
     let g=effect*tail[i][u]-lambda*d;
     if(t+delay<end&&k>1){
      const q=p.map((_,j)=>belief(p,j,delay)-(j===i?effect*pow[i][delay-d+1]:0));
      g+=B(t+delay,q,b-d,k-1).G;
     }
     F+=w*g;
    }
    if(F>G+1e-10){a=i+1;G=F;}
   }
   const out={a,G};memo.set(ix,out);return out;
  }
  const {a,G}=B(o.t,o.belief,o.balance,limit);
  ck(o.mask[a],"proposed action not eligible");
  return {a,G,nodes};
 }
 return root;
}
function verify43(){
 let checks=0, nodes=[0,0];
 for(const kind of ["fixed","variable"])for(const l of [.35,1])for(const {m} of scenarios41){
  const n=6,c=latency41(m,kind),F=planner43(c,n,l,n),J=solve41(c,n,l);
  for(const b of [1,2,3,5])for(const p of prior41)for(const k of [2,3]){
   const o={t:0,belief:p,balance:b,mask:mask26(c,0,n,b,null,0),job:null,lock:0};
   const a=F(o,k,true),q=F(o,k,false),s=J.go(p,b,k),i=J.go(p,b,0);
   ck(near32(a.G,i.r-s.r-l*s.d)&&a.a===s.a&&a.a===q.a&&near32(a.G,q.G),"jump solver differs");
   nodes[0]+=q.nodes;nodes[1]+=a.nodes;checks++;
  }
 }return {checks,nodes};
}
function tape43(s,j){return Array.from({length:H},(_,t)=>Array.from({length:10},(_,i)=>mix32(1710000000+s*100000000+j*1000+10*t+i)/4294967296));}
function study43(old,raw){
 const h=raw.trim().split("\n").slice(1).map(x=>x.split(","));
 const V=new Map(h.filter(x=>+x[4]===5).map(x=>[x.slice(0,4).join(","),+x[10]]));
 for(const a of old.regret){const r=h.filter(x=>+x[4]===a.k).map(x=>+x[10]-V.get(x.slice(0,4).join(",")));ck(near32(Math.max(...r),a.max)&&r.filter(x=>x>1e-8).length===a.count,"prior raw regret");}
 const test=verify43();
 const [C,D]=N43.map((n,s)=>Array.from({length:n},(_,j)=>tape43(s,j)));
 ck(new Set([...C,...D].map(x=>x[0][0])).size===48,"split");
 const scenes=[{id:"nominal",n:base32,c:base32},{id:"sensor_mismatch",n:base32,c:shiftSensor(base32)},{id:"process_mismatch",n:base32,c:shiftProc(base32)}];
 const M=["limited2","limited3","qmdp2"], rows=["scene,method,split,tape,index,price,risk,downtime,nodes,starts"],fits=[],gaps=[];
 let maxD=0;
 const planners=PRICE43.map(p=>p==="idle"?null:planner43(base32,H,p,H43)), qmdp=PRICE43.map(p=>p==="idle"?()=>0:plan26(base32,H,p,2).policy);
 for(const {id,n,c} of scenes){
  const all=[];
  for(const [i,m] of M.entries()){
   const run=(k,U,s,j)=>{
    let nodes=0;
    const P=i===2?qmdp[k]:planners[k]?o=>{const a=planners[k](o,i+2);nodes+=a.nodes;return a.a;}:()=>0;
    const e=unified(c,n,U,P);ck(e.downtime<=5&&e.starts===e.finished,"cap");
    rows.push([id,m,s,j,k,PRICE43[k],e.risk,e.downtime,i===2?"":nodes,e.starts].join(","));
    maxD=Math.max(maxD,e.downtime);return [e.risk,e.downtime];
   };
   const q=PRICE43.map((_,k)=>C.map((U,j)=>run(k,U,"cal",j))).map((a,k)=>({key:k,r:avg32(a.map(x=>x[0])),d:avg32(a.map(x=>x[1]))}));
   const Z=T43.map(t=>t<=Math.max(...q.map(x=>x.d))?frontier35(q,t):null);
   const ids=new Set(Z.filter(Boolean).flatMap(f=>[f.a,f.b])),R=new Map([...ids].map(k=>[k,D.map((U,j)=>run(k,U,"dev",j))]));
   all.push(Z.map((f,j)=>{
    const a=f?R.get(f.a).map((x,k)=>x.map((v,i)=>v+f.w*(R.get(f.b)[k][i]-v))):null;
    fits.push({id,m,target:T43[j],f,dev:a&&[0,1].map(k=>stats33(a.map(x=>x[k])))});
    return a;
   }));
  }
  for(const [j,t] of T43.entries())for(const k of [0,2]){
   const a=all[k][j],b=all[1][j];
   gaps.push({id,t,ref:M[k],delta:a&&b?[0,1].map(i=>stats33(a.map((x,s)=>x[i]-b[s][i]))):null});
  }
 }
 return {summary:{historicalRoots:h.length,test,rawRows:rows.length-1,maxD,fits,gaps,formal:0,training:0},csv:rows.join("\n")+"\n"};
}
function planner44(c,H,lambda,span){
 const W=Array.from({length:H},(_,t)=>weights(c,t)), M=c.latency.map(maxD), opt=new Map();
 const pow=c.p.map((v,i)=>Array.from({length:H+1},(_,k)=>(c.stay[i]-v)**k));
 const off=c.p.map((v,i)=>{const r=[0];for(let k=0;k<H;k++)r.push(v+(c.stay[i]-v)*r.at(-1));return r;});
 const tail=c.p.map((v,i)=>{const r=Array(H+1).fill(0);for(let k=H-1;k>=0;k--)r[k]=W[k][i]+(c.stay[i]-v)*r[k+1];return r;});
 const belief=(p,i,k)=>off[i][k]+pow[i][k]*p[i];
 function root(o,limit,clamp=true){
  if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return {a:0,G:0,nodes:0};
  const end=Math.min(H,o.t+span);if(!opt.has(end))opt.set(end,cap42(c,end));
  const cap=opt.get(end),memo=new Map();let nodes=0; const firstScores=[];
  function B(t,p,b,k){
   if(clamp)k=Math.min(k,cap(t,b,null,0));
   if(k===0||t>=end||b<Math.min(...M))return {a:0,G:0};
   const ix=[t,...p,b,k].join("|");if(memo.has(ix))return memo.get(ix);
   nodes++;
   let a=0,G=B(t+1,p.map((_,i)=>belief(p,i,1)),b,k).G;
   if(t===o.t)firstScores.push([0,G]);
   for(let i=0;i<3;i++)if(M[i]<=b&&M[i]<=end-t){
    let F=0;
    for(const [d,w] of c.latency[i]){
     const effect=c.eff[i]*belief(p,i,d-1),u=t+d-1,delay=Math.min(end-t,d+c.cool[i]);
     let g=effect*tail[i][u]-lambda*d;
     if(t+delay<end&&k>1){
      const q=p.map((_,j)=>belief(p,j,delay)-(j===i?effect*pow[i][delay-d+1]:0));
      g+=B(t+delay,q,b-d,k-1).G;
     }
     F+=w*g;
    }
    if(t===o.t)firstScores.push([i+1,F]);
    if(F>G+1e-10){a=i+1;G=F;}
   }
   const out={a,G};memo.set(ix,out);return out;
  }
  const {a,G}=B(o.t,o.belief,o.balance,limit);
  ck(o.mask[a],"proposed action not eligible");
  return {a,G,nodes,firstScores};
 }
 return root;
}

function score44(short,long){
 const v=long.firstScores.find(([k])=>k===short.a)?.[1];
 ck(v!==undefined&&short.G<=long.G+1e-9,"expanded action space");
 return Math.max(0,long.G-v);
}
function archived44(s,raw){
 const R=raw.map(x=>x.trim().split("\n").slice(1).map(x=>x.split(","))).flat();
 ck(R.length===s.rawRows&&R.every(x=>+x[7]<=5),"Q043 rows");
 const close=s.gaps.filter(x=>x.ref==="limited2");
 let k=0;for(const r of close){ck(r.delta.every(x=>near32(x.mean,0)),"prior selected differences");k++;}
 const a=new Map(R.filter(x=>x[1]==="limited2").map(x=>[[x[0],x[2],x[3],x[4]].join("|"),x]));
 const p=R.filter(x=>x[1]==="limited3"&&a.has([x[0],x[2],x[3],x[4]].join("|")));
 const d=p.filter(x=>{const z=a.get([x[0],x[2],x[3],x[4]].join("|"));return x[6]!==z[6]||x[7]!==z[7];});
 return {rows:R.length,matchingMixtures:k,pairedEndpoints:p.length,changedEndpoints:d.length};
}
function study44(s,old){
 const history=archived44(s,old),exact=[],snap=[],tallies=[];
 const H0=18;
 let logic=0,matched=0;
 for(const law of ["fixed","variable"])for(const peak of [0,6])for(const gap of [5,8,11,14]){
  const c={...latency41(core38,law),windows:[[0,1,0],[gap,gap+3,peak],[0,1,0]],cool:[0,1,1]};
  for(const price of [.7,2]){
   const [S,M,L]=[8,12,H0].map(n=>planner44(c,H0,price,n));
   for(const [i,p] of prior41.entries())for(const b of [2,5]){
    const O={t:0,balance:b,belief:p,mask:mask26(c,0,H0,b,null,0),job:null,lock:0};
    const F=S(O,2),G=M(O,2),J=L(O,2), r8=score44(F,J),r12=score44(G,J);
    ck(G.G>=F.G-1e-9,"nested 8/12");
    for(const [a,v] of F.firstScores){const x=G.firstScores.find(y=>y[0]===a),z=J.firstScores.find(y=>y[0]===a);ck(x&&z&&x[1]>=v-1e-9&&z[1]>=x[1]-1e-9,"nested fixed first action");logic++;}
    if(peak===0&&gap===5&&b===2){
     const Q=solve41(c,H0,price),r=Q.go(p,b,2),nothing=Q.go(p,b,0);ck(near32(J.G,nothing.r-r.r-price*r.d)&&J.a===r.a,"independent full-horizon reference");matched++;
    }
    exact.push({law,peak,gap,price,prior:i,b,a8:F.a,a12:G.a,a18:J.a,regret8:r8,regret12:r12,g8:F.G,g12:G.G,g18:J.G,n8:F.nodes,n12:G.nodes,n18:J.nodes});
   }
  }
 }
 const groups=[{id:"nominal",n:base32,c:base32},{id:"sensor_mismatch",n:base32,c:shiftSensor(base32)},{id:"process_mismatch",n:base32,c:shiftProc(base32)}];
 for(const price of [2,4]){
  const [S,M,L]=[8,12,16].map(n=>planner44(base32,H,price,n));
  for(const {id,n,c} of groups){
   let episodes=0,maxDown=0;
   for(let j=0;j<48;j++){
    const u=Array.from({length:H},(_,t)=>Array.from({length:10},(_,k)=>mix32(1850000000+j*1000+10*t+k)/4294967296));
    const r=unified(c,n,u,o=>{
     const J=S(o,2);
     if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return J.a;
     const gap=Math.min(...n.windows.map(([l])=>l-o.t).filter(x=>x>0));
     if(![4,7,9,11,13].includes(gap)||o.balance<2)return J.a;
     const G=M(o,2),K=L(o,2),d8=score44(J,K),d12=score44(G,K);
     snap.push({id,price,tape:j,t:o.t,gap,b:o.balance,a8:J.a,a12:G.a,a16:K.a,regret8:d8,regret12:d12,n8:J.nodes,n12:G.nodes,n16:K.nodes});return J.a;
    });
    ck(r.downtime<=5,"diagnostic cap");episodes++;maxDown=Math.max(maxDown,r.downtime);
   }
   tallies.push({id,price,episodes,maxDown});
  }
 }
 return {history,validation:{fixedActionChecks:logic,independentComparisons:matched},exact,snap,tallies,formal:0,train:0};
}

const N45=[20,40],P45=[0,2,4,9,"idle"],D45=[1.5,2.5,3.5];
const horizon45=(o,w)=>o.balance>=2&&w.some(([a,,v])=>v>0&&a-o.t>=7&&a-o.t<=13)?16:8;
function tape45(s,t){return Array.from({length:H},(_,j)=>Array.from({length:10},(_,k)=>mix32(2040000000+s*100000000+t*1000+j*10+k)/4294967296));}
function audit45(s,e,h){
 const E=e.trim().split("\n").slice(1).map(x=>x.split(",")),A=h.trim().split("\n").slice(1).map(x=>x.split(","));
 ck(E.length===128&&A.length===s.groups.reduce((v,g)=>v+g.n,0),"history count");
 for(const g of s.groups){
  const a=A.filter(x=>+x[4]===g.gap);
  ck(a.length===g.n&&a.filter(x=>+x[9]>1e-8).length===g.short[0]&&a.filter(x=>+x[10]>1e-8).length===g.mid[0],"historical shadow");
 }
 return {roots:E.length,snapshots:A.length};
}
function study45(previous,exact,shadow){
 const history=audit45(previous,exact,shadow), seed=[...N45.flatMap((n,s)=>Array.from({length:n},(_,j)=>tape45(s,j)[0][0])),...Array.from({length:48},(_,j)=>mix32(1850000000+j*1000)/4294967296)];
 ck(new Set(seed).size===108,"namespace reuse");
 let tests=0;
 for(const gap of [0,6,7,13,14])for(const b of [1,2,5])for(const v of [0,2]){
  ck(horizon45({t:5,balance:b},[[5+gap,14+gap,v]])===(gap>=7&&gap<=13&&b>=2&&v>0?16:8),"selector boundaries");tests++;
 }
 const scenes=[{id:"nominal",c:base32},{id:"sensor_mismatch",c:shiftSensor(base32)},{id:"process_mismatch",c:shiftProc(base32)}];
 const methods=["fixed8","selective","fixed16","qmdp2"], [C,D]=N45.map((n,s)=>Array.from({length:n},(_,j)=>tape45(s,j)));
 const bank=P45.map(p=>p==="idle"?null:{s:planner43(base32,H,p,8),l:planner43(base32,H,p,16),q:plan26(base32,H,p,2).policy});
 const rows=["scene,method,split,tape,index,price,risk,downtime,rolling_calls,long_calls,cache_nodes,starts"], fits=[],gaps=[];
 let maxDown=0;
 for(const {id,c} of scenes){
  const V=[];
  for(const [m,method] of methods.entries()){
   function sim(U,k,split,j){
    const F=bank[k];let calls=0,long=0,nodes=0;
    const P=!F?()=>0:m===3?F.q:o=>{
     if(o.job||o.lock||!o.mask.slice(1).some(Boolean))return 0;
     const span=m===0?8:m===2?16:horizon45(o,base32.windows);
     const x=(span===8?F.s:F.l)(o,2);calls++;long+=+(span===16);nodes+=x.nodes;return x.a;
    };
    const r=unified(c,base32,U,P);ck(r.downtime<=5&&r.finished===r.starts,"cap");maxDown=Math.max(maxDown,r.downtime);
    rows.push([id,method,split,j,k,P45[k],r.risk,r.downtime,...(m===3?["","",""]:[calls,long,nodes]),r.starts].join(","));
    return [r.risk,r.downtime];
   }
   const R=bank.map((_,k)=>C.map((U,j)=>sim(U,k,"cal",j))).map((v,k)=>({key:k,d:avg32(v.map(x=>x[1])),r:avg32(v.map(x=>x[0]))}));
   const F=D45.map(t=>t<=Math.max(...R.map(x=>x.d))?frontier35(R,t):null);
   const indices=new Set(F.filter(Boolean).flatMap(f=>[f.a,f.b]));
   const T=new Map([...indices].map(k=>[k,D.map((U,j)=>sim(U,k,"dev",j))]));
   V.push(F.map((f,j)=>{
    const a=f?T.get(f.a).map((u,k)=>u.map((x,i)=>x+f.w*(T.get(f.b)[k][i]-x))):null;
    fits.push({id,method,target:D45[j],f,dev:a&&[0,1].map(i=>stats33(a.map(v=>v[i])))});
    return a;
   }));
  }
  for(const [i,target] of D45.entries())for(const m of [0,2,3]){
   const a=V[m][i],b=V[1][i];
   gaps.push({id,target,ref:methods[m],delta:a&&b?[0,1].map(j=>stats33(a.map((v,k)=>v[j]-b[k][j]))):null});
  }
 }
 return {summary:{history,selectorTests:tests,maxDown,total:rows.length-1,fits,gaps,formal:0,train:0},csv:rows.join("\n")+"\n"};
}

const read44=n=>readFileSync(new URL("../Q044-ROLLING-WINDOW-BIAS/"+n,import.meta.url),"utf8");
const r45=study45(JSON.parse(read44("summary.json")),read44("exact.csv"),read44("shadow.csv"));console.log(JSON.stringify(r45.summary,null,2));console.log(r45.csv.trimEnd());
