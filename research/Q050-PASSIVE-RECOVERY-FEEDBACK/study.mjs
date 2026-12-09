import {readFileSync} from "node:fs";

const near=(a,b)=>Math.abs(a-b)<1e-9, sum=x=>x.reduce((m,k)=>m+k,0), ck=(x,s)=>{if(!x)throw Error(s);};
const bases={narrow:[[.8,.6],[.6,.8]],wide:[[1.55,.25],[.25,1.55]],dominated:[[1.55,.25],[.9,.7]]};
const channels={
 none:[[[.5,.5,0],[.5,.5,0]],[[.5,.5,0],[.5,.5,0]]],
 equal:[[[.8,.2,0],[.2,.8,0]],[[.8,.2,0],[.2,.8,0]]],
 one:[[[.8,.2,0],[.2,.8,0]],[[.5,.5,0],[.5,.5,0]]],
 censored:[[[.36,.04,.60],[.04,.36,.60]],[[.20,.20,.60],[.20,.20,.60]]],
 missing_signal:[[[.15,.15,.70],[.45,.45,.10]],[[.15,.15,.70],[.45,.45,.10]]]
};
const wsets={flat:[1,1,1,1,1],late:[.15,.35,1,1.6,1.9]};
function test(old){
 ck(old.out.length===108&&old.out.every(x=>x.fixed.length===32&&near(x.dyn.v-x.roll.v,x.vsRoll)&&near(x.dyn.v-x.no.v,x.vsNo)&&near(Math.max(...x.fixed),x.ref.v)),"Q049 reconciliation");
 const gap=Math.max(...old.out.map(x=>x.vsRoll));ck(near(gap,old.max_vs_roll.vsRoll),"Q049 max");
 return {n:old.out.length,gap};
}
function model(shape,channel,weights,prior){
 const b=bases[shape],L=channels[channel],W=wsets[weights],H=W.length;
 ck(L.flat().every(a=>near(sum(a),1)&&a.every(v=>v>=0)),"channels");
 function updates(q,a){
  return [0,1,2].map(y=>{const v=(1-q)*L[a][0][y],u=q*L[a][1][y];return [v+u,v+u?u/(v+u):0];}).filter(x=>x[0]>0);
 }
 const G=(q,a,t)=>W[t]*((1-q)*b[0][a]+q*b[1][a]), pick=(a,b)=>b>a+1e-12?1:0, gr=(q,t)=>pick(G(q,0,t),G(q,1,t));
 const cache=new Map();
 function gain(t,q,a,cont){
  if(t===H-1)return G(q,a,t);
  return G(q,a,t)+sum(updates(q,a).map(([m,p])=>m*V(t+1,p,cont)));
 }
 const select=(t,q,m)=>m==="greedy"?gr(q,t):pick(gain(t,q,0,m==="rollout"?"greedy":m),gain(t,q,1,m==="rollout"?"greedy":m));
 function V(t,q,m){
  const k=[t,q,m].join(",");
  if(cache.has(k))return cache.get(k);
  const v=gain(t,q,select(t,q,m),m);cache.set(k,v);return v;
 }
 function replay(m){
  let val=0,mass=0,n=0,early=0,root=select(0,prior,m),by=[0,0];
  function go(t,u,v){
   if(t===H){mass+=u+v;n++;return;}
   const q=v/(u+v),a=select(t,q,m);
   if(t===0&&a!==gr(q,t))early+=u+v;
   by[a]+=u+v;val+=W[t]*(u*b[0][a]+v*b[1][a]);
   for(let y=0;y<3;y++){const x=u*L[a][0][y],z=v*L[a][1][y];if(x+z>0)go(t+1,x,z);}
  }
  go(0,1-prior,prior);
  ck(near(val,V(0,prior,m))&&near(mass,1)&&near(sum(by),5),"exact replay plus downtime");
  return {val,n,early,root,by};
 }
 const greedy=replay("greedy"),rollout=replay("rollout"),exact=replay("exact"),or=sum(W)*((1-prior)*Math.max(...b[0])+prior*Math.max(...b[1]));
 ck(or>=exact.val-1e-9&&exact.val>=rollout.val-1e-9&&rollout.val>=greedy.val-1e-9,"bounds");
 if(shape==="dominated"||channel!=="one"&&channel!=="censored")ck(near(exact.val,greedy.val),"action-independent information or common optimum");
 return {shape,channel,weights,prior,greedy,rollout,exact,or,vs_greedy:exact.val-greedy.val,vs_rollout:exact.val-rollout.val,recovery_state_upper_gain:or-greedy.val};
}
function run50(old){
 const reconciliation=test(old), rows=[];
 for(const shape of Object.keys(bases))for(const channel of Object.keys(channels))for(const weights of Object.keys(wsets))for(const prior of [.25,.5,.75])rows.push({id:rows.length,...model(shape,channel,weights,prior)});
 const max=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a);
 return {reconciliation,config:{bases,channels,wsets,priors:[.25,.5,.75],accounting_horizon:100,downtime:5,formal:0,training:0},rows,n:rows.length,terminals:sum(rows.map(x=>x.greedy.n+x.rollout.n+x.exact.n)),maxGreedy:max("vs_greedy"),maxRollout:max("vs_rollout"),oracle:max("recovery_state_upper_gain"),nonzero:rows.filter(x=>x.vs_rollout>1e-9).length};
}

const old=JSON.parse(readFileSync(new URL("../Q049-CONFIRMATION-VALUE/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run50(old),null,2));
