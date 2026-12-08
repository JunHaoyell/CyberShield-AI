import {CFG,uniform} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const H=8, STEPS=96, TAPES=20;
const must=(p,m)=>{if(!p)throw Error(m);};
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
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
function cdf(x){let s=0;return x.map(y=>s+=y);}
function sample(F,u){let l=0,r=F.length-1;while(l<r){const mid=(l+r)>>1;if(u<F[mid])r=mid;else l=mid+1;}return l;}
const hazards=[0,.02,.15,.5];
const regimes=[["constant",()=>0],["persistent",()=>.02],["fast",()=>.15],["iid",()=>.5],["variable",t=>t<48?.02:.35]];
function runQ016(){
 const tests=[], test=(name,fn)=>{fn();tests.push(name);};
 test("manual Bayes posterior and next-step hazard",()=>{
  const v=filt(.8,.25,.75,.25);
  must(Math.abs(v.p-.65)<1e-12&&Math.abs(v.q-.4875/.575)<1e-12,"Bayes");
 });
 test("iid latent mode resets to half",()=>{
  const a=filt(.001,.25,.75,.5),b=filt(.999,.25,.75,.5);
  must(a.p===.5&&JSON.stringify(a)===JSON.stringify(b),"iid");
 });
 test("uninformative prefix preserves predicted regime",()=>{
  const a=filt(.8,.3,.3,.2);
  must(Math.abs(a.p-a.q)<1e-12,"uninformative");
 });
 test("each filtering step agrees with exhaustive latent mode paths",()=>{
  const pairs=[[.2,.84],[.76,.4],[.1,.3],[.5,.13]],h=.17;
  let q=.5,Z=1;
  for(const [a,b] of pairs){const x=filt(q,a,b,h);q=x.q;Z*=x.z;}
  let a=0,b=0;
  for(let k=0;k<16;k++){let p=.5;for(let i=0;i<4;i++){const z=(k>>i)&1;p*=pairs[i][z];if(i&&z!==((k>>(i-1))&1))p*=h;else if(i)p*=1-h;}
   a+=p;if(k&8)b+=p;}
  must(Math.abs(a-Z)<1e-14&&Math.abs(b/a-q)<1e-14,"path");
 });
 const methods=["nominal","static_half","fixed_window8","bayes_constant","hazard_mixture","known_hazard_reference"];
 const records=[],keys=new Set(),byTape=[];
 for(const [i,n] of CFG.entries()){
  const P=[0,1].map(z=>[0,1].map(s=>dist(variant(n,z?"sensor":"nominal"),s,H,0)));
  const F=P.map(p=>p.map(cdf));
  must(F.flat().every(p=>Math.abs(p.at(-1)-1)<1e-12),"distribution sum");
  for(const [j,[regime,h]] of regimes.entries())for(let k=0;k<TAPES;k++){
   const seed=482100000+i*400003+j*53003+k*113;
   must(!keys.has(seed),"seed reused");keys.add(seed);
   const rand=uniform(seed);let z=+(rand()<.5),q0=.5,qr=.5,Q=hazards.map(()=>.5),W=hazards.map(()=>.25),recent=[],loss=methods.map(()=>0),err=methods.map(()=>0);
   for(let t=0;t<STEPS;t++){
    const hh=h(t);
    if(t>0&&rand()<hh)z=1-z;
    const x=sample(F[z][0],rand()),y=sample(F[z][1],rand());
    const [l0,l1]=P.map(p=>p[0][x]*p[1][y]);
    const wall=Q.map((q,u)=>filt(q,l0,l1,hazards[u]));
    const mix={p:wall.reduce((s,a,u)=>s+W[u]*a.p,0),z:wall.reduce((s,a,u)=>s+W[u]*a.z,0)};
    const ref=filt(qr,l0,l1,hh);
    const fs=[pred(0,l0,l1),pred(.5,l0,l1),pred(fromOdds(recent.reduce((a,b)=>a+b,0)),l0,l1),filt(q0,l0,l1,0),mix,ref];
    must(fs.every(f=>f.z>0&&f.p>=0&&f.p<=1+1e-12),"probability");
    fs.forEach((f,u)=>{loss[u]-=Math.log(f.z);err[u]+=(f.p-z)**2;});
    records.push({fixture:n.id,regime,seed,t,truth:z,alert0:x,alert1:y,...Object.fromEntries(methods.map((m,u)=>[m,fs[u].p]))});
    q0=fs[3].q;qr=ref.q;Q=wall.map(a=>a.q);W=wall.map((a,u)=>W[u]*a.z/mix.z);
    must(Math.abs(W.reduce((a,b)=>a+b,0)-1)<1e-12,"weight norm");
    recent.push(Math.log(l1/l0));if(recent.length>8)recent.shift();
   }
   byTape.push({fixture:n.id,regime,seed,...Object.fromEntries(methods.flatMap((m,u)=>[[m+"_nll",loss[u]/STEPS],[m+"_brier",err[u]/STEPS]]))});
  }
 }
 const summaries=regimes.map(([regime])=>{
  const a=byTape.filter(r=>r.regime===regime);
  return {regime,tapes:a.length,...Object.fromEntries(methods.map(m=>[m,{nll:mean(a.map(r=>r[m+"_nll"])),brier:mean(a.map(r=>r[m+"_brier"]))}]))};
 });
 test("first prediction independent of observed prefix",()=>{
  must(records.filter(x=>x.t===0).every(x=>methods.slice(1).every(m=>x[m]===.5)),"prefix leak");
 });

 const intervals=regimes.flatMap(([regime],j)=>["static_half","fixed_window8"].map((m,u)=>{
   const pool=CFG.map(c=>byTape.filter(x=>x.fixture===c.id&&x.regime===regime).map(x=>x.hazard_mixture_nll-x[m+"_nll"]));
   const rng=uniform(483900007+j*503+u*71),res=[];
   for(let b=0;b<2000;b++)res.push(mean(pool.flatMap(p=>p.map(()=>p[Math.floor(rng()*p.length)]))));
   res.sort((a,b)=>a-b);
   return {regime,baseline:m,delta:mean(pool.flat()),p2_5:res[49],p97_5:res[1949]};
 }));
 return {intervals,H,STEPS,TAPES,tests,hazards,methods,records,byTape,summaries};
}
console.log(JSON.stringify(runQ016()));
