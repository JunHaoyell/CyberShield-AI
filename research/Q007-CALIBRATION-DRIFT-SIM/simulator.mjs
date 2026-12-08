function run() {
const H=600,TAPES=12,MODES=["nominal","fixed_robust","rolling_calibration","oracle_regime"],budget=1,window=20;
const cfgs=[
  {id:"stationary",segment:120,levels:[[.85,.68]]},
  {id:"swap",segment:120,levels:[[.84,.60],[.60,.84]]},
  {id:"wide_swap",segment:120,levels:[[.92,.54],[.54,.92]]},
  {id:"fast_swap",segment:24,levels:[[.84,.60],[.60,.84]]},
  {id:"inversion_stress",segment:120,levels:[[.88,.66],[.26,.79]]}
];
const ck=(x,m)=>{if(!x)throw Error(m)},mean=x=>x.reduce((z,y)=>z+y,0)/x.length;
function rng(seed){
 let s=seed>>>0;
 return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
}
function tape(c,i,j){
 const draw=rng((69070001+Math.imul(i+1,2654435761)+Math.imul(j+1,1013904243))>>>0),out=[];
 for(let t=0;t<H;t++){
   const x=+(draw()>=.5), rates=c.levels[Math.floor(t/c.segment)%c.levels.length];
   const signals=rates.map(q=>draw()<q?x:1-x);
   out.push({x,signals,audit:t%4===1,rates});
 }
 return out;
}
const logit=q=>Math.log(q/(1-q));
function go(R,mode){
 const history=[], decisions=[], counts=[{n:0,hit:0},{n:0,hit:0}];
 let lastAudit=-1;
 R.forEach(({x,signals,audit,rates},t)=>{
   ck(lastAudit<t,"audit must precede the current decision");
   let p;
   if(mode==="oracle_regime")p=rates;
   else if(mode==="nominal")p=[.85,.68];
   else if(mode==="fixed_robust")p=[.70,.70];
   else p=counts.map(b=>(b.hit+3)/(b.n+4));
   const logOdds=signals.map((s,i)=>(s?1:-1)*logit(p[i])).reduce((a,b)=>a+b,0);
   const posterior=1/(1+Math.exp(-logOdds)),guess=+(posterior>=.5),downtime=budget;
   ck(Number.isFinite(posterior)&&posterior>0&&posterior<1&&downtime<=budget,"finite/cap");
   decisions.push({guess,posterior,loss:+(x!==guess),brier:(posterior-x)**2,downtime,audits_seen:history.length});
   if(audit){
     const hit=signals.map(s=>+(s===x));
     history.push(hit);lastAudit=t;
     counts.forEach((b,i)=>{b.n++;b.hit+=hit[i]});
     if(history.length>16){const gone=history.shift();counts.forEach((b,i)=>{b.n--;b.hit-=gone[i]});}
   }
 });
 return decisions;
}
const perTape=[], blocks=[], example=[];
for(let i=0;i<cfgs.length;i++)for(let j=0;j<TAPES;j++){
 const c=cfgs[i],R=tape(c,i,j);
 ck(R.filter(r=>r.audit).length===150,"fixed audit budget");
 for(const mode of MODES){
   const rec=go(R,mode);
   ck(rec.every(x=>x.downtime===1),"pathwise budget");
   if(j===0){
     const t0=213,changed=R.map((r,t)=>t<t0?r:{...r,x:1-r.x,signals:r.signals.map(x=>1-x),audit:!r.audit});
     const replay=go(changed,mode);
     ck(JSON.stringify(rec.slice(0,t0))===JSON.stringify(replay.slice(0,t0)),"future perturbation audit");
     const flip=R.map((r,t)=>t===1?{...r,x:1-r.x}:r);
     const f=go(flip,mode);
     ck(f[1].posterior===rec[1].posterior,"same-episode label leaked");
   }
   const agg=(A)=>({loss:mean(A.map(x=>x.loss)),brier:mean(A.map(x=>x.brier)),downtime_fraction:mean(A.map(x=>x.downtime/window))});
   perTape.push({cfg:c.id,tape:j,mode,...agg(rec)});
   for(let t=0;t<H;t+=c.segment)blocks.push({cfg:c.id,tape:j,mode,start:t,end:Math.min(t+c.segment,H),...agg(rec.slice(t,t+c.segment))});
   if(i===2&&j===0&&mode==="rolling_calibration")
     for(let t=115;t<128;t++)example.push({t,signals:R[t].signals,audited_after_decision:R[t].audit,posterior:rec[t].posterior,loss:rec[t].loss});
 }
}
const summary=cfgs.map(c=>{
 const rows=perTape.filter(x=>x.cfg===c.id);
 return {cfg:c.id,means:MODES.map(mode=>({mode,loss:mean(rows.filter(x=>x.mode===mode).map(x=>x.loss)),
 brier:mean(rows.filter(x=>x.mode===mode).map(x=>x.brier))})),audit_fraction:.25,hard_budget_fraction:.05};
});
ck(perTape.length===240&&blocks.length===2160,"artifact size");
return {cfgs,perTape,blocks,summary,example,H,TAPES,MODES};
}
console.log(JSON.stringify(run(),null,2));
