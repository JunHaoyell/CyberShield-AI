import {readFileSync,writeFileSync} from "node:fs";
function audit(D){
 const eq=(a,b,message)=>{if(Math.abs(a-b)>1e-8||!Number.isFinite(a-b))throw Error(message+` (${a},${b})`);};
 const stats=x=>({n:x.length,max:Math.max(...x),ge1:x.filter(v=>v>=1-1e-10).length});
 const audit=[];
 const D173=D[173];for(const z of D173.rows){
  const A=D173.table[z.profile],{initial:i,a,t0,b0,t1,b1}=z.fullPlan;let v=0;
  const q=a===0?z.quality:Math.max(5,z.quality-z.bad);
  for(let m=0;m<2;m++)for(let y=0;y<2;y++){
    const w=(m===1?z.prior:10-z.prior)*(m===y?q:10-q),j=y?t1:t0,b=y?b1:b0;
    const f=(t,u)=>u===m?A[t][m]:Math.floor(A[t][m]/(2+z.bad));
    if(j<=i)throw Error("ordering");
    v+=w*(f(i,a)+f(j,b));
  }
  eq(v/100,z.full,"Q173 full policy re-score");eq(z.full-z.react,z.reactGap,"Q173 comparison");
 }
 audit.push({run:173,restricted:stats(D173.rows.map(x=>x.reactGap)),gated:0,why:"equal-feedback suffix exactly matches full; fixed timing constrains policy"});
 const D174=D[174];for(const z of D174.out){
   const A=D174.table[z.profile],Q=D174.pairs[z.family],w=[10-z.p,z.p],c=[z.c0,z.c1];
   function res([t,a,t0,a0,t1,a1]){
    const yChoice=[[t0,a0],[t1,a1]], f=(i,b,m)=>b===m?A[i][m]:Math.floor(A[i][m]/3);
    let v=0;
    for(const m of [0,1])for(const k of [0,1])for(const y of [0,1]){
     const [j,b]=yChoice[y];
     if(j<=t)throw Error("ordering");
     v+=w[m]*(k===1?c[m]:10-c[m])*(m===y?Q[k][a]:10-Q[k][a])*(f(t,a,m)+f(j,b,m));
    }
    return v/1000;
   }
   eq(res(z.optimalPolicy),z.conditional,"Q174 exact re-score");
   eq(res(z.optimalPolicy)-res(z.unconditionalPolicy),z.gap,"Q174 wrong kernel re-score");
 }
 audit.push({run:174,restricted:stats(D174.out.map(x=>x.gap)),gated:0,why:"proper marginalization exactly matches; unconditional kernel misspecified"});
 const D175=D[175];for(const z of D175.rows)eq(z.full-z.freshReevaluated,z.gap,"Q175 arithmetic");
 eq(D175.summary.fullReach,D175.summary.nodes,"Q175 complete state audit");
 audit.push({run:175,restricted:stats(D175.rows.map(x=>x.gap)),gated:0,why:"ordered and count-based correct rules match; alternative redraws persistent kernel"});
 const D176=D[176];
 for(const z of D176.rows){eq(z.winChance,(z.q+1)/z.triads,"Q176 query bound");eq(z.perfectTriadQueryRegret,z.gamma*(1-z.winChance),"Q176 regret");}
 audit.push({run:176,restricted:stats(D176.rows.map(x=>x.pairOnlyUnavoidableRegret-x.perfectTriadQueryRegret)),gated:null,why:"offline information differs; equal-information no-headroom theorem, no candidate comparison"});
 const D177=D[177];for(const z of D177.rows){eq(4*(z.opt-z.bal),z.riskMarginVsBalanced,"Q177 same rights");eq(4*(z.opt-z.individual),z.riskMarginVsIndividual,"Q177 observational gap");eq(z.pathwiseDowntime,5,"Q177 downtime");}
 audit.push({run:177,restricted:stats(D177.rows.map(x=>x.riskMarginVsIndividual)),gated:stats(D177.rows.map(x=>x.riskMarginVsBalanced)).max,why:"same pool rights comparison; singleton group has lower access"});
 const D178=D[178], matched=D178.rows.filter(z=>Math.abs(z.exactActive-z.rollout2Active)<=.2+1e-8);
 if(matched.length!==539)throw Error("Q178 auxiliary matching");
 audit.push({run:178,restricted:stats(D178.rows.map(x=>x.passive2Gap)),gated:stats(matched.map(x=>x.rollout2Gap)).max,why:"rolling with optimized continuation is stronger; 539 activity-matched, all fixed reserved downtime"});
 const D179=D[179];for(const z of D179.rows){eq(z.fixed-z.opt,z.vsFixed,"Q179 fixed");eq(z.greedy-z.opt,z.vsGreedy,"Q179 greedy");eq(z.logged-z.opt,z.informationalGain,"Q179 info");}
 audit.push({run:179,restricted:stats(D179.rows.map(x=>x.informationalGain)),gated:stats(D179.rows.map(x=>Math.min(x.vsFixed,x.vsGreedy))).max,why:"take best same-budget comparator per configuration as conservative retrospective screen, not trainable rule"});
 return {audit,totals:{rounds:audit.length,rows:audit.reduce((a,b)=>a+b.restricted.n,0),maxGated:Math.max(...audit.filter(x=>x.gated!==null).map(x=>x.gated)),roundsWithRestrictedAtLeast1:audit.filter(x=>x.restricted.ge1>0).length,roundsPromoted:audit.filter(x=>x.gated!==null&&x.gated>=1).length,exactPolicyRescores:D173.rows.length+D174.out.length*2}};
}
const dirs={"173":"Q173-FEEDBACK-TIMING-VALUE","174":"Q174-SINGLE-FEEDBACK-MARGINALIZATION","175":"Q175-SHARED-TWO-FEEDBACK-POSTERIOR","176":"Q176-TRIAD-RECOVERY-IDENTIFIABILITY","177":"Q177-BOUNDED-GROUP-CALIBRATION","178":"Q178-RESTORATION-LOAD-FEEDBACK","179":"Q179-RESTORATION-TRANSITION-OVERLAP"};
const raw=Object.fromEntries(Object.entries(dirs).map(([id,n])=>[id,JSON.parse(readFileSync(new URL("../"+n+"/results.json",import.meta.url),"utf8"))]));
const out=JSON.stringify(audit(raw))+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
