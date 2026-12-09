import {readFileSync} from "node:fs";

const check=(v,s)=>{if(!v)throw Error(s);},sum=a=>a.reduce((s,x)=>s+x,0),near=(a,b)=>Math.abs(a-b)<1e-9;
function old(Q,raw){
 return raw.map((csv,j)=>{const a=csv.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split(",")),s=j?Q.max_vs_fixed:Q.max_vs_rollout;
 check(a.length===4096&&new Set(a.map(x=>x[0])).size===4096&&near(sum(a.map(x=>+x[1])),1),"Q048 raw probabilities");
 const val=[8,9,10].map(k=>sum(a.map(x=>+x[1]*+x[k])));
 check([s.dyn,s.roll,s.fixed[s.fi]].every((x,i)=>near(x,val[i])),"Q048 exact gains");return val;});
}
const shapes={small:{b:[[.45,.40],[.40,.45]],scale:[1,1,1,1,1]},large:{b:[[1.55,.12],[.12,1.55]],scale:[1,1,1,1,1]},early_cheap:{b:[[1.55,.12],[.12,1.55]],scale:[.20,.45,1,1.6,1.8]},shared:{b:[[1.55,.20],[.80,.70]],scale:[.20,.45,1,1.6,1.8]}};
function model(prior,free,probe,shape){
 const {b,scale}=shapes[shape],N=5,M=new Map(),acts=[],lookup=(t,e,f,mask)=>[t,e,f,mask].join(",");
 const q=(e,f)=>{const o=prior/(1-prior)*(free/(1-free))**e*(probe/(1-probe))**f;return o/(1+o);};
 const py=(z,a)=>a*z+(1-a)*(1-z);
 const benefits=(t,p)=>b[0].map((v,i)=>scale[t]*((1-p)*v+p*b[1][i]));
 const ri=(t,e,f,a)=>{const p=q(e,f);return a===2?0:benefits(t,p)[a];};
 const recovery=(t,e,f)=>{const r=benefits(t,q(e,f));return r[1]>r[0]+1e-12?1:0;};
 function next(t,e,f,mask){
  if(t===N-1)return 0;
  const w=py(q(e,f),free);
  return w*opt(t+1,e+1,f,mask)+(1-w)*opt(t+1,e-1,f,mask);
 }
 const av=(t,e,f,m,a)=>{
   if(a<2)return ri(t,e,f,a)+next(t,e,f,m);
   const w=py(q(e,f),probe);
   return w*next(t,e,f+1,m)+(1-w)*next(t,e,f-1,m);
 };
 function opt(t,e,f,mask){
  const k=lookup(t,e,f,mask);if(M.has(k))return M.get(k);
  const r=recovery(t,e,f);let v;
  if(mask>=0) v=av(t,e,f,mask,mask>>t&1?2:r);
  else v=Math.max(av(t,e,f,mask,r),av(t,e,f,mask,2));
  M.set(k,v);return v;
 }
 const start=m=>py(prior,free)*opt(0,1,0,m)+(1-py(prior,free))*opt(0,-1,0,m);
 const fixed=Array.from({length:2**N},(_,m)=>start(m)),best=fixed.reduce((j,x,i)=>x>fixed[j]+1e-12?i:j,0);
 const decision=(t,e,f,type)=>{
  const r=recovery(t,e,f);
  if(Number.isInteger(type))return type>>t&1?2:r;
  if(type==="optimal")return av(t,e,f,-1,2)>av(t,e,f,-1,r)+1e-12?2:r;
  let a=r,v=-1;
  for(let i=0;i<2**(N-t);i++){const m=i<<t,z=opt(t,e,f,m),j=i&1?2:r;if(z>v+1e-12){a=j;v=z;}}return a;
 };
 function replay(type){
  let v=0,nProbe=0,first=0,mass=0,leaves=0;
  function visit(t,e,f,z,m,P){
   if(t===N){mass+=m;leaves++;check(P.length===N,"every path consumes five slots");return;}
   for(const y of [-1,1]){
    const ee=e+y,w=m*((y===1)===!!z?free:1-free);
    const a=decision(t,ee,f,type);
    if(a===2){
      nProbe+=w;if(t===0)first+=w;
      for(const h of [-1,1])visit(t+1,ee,f+h,z,w*((h===1)===!!z?probe:1-probe),P+a);
    }else{v+=w*scale[t]*b[z][a];visit(t+1,ee,f,z,w,P+a);}
   }
  }
  visit(0,0,0,0,1-prior,"");visit(0,0,0,1,prior,"");check(near(mass,1),"mass");return {v,nProbe,first,leaves};
 }
 const dyn=replay("optimal"),roll=replay("rollout"),ref=replay(best),no=replay(0);
 const oracle=sum(scale)*((1-prior)*Math.max(...b[0])+prior*Math.max(...b[1]));
 check(near(dyn.v,start(-1))&&near(ref.v,fixed[best])&&near(no.v,fixed[0]),"hidden path replay matches belief DP");
 check(dyn.v+1e-9>=roll.v&&roll.v+1e-9>=ref.v&&ref.v+1e-9>=no.v&&oracle+1e-9>=dyn.v,"dominance");
 if(probe===.5||shape==="shared")check(near(dyn.v,no.v)&&near(dyn.nProbe,0),"uninformative decision controls");
 return {prior,free,probe,shape,best,fixed,dyn,roll,ref,no,oracle,vsRoll:dyn.v-roll.v,vsNo:dyn.v-no.v,vsFixed:dyn.v-ref.v,nStates:M.size};
}
function run49(Q,raw){
 const replay=old(Q,raw),out=[];
 for(const shape of Object.keys(shapes))for(const prior of [.25,.5,.75])for(const free of [.5,.6,.75])for(const probe of [.5,.75,.95])out.push({id:out.length,...model(prior,free,probe,shape)});
 const arg=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {replay,out,shapes,max_vs_roll:arg("vsRoll"),max_vs_no:arg("vsNo"),max_vs_fixed:arg("vsFixed"),n:out.length,leaves:sum(out.map(x=>sum([x.no,x.ref,x.roll,x.dyn].map(k=>k.leaves)))),screen:{margin:1,roll:out.filter(x=>x.vsRoll>=1).length,fixed:out.filter(x=>x.vsFixed>=1).length,no:out.filter(x=>x.vsNo>=1).length},training:0,formal:0};
}

const get=n=>readFileSync(new URL("../Q048-TIMING-PROTECTION/"+n,import.meta.url),"utf8");
console.log(JSON.stringify(run49(JSON.parse(get("summary.json")),["rollout","fixed"].map(x=>get("paths-max-"+x+".csv"))),null,2));
