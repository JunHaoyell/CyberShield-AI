function generate(z){
 const ordered=["fixed_q","greedy_probe_q","shielded_actor"];
 const labels={fixed_q:"Fixed-cost Q",greedy_probe_q:"Greedy-probe Q",shielded_actor:"Shielded actor"};
 const sets=[["P013",z.p13],["P019",z.p19]];
 const fail=m=>{throw Error(m)};
 if(z.plan.horizon!==100||z.plan.hard_budget_ticks!==5||z.plan.training_seed_ids.length!==24)fail("scope");
 const formal=[], out=[];
 const f=(x,n=3)=>Number(x).toFixed(n);
 for(const [battery,obj] of sets)for(const split of ["id","ood"]){
   const x=obj.results[split];
   if(x.episodes!==709632||x.underlying_violations!==0)fail("episode or gate");
   for(const m of ordered){
     const a=x.methods[m];
     if(a.n!==24||a.risk_delta.ci95_percentile.length!==2)fail("seed or CI");
     if(split==="id"&&(!a.downtime_ci90_tost.every(y=>Math.abs(y)<.2)||a.p_holm!==1))fail("primary summary");
     const k={battery,split,method:m,n:a.n,risk_delta:a.risk_delta.mean,risk_lo:a.risk_delta.ci95_percentile[0],risk_hi:a.risk_delta.ci95_percentile[1],down_delta:a.down_delta.mean,
       down_lo:a.downtime_ci90_tost?.[0]??null,down_hi:a.downtime_ci90_tost?.[1]??null,holm:a.p_holm??null};
     (split==="id"?formal:out).push(k);
   }
 }
 const maxBasket=Math.max(...ordered.map(m=>Math.abs(formal.find(x=>x.method===m&&x.battery==="P013").risk_delta-formal.find(x=>x.method===m&&x.battery==="P019").risk_delta)));
 const keys=Object.keys(z.p20);
 let over=0,total=0, nMin=Infinity,nMax=-Infinity;
 for(const k of keys){const a=z.p20[k];if(a.full.violations!==0||a.no_belief.violations!==0)fail("gated ablation");over+=a.no_gate.violations;total+=a.no_gate.n;const x=a.no_belief.risk-a.full.risk;nMin=Math.min(nMin,x);nMax=Math.max(nMax,x);}
 const names={full:"Full actor",no_belief:"No belief signal",no_gate:"No budget gate",no_both:"Neither component"};
 const grouped=Object.entries(z.p20.dev_balanced).map(([key,x])=>({key,label:names[key],risk:x.risk,downtime:x.downtime,n:x.n,violations:x.violations}));
 const l0=z.l["slow_underdeclared/adaptive/hard"],l1=z.l["slow_correct_bound/adaptive/hard"];
 if(!l0||l0.n!==1024||l0.violations!==283||l1.violations!==0)fail("duration evidence");
 if(over!==14793||total!==18432||z.fair.exact_matches!==72)fail("ablation or calibration");
 const readme=[
  "### ID contrasts: candidate minus frozen per-seed rule mixture",
  "| Battery | Method | Risk difference [descriptive 95% interval] | Downtime difference [TOST 90% interval] | Holm p |",
  "|---|---|---:|---:|---:|",
  ...formal.map(x=>`| ${x.battery} | ${labels[x.method]} | ${f(x.risk_delta)} [${f(x.risk_lo)}, ${f(x.risk_hi)}] | ${f(x.down_delta,4)} [${f(x.down_lo,4)}, ${f(x.down_hi,4)}] | ${f(x.holm)} |`),
  "",
  "### OOD contrasts: descriptive only",
  "| Battery | Method | Risk difference [descriptive 95% interval] | Downtime difference |",
  "|---|---|---:|---:|",
  ...out.map(x=>`| ${x.battery} | ${labels[x.method]} | ${f(x.risk_delta)} [${f(x.risk_lo)}, ${f(x.risk_hi)}] | ${f(x.down_delta)} |`),
 ].join("\n")+"\n";
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 const tt=(x,y,msg,extra="")=>`<text x="${x}" y="${y}" ${extra}>${esc(msg)}</text>`;
 const ln=(x1,y1,x2,y2,extra="")=>`<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" ${extra}/>`;
 const box=(title,desc,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" width="780" height="${h}" viewBox="0 0 780 ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><desc>${esc(desc)}</desc><rect width="100%" height="100%" fill="#fff"/><g font-family="system-ui, sans-serif" fill="#17243a" font-size="13">${b.join("")}</g></svg>\n`;
 const sx=x=>200+(x+1.2)*180;
 let b=[tt(24,30,"ID risk: neither battery reached the practical benefit target",'font-size="20" font-weight="700"'),tt(24,52,"Positive differences indicate higher risk than the matched rule mixture.")];
 for(const p of [-1,-.5,0,.5,1,1.5]){b.push(ln(sx(p),80,sx(p),321,p===-1?'stroke="#9c4221" stroke-dasharray="4 4"':p===0?'stroke="#364b70"':'stroke="#dbe2ed"'),tt(sx(p),343,p,'text-anchor="middle"'));}
 for(const [g,m] of ordered.entries()){
   b.push(tt(24,119+g*72,labels[m],'font-weight="600"'));
   for(const [j,[batch]] of sets.entries()){
     const o=formal.find(s=>s.method===m&&s.battery===batch), y=103+g*72+j*23;
     const c=j===0?"#2867a3":"#00665c";b.push(tt(144,y+4,batch,`fill="${c}"`));
     b.push(ln(sx(o.risk_lo),y,sx(o.risk_hi),y,`stroke="${c}" stroke-width="2"`));
     b.push(`<circle cx="${sx(o.risk_delta)}" cy="${y}" r="4" fill="${c}"/>`);
   }
 }
 b.push(tt(402,368,"Risk difference (charged ticks per 100-step episode)",'text-anchor="middle"'));
 const idSvg=box("ID paired risk contrasts","Means and descriptive 95 percent intervals. The vertical line at minus one is the registered practical threshold.",390,b);
 const ax=d=>96+d*15, ay=r=>330-(r-25)*9;
 b=[tt(24,30,"Removing the budget gate trades availability for lower risk",'font-size="20" font-weight="700"'),
    tt(24,54,"Frozen actor ablation, balanced development condition only.")];
 for(const x of [0,5,10,15,20,25,30,35]){b.push(ln(ax(x),120,ax(x),332,x===5?'stroke="#9c4221" stroke-dasharray="4 4"':'stroke="#dbe2ed"'),tt(ax(x),350,x,'text-anchor="middle"'));}
 for(const y of [25,30,35,40,45,50]){b.push(ln(96,ay(y),621,ay(y),'stroke="#dbe2ed"'),tt(83,ay(y)+4,y,'text-anchor="end"'));}
 for(const x of grouped){
  const c=x.key.startsWith("no_")&&x.key!=="no_belief"?"#9c4221":"#00665c";
  const dx=(x.key==="full"?-7:10);
  const dy=x.key==="no_belief"?-12:x.key==="full"?-12:16;
  b.push(`<circle cx="${ax(x.downtime)}" cy="${ay(x.risk)}" r="4" fill="${c}"/>`,tt(ax(x.downtime)+dx,ay(x.risk)+dy,x.label,x.key==="full"?'text-anchor="end"':''));
 }
 b.push(tt(375,379,"Mean downtime (ticks per 100-step episode)",'text-anchor="middle"'));
 b.push(tt(28,102,"Risk (ticks)"));
 const abSvg=box("Risk and downtime in a frozen actor ablation","Mean risk versus mean downtime; the five tick vertical line is a per-trajectory budget, not a mean-based test.",400,b);
 return {table:readme,idSvg,abSvg,stats:{formal,ood:out,maximum_id_risk_difference_between_batteries:maxBasket,
    no_gate_over_budget:over,no_gate_n:total,belief_risk_delta_range:[nMin,nMax],balanced:grouped,duration_bound_failure:{violations:l0.violations,n:l0.n,correct_bound_violations:l1.violations},fit:z.fair.stats,calibration_matches:z.fair.exact_matches}};
}
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
const [repository,manifestFile,destination]=process.argv.slice(2);
if(!repository||!manifestFile||!destination) throw Error('node render.mjs <local repo> <artifact-inputs.json> <new output dir>');
const m=JSON.parse(readFileSync(manifestFile,'utf8'));
const z={};
for(const [k,{path,blob}] of Object.entries(m.files)){
 const a=execFileSync('git',['-C',repository,'show',m.snapshot+':'+path]);
 const b=execFileSync('git',['-C',repository,'hash-object','--stdin'],{input:a,encoding:'utf8'}).trim();
 if(b!==blob)throw Error('evidence hash mismatch: '+path);
 z[k]=JSON.parse(a);
}
const out=generate(z);
mkdirSync(destination);
mkdirSync(join(destination,'figures'));
for(const [n,v] of Object.entries({'figures/id-risk.svg':out.idSvg,'figures/actor-ablation.svg':out.abSvg,
 'results-tables.md':out.table,'derived-values.json':JSON.stringify(out.stats,null,2)+'\n'})){
 writeFileSync(join(destination,n),v,{flag:'wx'});
}
