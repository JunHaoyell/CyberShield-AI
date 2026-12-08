import {T,B,CFG,tape,posterior,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
function runStudy(){
const EPS=1e-10,M=48, prices=[.25,.65,1.1], depths=[1,2];
const ck=(p,m)=>{if(!p)throw Error(m)},mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
function mask(c,t,b,l,H){return [0,...[1,2].filter(a=>!l&&c.dur[a-1]<=b&&c.dur[a-1]<=H-t)];}
function forward(c,p,a){
 const q=p.slice();if(a)q[a-1]*=1-c.eff[a-1];
 return {r:q[0]*c.w[0]+q[1]*c.w[1],p:q.map((x,i)=>c.p[i]+(c.stay[i]-c.p[i])*x)};
}
function plan(c,lambda,H=T){
 const L=Math.max(...c.dur.map((d,i)=>d+c.cool[i]))+1,N=(H+1)*(B+1)*L*4;
 const V=new Float64Array(N),idx=(t,b,l,x)=>(((t*(B+1)+b)*L+l)<<2)+x;
 function ev(t,b,l,p){
  const [u,v]=p;
  return (1-u)*(1-v)*V[idx(t,b,l,0)]+u*(1-v)*V[idx(t,b,l,1)]+(1-u)*v*V[idx(t,b,l,2)]+u*v*V[idx(t,b,l,3)];
 }
 function transition(a,b,l){
  const d=a?c.dur[a-1]:0;return [d,b-d,a?d+c.cool[a-1]-1:Math.max(0,l-1)];
 }
 for(let t=H-1;t>=0;t--)for(let b=0;b<=B;b++)for(let l=0;l<L;l++)for(let x=0;x<4;x++){
   let best=Infinity;
   for(const a of mask(c,t,b,l,H)){
    const f=forward(c,[x&1,x>>1],a),[d,br,lr]=transition(a,b,l);
    best=Math.min(best,f.r+lambda*d+ev(t+1,br,lr,f.p));
   }
   V[idx(t,b,l,x)]=best;
 }
 function forecast(t,b,l,p,k){
   if(t===H)return 0;
   if(!k)return ev(t,b,l,p);
   const s=p.map((x,i)=>x*c.sens[i]+(1-x)*c.fp[i]);
   let z=0;
   for(let a=0;a<4;a++){
     const u=a&1,v=a>>1,px=(u?s[0]:1-s[0])*(v?s[1]:1-s[1]);
     if(px>0)z+=px*step(t,b,l,[posterior(p[0],u,c.sens[0],c.fp[0]),posterior(p[1],v,c.sens[1],c.fp[1])],k).value;
   }
   return z;
 }
 function step(t,b,l,p,k){
   let a=0,best=Infinity;
   for(const j of mask(c,t,b,l,H)){
     const f=forward(c,p,j),[d,br,lr]=transition(j,b,l);
     const z=f.r+lambda*d+forecast(t+1,br,lr,f.p,k-1);
     if(z<best-EPS){a=j;best=z;}
   }
   return {action:a,value:best};
 }
 return {bound:(t,b,l,p)=>ev(t,b,l,p),exact:(t,b,l,p)=>forecast(t,b,l,p,H-t),
   policy:k=>o=>{ck(mask(c,o.t,o.balance,o.lock,H).every(a=>o.mask[a]),"model / simulator mask");return step(o.t,o.balance,o.lock,o.belief,k).action;}};
}
const tests=[];
const test=(name,f)=>{f();tests.push(name);};
test("expected synthetic repair and transition",()=>{
 const c={...CFG[0],p:[0,0],stay:[1,1],eff:[1,1],w:[1,2]};
 const z=forward(c,[1,1],2);ck(z.r===1&&z.p[0]===1&&z.p[1]===0,"manual repair");
});
test("full information relaxation lower bound on exact two-step beliefs",()=>{
 for(const c of CFG)for(const p of [[.1,.2],[.5,.4],[1,0]])for(const b of [0,1,2]){
   const P=plan(c,.65,2);
   ck(P.bound(0,b,0,p)<=P.exact(0,b,0,p)+1e-9,"relaxation");
   if(!b)ck(Math.abs(P.bound(0,b,0,p)-P.exact(0,b,0,p))<1e-9,"zero budget");
 }
});
test("perfect observations attain full-information value",()=>{
 for(const c of CFG){
  const P=plan({...c,sens:[1,1],fp:[0,0]},.75,3);
  ck(Math.abs(P.bound(0,4,0,[.3,.4])-P.exact(0,4,0,[.3,.4]))<1e-9,"perfect case");
 }
});
test("model misses and false alerts remain causal",()=>{
 const c=CFG[0],P=plan(c,.65).policy(2),u=tape(241421800),cut=27;
 const a=episode(c,u,P,{trace:true}).hist.slice(0,cut);
 const b=episode(c,u.map((x,i)=>i<cut?x:x.map(z=>1-z)),P,{trace:true}).hist.slice(0,cut);
 ck(JSON.stringify(a)===JSON.stringify(b),"future change");
});
function opp(p){return (o,c)=>{
 let a=0,best=0;
 for(let i=0;i<2;i++)if(o.mask[i+1]){
  let h=0;for(let t=0;t<Math.min(10,o.ticksLeft);t++)h+=(c.stay[i]-c.p[i])**t;
  const score=o.belief[i]*c.eff[i]*c.w[i]*h-p*c.dur[i]*(.35+Math.min(2,o.ticksLeft/(20*(o.balance+.5))))-.08*c.cool[i];
  if(score>best){a=i+1;best=score;}
 }
 return a;
};}
const fill=(o,c)=>[1,2].filter(a=>o.mask[a]).sort((a,b)=>c.dur[a-1]-c.dur[b-1])[0]??0;
const rules=[["never",none],["fill",fill],["im24",immediate(.24)],["im48",immediate(.48)],
 ["persist28",persistence(.28)],["persist48",persistence(.48)],...[.2,.4,.7,1.1].map(x=>["opp_"+x,opp(x)])];
const all=[],raw=[],bounds=[],matchLog=[];
for(const [i,c] of CFG.entries()){
 const keys=(base)=>Array.from({length:M},(_,j)=>base+i*16981+j*53);
 const cal=keys(241500000),dev=keys(244600000);
 ck(new Set([...cal,...dev]).size===2*M,"split");
 const score=(p,keys)=>{
   const rows=keys.map(seed=>episode(c,tape(seed),p));
   ck(rows.every(z=>z.downtime<=B),"no pathwise breach");
   return {rows,r:mean(rows.map(z=>z.risk)),d:mean(rows.map(z=>z.downtime))};
 };
 const rc=rules.map(([name,p])=>({name,...score(p,cal)}));
 const re=rules.map(([name,p])=>({name,...score(p,dev)}));
 function mix(d){
   let m=null;
   for(const a of rc)for(const b of rc){
     if(a.d>d+EPS||b.d<d-EPS)continue;
     const w=b.d-a.d>EPS?(d-a.d)/(b.d-a.d):0;
     if(w<-EPS||w>1+EPS)continue;
     const r=(1-w)*a.r+w*b.r;
     if(!m||r<m.r)m={a:a.name,b:b.name,w,r,d:(1-w)*a.d+w*b.d};
   }
   if(m)ck(Math.abs(m.d-d)<EPS,"exact mean calibration");
   return m;
 }
 for(const price of prices){
  const P=plan(c,price),lower=P.bound(0,B,0,[0,0]);
  bounds.push({scenario:c.id,price,full_information_scalar_lower:lower});
  for(const dep of depths){
   const p=P.policy(dep),cs=score(p,cal),m=mix(cs.d),vs=score(p,dev);
   matchLog.push({scenario:c.id,price,depth:dep,calRisk:cs.r,calDowntime:cs.d,match:m});
   if(!m)continue;
   const A=re.find(x=>x.name===m.a).rows,B=re.find(x=>x.name===m.b).rows;
   const v=vs.rows.map((x,j)=>({scenario:c.id,price,depth:dep,seed:dev[j],r:x.risk,d:x.downtime,rule_r:A[j].risk*(1-m.w)+B[j].risk*m.w,rule_d:A[j].downtime*(1-m.w)+B[j].downtime*m.w}));
   raw.push(...v);
   all.push({scenario:c.id,price,depth:dep,planRisk:vs.r,planD:vs.d,pairedRiskDelta:mean(v.map(x=>x.r-x.rule_r)),pairedDowntimeDelta:mean(v.map(x=>x.d-x.rule_d)),relaxationPlugInGap:vs.r+price*vs.d-lower});
  }
 }
}
return {tests,all,raw,bounds,matchLog,M};
}
console.log(JSON.stringify(runStudy(),null,2));
