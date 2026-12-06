const fs=require("node:fs");
const run=(old,seal,tuning,spec)=>{"use strict";
const checks=[];
function ok(label,p){if(!p)throw Error(label);checks.push(label);}
const rkeys=Object.values(old.partitions).map(x=>x.domain);
const paths=Object.values(spec.partitions).map(x=>x.domain);
ok("distinct split domains",new Set(paths).size===paths.length&&paths.every(x=>!rkeys.includes(x)&&x!=="study-v2-tuning"));
ok("24 seed IDs distinct from historical and tuning",spec.training_seed_ids.length===24&&new Set(spec.training_seed_ids).size===24&&spec.training_seed_ids.every(x=>!old.training_seed_ids.includes(x)&&!(x>=87001&&x<=87003)));
ok("binding selected tuning scores",Object.entries(tuning.scores_risk_down_index_param).every(([k,v])=>[...v].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])[0][3]===seal.selected[k]&&seal.selected[k]===spec.selected[k]));
ok("equal rollout calls inclusive of probes",Object.values(spec.training_episodes_per_batch_by_arm).every(([a,b])=>a+b===160));
ok("all valid binary process parameters",Object.values(spec.rates).every(x=>x.length===4&&x.every(p=>p>=0&&p<=1)));
ok("new OOD combinations",spec.regimes.ood.every(k=>!Object.values(old.rates).some(y=>JSON.stringify(y)===JSON.stringify(spec.rates[k]))));
const n=spec.training_seed_ids.length,alpha=spec.analysis.alpha/3;
// Simpson integration on the df=23 Student-t kernel. Normalize symmetric half mass.
function integral(x){const M=4096,h=x/M;let s=1+(1+x*x/23)**(-12);for(let i=1;i<M;i++){const z=i*h;s+=(i%2?4:2)*(1+z*z/23)**(-12);}return s*h/3;}
const total=integral(40);let lo=0,hi=8;
for(let i=0;i<48;i++){const m=(lo+hi)/2;if(.5+.5*integral(m)/total<1-alpha)lo=m;else hi=m;}
const crit=(lo+hi)/2;
ok("finite calibrated t threshold",crit>2.2&&crit<2.4);
let st=0x74343129;
function u(){let z=st=(st+0x9e3779b9)>>>0;z=Math.imul(z^(z>>>16),0x21f0aaad);z=Math.imul(z^(z>>>15),0x735a2d97);return (((z^(z>>>15))>>>0)+.5)/4294967296;}
const rep=20000;
const scenarios=[];
for(const [sdR,sdD,rho,muD] of [[1,.15,0,0],[1.5,.2,0,0],[1.5,.2,.5,0],[1.5,.2,-.5,0],[2,.3,0,0],[1.5,.2,0,.10]]){
 let risk=0,equiv=0,joint=0;
 for(let j=0;j<rep;j++){
  let a=0,b=0,qa=0,qb=0;
  for(let i=0;i<n;i++){
   const radius=Math.sqrt(-2*Math.log(u())),angle=2*Math.PI*u(),x=radius*Math.cos(angle),y=radius*Math.sin(angle);
   const R=-2+sdR*x,D=muD+sdD*(rho*x+Math.sqrt(1-rho*rho)*y);
   a+=R;qa+=R*R;b+=D;qb+=D*D;}
  const ra=a/n+crit*Math.sqrt((qa-a*a/n)/(n-1)/n)<-1;
  const de=Math.abs(b/n)+crit*Math.sqrt((qb-b*b/n)/(n-1)/n)<.2;
  risk+=+ra;equiv+=+de;joint+=+(ra&&de);
 }
 scenarios.push({sdR,sdD,rho,muD,risk:risk/rep,equiv:equiv/rep,joint:joint/rep});
}
ok("design at stated base assumptions is informative",scenarios[1].joint>.75&&scenarios[1].joint<.9);
return {checks,alpha,t_critical:crit,replicates_per_scenario:rep,assumed_mean_risk_delta:-2,scenarios,
 counts:{training_policy_episodes:24*24*160*3,calibration_episodes_per_policy:8*3*256,heldout_episodes_per_policy_per_split:12*3*256}};
};
const paths=process.argv.slice(2);
if(paths.length!==4) throw Error("Usage: node design_audit.cjs OLD_PLAN P008_SEAL P008_SUMMARY P009_PLAN");
console.log(JSON.stringify(run(...paths.map(p=>JSON.parse(fs.readFileSync(p,"utf8")))),null,2));
