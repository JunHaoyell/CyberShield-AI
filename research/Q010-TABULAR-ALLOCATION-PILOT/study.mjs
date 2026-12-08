import {T,CFG,tape,uniform,episode,none,immediate,persistence} from "../Q009-MULTISTEP-RECOVERY-FIXTURE/model.mjs";
function study(){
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
   const rng=uniform(seed),Q=new Map();
   for(let k=0;k<N;k++){
     const i=k%CFG.length,st=trainSeeds[k],events=[];
     const rollout=episode(CFG[i],tape(st),o=>{
       const state=key(o,i),allowed=[0,1,2].filter(a=>o.mask[a]);
       const epsilon=.38-.30*k/(N-1);
       const action=rng()<epsilon?allowed[Math.floor(rng()*allowed.length)]:greedy(row(Q,state),o.mask);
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
   return Q;
 }
 const stageKeys=new Set(), add=k=>{ck(!stageKeys.has(k),"stage seed collision");stageKeys.add(k);return k;};
 const baseTrain=seeds.map((s,i)=>Array.from({length:N},(_,k)=>add(trainBase+i*4099+k*7)));
 const makeInputs=base=>CFG.map((c,i)=>Array.from({length:M},(_,j)=>{const seed=add(base+i*4021+j*31);return {seed,U:tape(seed)};}));
 const cal=makeInputs(calBase),evaluation=makeInputs(evalBase);
 const ex=episode(CFG[0],tape(77101),immediate(.2),{trace:true}),blind=episode(CFG[0],tape(77101),immediate(.2));
 ck(ex.risk===blind.risk&&ex.downtime===blind.downtime,"debug trace changes simulation");
 const focus=ex.hist[0];ck(focus.t===0&&greedy([0,100,25],[true,false,true])===2,"mask test");
 const summarize=a=>({r:mean(a.map(x=>x.risk)),d:mean(a.map(x=>x.downtime))});
 function controls(I,i){return rules.map(([name,p])=>{const rows=I.map(({U})=>episode(CFG[i],U,p));return {name,rows,...summarize(rows)};});}
 const rc=cal.map(controls);
 function blend(points,target){
   let winner=null;
   for(const l of points)for(const h of points){
     if(l.d>target+1e-10||h.d<target-1e-10)continue;
     const w=h.d-l.d>1e-10?(target-l.d)/(h.d-l.d):0;
     if(w<-1e-10||w>1+1e-10)continue;
     const r=l.r*(1-w)+h.r*w,d=l.d*(1-w)+h.d*w;
     if(!winner||r<winner.r)winner={lo:l.name,hi:h.name,w,r,d};
   }
   if(winner)ck(Math.abs(winner.d-target)<1e-9,"calibration match");
   return winner;
 }
 const calRows=[], learned=[];
 for(let j=0;j<SPECS.length;j++)for(let k=0;k<seeds.length;k++){
   const Q=train(SPECS[j],seeds[k],baseTrain[k]);
   learned.push({j,k,Q});
   for(let i=0;i<CFG.length;i++){
     const p=o=>greedy(row(Q,key(o,i)),o.mask),candidate=summarize(cal[i].map(({U})=>episode(CFG[i],U,p)));
     calRows.push({j,k,i,qSize:Q.size,...candidate,blend:blend(rc[i],candidate.d)});
   }
 }
 const configScores=SPECS.map((s,j)=>{
   const a=calRows.filter(x=>x.j===j);
   return {j,score:mean(a.map(x=>x.r+.45*x.d)),matched:a.filter(x=>x.blend).length};
 }).sort((a,b)=>a.score-b.score||a.j-b.j);
 const j=configScores[0].j;
 // Evaluate only after selecting the candidate and all matched rule mixtures from calibration.
 const re=evaluation.map(controls),raw=[];
 for(const {k,Q} of learned.filter(x=>x.j===j))for(let i=0;i<CFG.length;i++){
   const rec=calRows.find(x=>x.j===j&&x.i===i&&x.k===k),m=rec.blend;
   const L=m?re[i].find(x=>x.name===m.lo).rows:null,R=m?re[i].find(x=>x.name===m.hi).rows:null;
   for(let t=0;t<M;t++){
     const {seed,U}=evaluation[i][t],a=episode(CFG[i],U,o=>greedy(row(Q,key(o,i)),o.mask));
     raw.push({k,i,seed,learning_r:a.risk,learning_d:a.downtime,rule_r:m?(1-m.w)*L[t].risk+m.w*R[t].risk:null,rule_d:m?(1-m.w)*L[t].downtime+m.w*R[t].downtime:null});
   }
 }
 const paired=raw.filter(x=>x.rule_r!==null);
 const summary=CFG.map((c,i)=>{
   const z=paired.filter(x=>x.i===i);
   return {cfg:c.id,paired:z.length,risk_delta:z.length?mean(z.map(x=>x.learning_r-x.rule_r)):null,
      downtime_delta:z.length?mean(z.map(x=>x.learning_d-x.rule_d)):null,mean_rl_d:z.length?mean(z.map(x=>x.learning_d)):null};
 });
 return {specs:SPECS,seeds,trainEpisodes:N,calibrationTapes:M,evalTapes:M,rules:rules.map(x=>x[0]),calibrationRulePoints:rc.map(a=>a.map(({rows,...x})=>x)),calRows,configScores,j,summary,raw,
 ranges:{trainBase,calBase,evalBase,distinct:stageKeys.size},tables:learned.filter(x=>x.j===j).map(({k,Q})=>({k,states:Q.size,table:[...Q]}))};
}
console.log(JSON.stringify(study(),null,2));
