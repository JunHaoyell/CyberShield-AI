import {CFG} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
const H=6, ACCOUNTING=20, PRICES=[0,.05,.10,.20,.35,.6,.9,1.3,1.8,2.5,4,8,20], EPS=1e-10;
const ck=(p,m)=>{if(!p)throw Error(m);};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const mul=(a,w)=>a.map(v=>v*w);
function sensors(cfg,v){const clip=x=>Math.max(.01,Math.min(.99,x));return {sens:cfg.sens.map(x=>clip(x-.13*v)),fp:cfg.fp.map(x=>clip(x+.09*v))};}
function next(c,p){return p.map((b,i)=>c.p[i]+(c.stay[i]-c.p[i])*b);}
function after(p,x,o){
 const x0=p.map((b,i)=>b*(o&(1<<i)?x.sens[i]:1-x.sens[i]));
 const x1=p.map((b,i)=>(1-b)*(o&(1<<i)?x.fp[i]:1-x.fp[i]));
 return {p:x0.map((v,i)=>v/(v+x1[i])),L:(x0[0]+x1[0])*(x0[1]+x1[1])};
}
function tree(c,H,delta,q0,initial){
 const sm=[sensors(c,0),sensors(c,delta)],avg={sens:sm[0].sens.map((x,i)=>x*(1-q0)+q0*sm[1].sens[i]),fp:sm[0].fp.map((x,i)=>x*(1-q0)+q0*sm[1].fp[i])};
 function expand(t,q,p0,p1,pA){
  if(t===H)return [];
  return Array.from({length:4},(_,o)=>{
   const a=after(p0,sm[0],o),b=after(p1,sm[1],o),u=after(pA,avg,o);
   const L=(1-q)*a.L+q*b.L,Q=q*b.L/L;
   const gain=[0,1].map(i=>{let fac=0;for(let r=0;r<H-t;r++)fac+=(c.stay[i]-c.p[i])**r;return fac*c.w[i]*c.eff[i];});
   const real=gain.map((g,i)=>g*(a.p[i]*(1-Q)+b.p[i]*Q)), approx=gain.map((g,i)=>g*u.p[i]);
   return {L,Lap:u.L,real,approx,kids:expand(t+1,Q,next(c,a.p),next(c,b.p),next(c,u.p))};
  });
 }
 return expand(0,q0,initial,initial,initial);
}
function solve(nodes,lambda,mode){
 let actual=[0,0],intern=[0,0];
 for(const n of nodes){
   const cont=solve(n.kids,lambda,mode);
   let a=0, val=cont.intern[0]-lambda*cont.intern[1],modelGain=n[mode];
   for(const z of [1,2])if(modelGain[z-1]-lambda>val+1e-13){a=z;val=modelGain[z-1]-lambda;}
   actual=add(actual,mul(a?[n.real[a-1],1]:cont.actual,n.L));
   intern=add(intern,mul(a?[modelGain[a-1],1]:cont.intern,mode==="real"?n.L:n.Lap));
 }
 return {actual,intern};
}
function compare(c,q,delta){
 const g=tree(c,H,delta,q,[.12,.18]);
 const full=PRICES.map(price=>({price,v:solve(g,price,"real").actual})),short=PRICES.map(price=>({price,v:solve(g,price,"approx").actual}));
 for(const [i,F] of full.entries()){
  const [r,d]=short[i].v;
  ck(F.v[0]-F.price*F.v[1]+EPS>=r-F.price*d,"exact dominance");
 }
 return short.map(({price,v:[gain,d]})=>{
  let low=-Infinity;
  for(const L of full)for(const R of full){
   if(L.v[1]>d+EPS||R.v[1]<d-EPS)continue;
   if(R.v[1]-L.v[1]<EPS){if(Math.abs(L.v[1]-d)<EPS)low=Math.max(low,L.v[0],R.v[0]);continue;}
   const w=Math.max(0,Math.min(1,(d-L.v[1])/(R.v[1]-L.v[1])));
   low=Math.max(low,(1-w)*L.v[0]+w*R.v[0]);
  }
  const up=Math.min(...full.map(({price:v,v:[r,a]})=>r+v*(d-a)));
  ck(Number.isFinite(low)&&up+EPS>=Math.max(low,gain),"frontier bounds");
  return {scene:c.id,q,delta,price,gain,downtime:d,improvLower:Math.max(0,low-gain),improvUpper:Math.max(0,up-gain)};
 });
}
function runQ018(){
 const tests=[],test=(name,fn)=>{fn();tests.push(name);};
 test("probability normalization throughout binary-mode tree",()=>{
  const every=N=>!N.length||(Math.abs(N.reduce((s,n)=>s+n.L,0)-1)<EPS&&Math.abs(N.reduce((s,n)=>s+n.Lap,0)-1)<EPS&&N.every(n=>every(n.kids)));
  ck(every(tree(CFG[0],H,1,.25,[.12,.18])),"likelihood");
 });
 test("one-step solution agrees with hand optimization over observed outcome",()=>{
  const c=CFG[1],g=tree(c,1,1,.25,[.12,.18]);
  for(const p of PRICES){let g0=0,d=0;for(const n of g){const v=Math.max(...n.real);if(v>p+1e-13){g0+=v*n.L;d+=n.L;}}
   const [a,b]=solve(g,p,"real").actual;ck(Math.abs(a-g0)<EPS&&Math.abs(b-d)<EPS,"one step");}
 });
 test("identical emissions yield identical policies and risk",()=>{
  const g=tree(CFG[2],H,0,.5,[.12,.18]);
  for(const p of PRICES){const a=solve(g,p,"real").actual,b=solve(g,p,"approx").actual;ck(a.every((v,i)=>Math.abs(v-b[i])<EPS),"null shift");}
 });
 test("mode reveals at point-mass prior, while prohibitive price gives no action",()=>{
  const g=tree(CFG[3],H,1,1,[.12,.18]);
  for(const p of PRICES){const a=solve(g,p,"real").actual,b=solve(g,p,"approx").actual;ck(a.every((v,i)=>Math.abs(v-b[i])<EPS),"known mode");}
  ck(solve(g,20,"real").actual.every(v=>v===0),"zero act");
 });
 const rows=CFG.flatMap(c=>[.25,.5,.75].flatMap(q=>[.5,1,1.5].flatMap(d=>compare(c,q,d))));
 return {tests,H,ACCOUNTING,prices:PRICES,rows};
}
console.log(JSON.stringify(runQ018()));
