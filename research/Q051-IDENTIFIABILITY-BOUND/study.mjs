import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(x,y)=>Math.abs(x-y)<1e-9,sum=a=>a.reduce((m,x)=>m+x,0);
const W={flat:[1,1,1,1,1],late:[.15,.35,1,1.6,1.9]};
function audit(Q){
 ck(Object.keys(Q).length===10,"ten rounds");
 for(const [id,s] of Object.entries(Q))ck((s.formal??s.config?.formal)===0&&(s.train??s.training??s.trained??s.config?.training)===0,"no use of formal outcomes or training in declared summary "+id);
 const a=Q["049"],b=Q["050"],c=Q["048"],d=Q["047"];
 ck(near(Math.max(...a.out.map(x=>x.dyn.v-x.roll.v)),.21046875),"Q049 comparison");
 ck(b.rows.length===90&&b.rows.every(x=>near(x.exact.val,x.rollout.val)),"Q050 rollout");
 ck(near(Math.max(...c.result.map(x=>x.dyn-x.roll)),.046001924319898135),"Q048 comparison");
 ck(near(Math.max(...d.result.map(x=>x.oracleVsWindow.mean)),.06288885739673936),"Q047 comparison");
 return {count:10,formal:0,training:0,recalculated:["Q047","Q048","Q049","Q050"]};
}
function game(d,p,asym,w,g){
 const eps=[d,asym?d/4:d];
 const qt=(z,a,y)=>y===1?.5+(z-.5)*eps[a]:.5-(z-.5)*eps[a];
 const cost=(t,q,a)=>g*w[t]*(a===0?q:1-q);
 const vals=(t,q)=>[0,1].map(a=>cost(t,q,a)+(t===4?0:sum([0,1].map(y=>{
  const u=(1-q)*qt(0,a,y),v=q*qt(1,a,y);return (u+v)*min(t+1,v/(u+v));
 }))));
 const min=(t,q)=>Math.min(...vals(t,q));
 const select=(t,q)=>{const v=vals(t,q);return v[1]<v[0]-1e-12?1:0;};
 let loss=0,paths=0,overlap=Array(5).fill(0),tot=[0,0];
 function run(t,u,v){
  if(t===5){paths++;tot[0]+=u;tot[1]+=v;return;}
  overlap[t]+=Math.min(u,v);const a=select(t,p*v/((1-p)*u+p*v));
  loss+=g*w[t]*(a===1?(1-p)*u:p*v);
  [0,1].forEach(y=>run(t+1,u*qt(0,a,y),v*qt(1,a,y)));
 }
 run(0,1,1);
 const floor=g*Math.min(p,1-p)*sum(w.map((x,t)=>x*(1-d)**t));
 const replayFloor=g*Math.min(p,1-p)*sum(w.map((x,t)=>x*overlap[t]));
 ck(near(tot[0],1)&&near(tot[1],1)&&near(loss,min(0,p)),"exact replay");
 ck(overlap.every((x,t)=>x+1e-9>=(1-d)**t)&&loss>=replayFloor-1e-9&&replayFloor>=floor-1e-9,"overlap lower bound");
 if(d===0)ck(near(loss,floor),"exact nonidentifiability");
 return {loss,floor,overlap,replayFloor,paths,root:select(0,p)};
}
function run51(Q){
 const priorAudit=audit(Q),rows=[];
 for(const d of [0,.02,.10,.30,.60])for(const p of [.25,.50,.75])for(const asym of [false,true])for(const [shape,w] of Object.entries(W))for(const g of [.5,1.3]){
  rows.push({d,p,asym,shape,g,...game(d,p,asym,w,g)});
 }
 return {priorAudit,config:{weights:W,action_gaps:[.5,1.3],max_label_TV:[0,.02,.10,.30,.60],priors:[.25,.5,.75],minimum_downtime_per_option:1,slots:5,accounting_horizon:100},rows,paths:sum(rows.map(x=>x.paths)),equalPriorWide:rows.filter(x=>x.p===.5&&x.g===1.3&&x.shape==="late"&&x.asym).map(x=>[x.d,x.floor,x.loss]),above:rows.filter(x=>x.floor>=1).length,formal:0,training:0};
}

const dirs=[["041","Q041-BOOKING-TRUNCATION/"],["042","Q042-REACHABLE-BOOKING-PRUNING/"],["043","Q043-NOISY-ROLLING-BOOKING/"],["044","Q044-ROLLING-WINDOW-BIAS/"],["045","Q045-SELECTIVE-HORIZON/"],["046","Q046-SHARED-REGIME-SCREEN/"],["047","Q047-PERSISTENT-REGIME-FILTER/"],["048","Q048-TIMING-PROTECTION/"],["049","Q049-CONFIRMATION-VALUE/"],["050","Q050-PASSIVE-RECOVERY-FEEDBACK/"]];
const Q=Object.fromEntries(dirs.map(([i,k])=>[i,JSON.parse(readFileSync(new URL("../"+k+"summary.json",import.meta.url),"utf8"))]));console.log(JSON.stringify(run51(Q),null,2));
