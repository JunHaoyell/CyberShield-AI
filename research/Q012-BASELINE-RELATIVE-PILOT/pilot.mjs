import {T,CFG,tape,uniform,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
function pilot(){
 const N=320,C=56,D=80,trainSeed=[33001,33007,33011,33013,33017,33019];
 const grid=[{cost:.35,n:3,u:.5},{cost:.65,n:3,u:.5},{cost:.65,n:5,u:.7},{cost:.9,n:5,u:.7}];
 const ck=(x,m)=>{if(!x)throw Error(m);},mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 function opp(p){return (o,c)=>{
  let a=0,best=0;
  for(let i=0;i<2;i++)if(o.mask[i+1]){
   let h=0;for(let t=0;t<Math.min(10,o.ticksLeft);t++)h+=(c.stay[i]-c.p[i])**t;
   const score=o.belief[i]*c.eff[i]*c.w[i]*h-p*c.dur[i]*(.35+Math.min(2,o.ticksLeft/(20*(o.balance+.5))))-.08*c.cool[i];
   if(score>best){a=i+1;best=score;}
  }
  return a;
 };}
 const base=opp(.7),fill=(o,c)=>[1,2].filter(a=>o.mask[a]).sort((a,b)=>c.dur[a-1]-c.dur[b-1])[0]??0;
 const rules=[["never",none],["fill",fill],["im24",immediate(.24)],["im48",immediate(.48)],
  ["persist28",persistence(.28)],["persist48",persistence(.48)],...[.2,.4,.7,1.1].map(p=>["opp_"+p,opp(p)])];
 function key(o,i,b){return [i,Math.min(2,Math.floor(o.t/34)),Math.min(2,Math.floor(o.balance/2)),...o.belief.map(x=>Math.min(2,Math.floor(x*3))),b].join(":");}
 const tuple=(n=0,r=0,d=0,rr=0,rd=0,dd=0)=>({n,r,d,rr,rd,dd});
 function incr(s,r,d){s.n++;s.r+=r;s.d+=d;s.rr+=r*r;s.rd+=r*d;s.dd+=d*d;}
 const replay=[];
 function train(k){
  const rng=uniform(trainSeed[k]),S=new Map();let probes=0,rewinds=0,noop=0;
  for(let j=0;j<N;j++){
   const i=j%CFG.length, cfg=CFG[i], tapeId=230100001+k*4021+j*13,U=tape(tapeId);
   const t0=Math.floor(rng()*T);let pivot=null;
   const b=episode(cfg,U,o=>{const a=base(o,cfg);if(o.t===t0)pivot={key:key(o,i,a),actions:o.mask,base:a};return a;});
   ck(pivot!==null,"pivot");
   for(let a=0;a<3;a++)if(pivot.actions[a]){
    if(a===pivot.base&&noop<8){
     const z=episode(cfg,U,o=>o.t===t0?a:base(o,cfg));
     ck(z.risk===b.risk&&z.downtime===b.downtime,"common random no-op identity");noop++;rewinds++;
    }
    if(a===pivot.base)continue;
    const z=episode(cfg,U,o=>o.t===t0?a:base(o,cfg));rewinds++;probes++;
    const h=S.get(pivot.key)??[tuple(),tuple(),tuple()];
    incr(h[a],z.risk-b.risk,z.downtime-b.downtime);S.set(pivot.key,h);
   }
  }
  replay.push({seed:trainSeed[k],baselineEpisodes:N,rewinds,probes,noop,keys:S.size});
  return S;
 }
 function policy(S,i,z){
   let changed=0;
   return (o,c)=>{
     const b=base(o,c);
     if(changed)return b;
     const h=S.get(key(o,i,b));
     if(!h)return b;
     let a=b,bound=0;
     for(let j=0;j<3;j++)if(j!==b&&o.mask[j]&&h[j].n>=z.n){
       const s=h[j],m=(s.r+z.cost*s.d)/s.n;
       const v=(s.rr+2*z.cost*s.rd+(z.cost**2)*s.dd-s.n*m*m)/(s.n-1);
       const upper=m+z.u*Math.sqrt(Math.max(0,v)/s.n);
       if(upper<bound){a=j;bound=upper;}
     }
     if(a!==b)changed++;
     return a;
   };
 }
 const sets=trainSeed.map((_,k)=>train(k));
 const inputs=(n,base)=>CFG.map((c,i)=>Array.from({length:n},(_,j)=>{const seed=base+i*8011+j*17;return {seed,U:tape(seed)};}));
 const ci=inputs(C,234200000),di=inputs(D,237300000);
 const uniq=new Set([...ci.flat(),...di.flat()].map(t=>t.seed));
 ck(uniq.size===CFG.length*(C+D),"independent calibration/development keys");
 const makeRule=(x,i)=>rules.map(([name,p])=>{
   const rows=x.map(q=>episode(CFG[i],q.U,p));
   return {name,rows,r:mean(rows.map(z=>z.risk)),d:mean(rows.map(z=>z.downtime))};
 });
 const rc=ci.map(makeRule);
 function match(points,d){
  let top=null;
  for(const a of points)for(const b of points){
   if(a.d>d+1e-10||b.d<d-1e-10)continue;
   const w=b.d-a.d>1e-10?(d-a.d)/(b.d-a.d):0;
   if(w<-1e-10||w>1+1e-10)continue;
   const r=a.r*(1-w)+b.r*w;
   if(!top||r<top.r)top={a:a.name,b:b.name,w,r,d:a.d*(1-w)+b.d*w};
  }
  if(top)ck(Math.abs(top.d-d)<1e-9,"matching");
  return top;
 }
 function evalOne(i,U,S,z){
   const p=policy(S,i,z);let changes=0, when=-1;
   const x=episode(CFG[i],U,(o,c)=>{
     const a=p(o,c);
     if(a!==base(o,c)){changes++;when=o.t;}
     return a;
   });
   ck(changes<=1,"one deviation maximum");
   return {...x,changes,when};
 }
 const calibration=[];
 for(const [j,z] of grid.entries())for(const [k,S] of sets.entries())for(let i=0;i<CFG.length;i++){
    const rows=ci[i].map(({U})=>evalOne(i,U,S,z)),d=mean(rows.map(t=>t.downtime)),r=mean(rows.map(t=>t.risk));
    calibration.push({j,k,i,d,r,deltaPolicy:mean(rows.map(t=>t.changes)),match:match(rc[i],d)});
 }
 const selection=grid.map((_,j)=>{const x=calibration.filter(y=>y.j===j);return {j,score:mean(x.map(y=>y.r+.45*y.d)),matched:x.filter(y=>y.match).length};})
    .sort((a,b)=>a.score-b.score||a.j-b.j);
 const winner=selection[0].j, rd=di.map(makeRule);
 const raw=[];
 for(const [k,S] of sets.entries())for(let i=0;i<CFG.length;i++){
    const m=calibration.find(x=>x.j===winner&&x.i===i&&x.k===k).match;
    const la=m?rd[i].find(x=>x.name===m.a).rows:null, lb=m?rd[i].find(x=>x.name===m.b).rows:null;
    const ba=rd[i].find(x=>x.name==="opp_0.7").rows;
    for(let j=0;j<D;j++){
     const {seed,U}=di[i][j],x=evalOne(i,U,S,grid[winner]);
     raw.push({fit:trainSeed[k],cfg:CFG[i].id,seed,r:x.risk,d:x.downtime,base_r:ba[j].risk,base_d:ba[j].downtime,
       mixture_r:m?la[j].risk*(1-m.w)+lb[j].risk*m.w:null,mixture_d:m?la[j].downtime*(1-m.w)+lb[j].downtime*m.w:null,changed:x.changes,when:x.when});
    }
 }
 const summarize=(w,s)=>{
   const z=w.filter(x=>x.mixture_r!==null);
   return {cfg:s,paired:z.length,policyMeanRisk:mean(z.map(x=>x.r)),baseMeanRisk:mean(z.map(x=>x.base_r)),ruleMeanRisk:mean(z.map(x=>x.mixture_r)),
     policyMeanD:mean(z.map(x=>x.d)),baseMeanD:mean(z.map(x=>x.base_d)),ruleMeanD:mean(z.map(x=>x.mixture_d)),changeRate:mean(z.map(x=>x.changed))};
 };
 const summary=[summarize(raw,"pooled"),...CFG.map(c=>summarize(raw.filter(x=>x.cfg===c.id),c.id))];
 return {grid,trainSeed,replay,selection,winner,calibration,summary,raw,archiveStats:sets.map((S,k)=>({seed:trainSeed[k],data:[...S]})),tapes:{fit:N,cal:C,comparison:D}};
}
console.log(JSON.stringify(pilot(),null,2));
