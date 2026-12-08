import {readFileSync} from "node:fs";
import {T,CFG,tape,uniform,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
function diagnose(frozen, archive){
 const SPECS=[{lambda:.20,alpha:.17},{lambda:.5,alpha:.17},{lambda:.8,alpha:.17},{lambda:.5,alpha:.28}];
 const seeds=[125071,125073,125077,125079,125081,125083],N=384,M=80;
 const trainBase=213300000,calBase=216300000,evalBase=219300000;
 const ck=(x,m)=>{if(!x)throw Error(m);},mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const key=(o,i)=>[i,Math.min(3,Math.floor(o.t/25)),o.balance,o.lock?1:0,...o.belief.map(x=>Math.min(3,Math.floor(x*4)))].join(":");
 const zero=()=>[0,0,0],row=(Q,k)=>Q.get(k)??zero();
 function greedy(q,mask){
   let a=0;for(let i=1;i<3;i++)if(mask[i]&&q[i]>q[a]+1e-12)a=i;return a;
 }
 function budgetRule(price){
   return (o,c)=>{
     let sel=0,best=0;
     for(let i=0;i<2;i++)if(o.mask[i+1]){
       const span=Math.min(o.ticksLeft,10),decay=c.stay[i]-c.p[i];
       let mult=0;for(let k=0;k<span;k++)mult+=decay**k;
       const value=o.belief[i]*c.eff[i]*c.w[i]*mult;
       const opportunity=price*c.dur[i]*(.35+Math.min(2,o.ticksLeft/(20*(o.balance+.5))))+.08*c.cool[i];
       if(value-opportunity>best){sel=i+1;best=value-opportunity;}
     }
     return sel;
   };
 }
 const cheapest=(o,c)=>{const q=[1,2].filter(x=>o.mask[x]);return q.sort((a,b)=>c.dur[a-1]-c.dur[b-1])[0]??0;};
 const rules=[["never",none],["fill",cheapest],["immediate24",immediate(.24)],["immediate48",immediate(.48)],
 ["persist28",persistence(.28)],["persist48",persistence(.48)],...[.2,.4,.7,1.1].map(q=>["opportunity_"+q,budgetRule(q)])];
 function train(spec,seed,trainSeeds){
   const rng=uniform(seed),Q=new Map(),visits=new Map();
   for(let k=0;k<N;k++){
     const i=k%CFG.length,st=trainSeeds[k],events=[];
     const rollout=episode(CFG[i],tape(st),o=>{
       const state=key(o,i),allowed=[0,1,2].filter(a=>o.mask[a]);
       const epsilon=.38-.30*k/(N-1);
       const action=rng()<epsilon?allowed[Math.floor(rng()*allowed.length)]:greedy(row(Q,state),o.mask);
       const n=visits.get(state)??[0,0,0];n[action]++;visits.set(state,n);
       events.push({state,mask:o.mask,action});return action;
     },{trace:true});
     ck(events.length===T&&rollout.hist.length===events.length,"training transition shape");
     for(let t=events.length-1;t>=0;t--){
       const s=events[t],h=rollout.hist[t],q=row(Q,s.state);
       ck(s.action===h.a&&s.mask[s.action],"sample mask");
       const n=events[t+1],v=n?row(Q,n.state)[greedy(row(Q,n.state),n.mask)]:0;
       const target=-h.risk-spec.lambda*h.down+.985*v;
       q[s.action]+=spec.alpha*(target-q[s.action]);Q.set(s.state,q);
     }
   }
   return {Q,visits};
 } const D=96, base=222300000, low=4, out=[], replay=[], registry=Object.fromEntries(rules);
 function evaluate(i,U,Q,V,rule){
   const events=[];
   const z=episode(CFG[i],U,o=>{
     const s=key(o,i), q=Q?row(Q,s):[0,0,0], n=V?.get(s)??[0,0,0];
     const a=Q?greedy(q,o.mask):0, can=o.mask[1]||o.mask[2], sub=can&&n[a]<low;
     const change=rule&&(!Q||sub)?rule(o,CFG[i]):a;
     events.push({a,change,can,sub,optimism:can&&n[a]===0&&q[a]===0&&q.some((v,j)=>o.mask[j]&&n[j]>0&&v<0)});
     return change;
   },{trace:true});
   const e=events.filter(x=>x.can), f=z.hist.find(x=>x.a>0);
   return {r:z.risk,d:z.downtime,early:z.hist.slice(0,25).reduce((v,h)=>v+h.down,0),first:f?.t??100,
      editable:e.length,unsupported:e.filter(x=>x.sub).length,optimistic:e.filter(x=>x.optimism).length,changes:events.filter(x=>x.a!==x.change).length};
 }
 function mix(a,b,w){
   return Object.fromEntries(["r","d","early","first","changes"].map(k=>[k,(1-w)*a[k]+w*b[k]]));
 }
 const seedSet=new Set();
 for(const [k,z] of frozen.entries()){
   const re=train(SPECS[archive.selected],seeds[k],Array.from({length:N},(_,t)=>trainBase+k*4099+t*7));
   ck(z.k===k&&JSON.stringify([...re.Q])===JSON.stringify(z.table),"frozen table equality");
   const visits=[...re.visits.values()].reduce((p,n)=>p+n[0]+n[1]+n[2],0);
   ck(visits===N*T,"training visits");
   replay.push({fit:seeds[k],states:re.Q.size,training_decisions:visits});
   for(let i=0;i<CFG.length;i++){
     const p=archive.candidates.find(x=>x.j===archive.selected&&x.k===k&&x.i===i)?.blend;
     ck(p&&registry[p.lo]&&registry[p.hi],"frozen comparator weights");
     const lo=registry[p.lo],hi=registry[p.hi];
     for(let j=0;j<D;j++){
       const seed=base+i*4057+j*73,U=tape(seed);seedSet.add(seed);
       const l=evaluate(i,U,re.Q,re.visits,null);
       const bl=evaluate(i,U,null,null,lo),bh=lo===hi?bl:evaluate(i,U,null,null,hi),b=mix(bl,bh,p.w);
       const gl=evaluate(i,U,re.Q,re.visits,lo),gh=lo===hi?gl:evaluate(i,U,re.Q,re.visits,hi),g=mix(gl,gh,p.w);
       ck([l.d,b.d,g.d].every(x=>x<=5+1e-12),"cap");
       out.push({fit:seeds[k],scenario:CFG[i].id,seed,learned_r:l.r,learned_d:l.d,learned_early:l.early,learned_first:l.first,
          editable:l.editable,unsupported:l.unsupported,zero_optimistic:l.optimistic,rule_r:b.r,rule_d:b.d,rule_early:b.early,rule_first:b.first,
          guard_r:g.r,guard_d:g.d,guard_early:g.early,guard_first:g.first,guard_changes:g.changes});
     }
   }
 }
 ck(seedSet.size===CFG.length*D&&out.length===seedSet.size*seeds.length,"paired tapes");
 const add=(xs,k)=>xs.reduce((s,p)=>s+p[k],0),avg=(xs,k)=>add(xs,k)/xs.length;
 const summary=["pooled",...CFG.map(x=>x.id)].map(s=>{
   const a=s==="pooled"?out:out.filter(x=>x.scenario===s);
   return {scenario:s,rows:a.length,learnerRisk:avg(a,"learned_r"),ruleRisk:avg(a,"rule_r"),guardRisk:avg(a,"guard_r"),
      learnerDowntime:avg(a,"learned_d"),ruleDowntime:avg(a,"rule_d"),guardDowntime:avg(a,"guard_d"),
      learnerEarly:avg(a,"learned_early"),ruleEarly:avg(a,"rule_early"),guardEarly:avg(a,"guard_early"),
      learnerFirst:avg(a,"learned_first"),ruleFirst:avg(a,"rule_first"),
      supportGap:add(a,"unsupported")/add(a,"editable"),optimismGap:add(a,"zero_optimistic")/add(a,"editable"),guardChanges:avg(a,"guard_changes")};
 });
 return {D,base,low,replay,summary,out};
}
const q010="../Q010-TABULAR-ALLOCATION-PILOT/";
const local=p=>JSON.parse(readFileSync(new URL(q010+p,import.meta.url),"utf8"));
const archive=local("calibration.json"), frozen=archive.fitSeeds.map(x=>local("fits/seed-"+x+".json"));
console.log(JSON.stringify(diagnose(frozen,archive),null,2));
