function audit(csv){
  const [header,...lines]=csv.trim().split(/\r?\n/);
  const cols=header.split(",");
  if(cols.length!==12 || lines.length!==144) throw Error("CSV shape");
  const m=new Map(), mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  const err={risk:0,down:0}; let violations=0;
  for(const line of lines) {
    const parts=line.split(",");
    if(parts.length!==12 || !["id","ood"].includes(parts[0]) ||
       !["fixed_q","greedy_probe_q","shielded_actor"].includes(parts[1]) ||
       parts.slice(2).some(x=>!x.trim()||!Number.isFinite(+x))) throw Error("row format");
    const [split,method,...v]=parts;const [seed,r,rb,dr,d,db,dd,tail,tailb,flag]=v.map(Number);
    if(!Number.isInteger(seed)||seed<88001||seed>88024||r<0||r>100||rb<0||rb>100||
       d<0||d>5||db<0||db>5||tail<r||tailb<rb||tail>100||tailb>100||flag!==0)
      throw Error("seed/metric bound");
    const k=split+"/"+method; if(!m.has(k))m.set(k,new Map());
    if(m.get(k).has(seed))throw Error("duplicate seed group");
    m.get(k).set(seed,{r,rb,dr,d,db,dd,tail,tailb});
    err.risk=Math.max(err.risk,Math.abs((r-rb)-dr));err.down=Math.max(err.down,Math.abs((d-db)-dd));
    violations+=flag;
  }
  if(m.size!==6||err.risk>1e-10||err.down>1e-10)throw Error("inconsistent seed rows");
  const groups={};
  for(const [k,v] of [...m].sort(([a],[b])=>a.localeCompare(b,"en"))){
    if(v.size!==24)throw Error("missing seed");
    const rows=[...v.values()];
    const r=mean(rows.map(x=>x.dr)), d=mean(rows.map(x=>x.dd));
    const sd=Math.sqrt(rows.map(x=>(x.dr-r)**2).reduce((a,b)=>a+b,0)/23);
    const refRisk=mean(rows.map(x=>x.rb));
    groups[k]={n:v.size,risk_delta:r,down_delta:d,risk_delta_sd:sd,paired_dz:sd?r/sd:null,
      relative_risk_delta_pct:refRisk?100*r/refRisk:null,mean_tail_delta:mean(rows.map(x=>x.tail-x.tailb))};
  }
  return {rows:lines.length,groups,max_delta_recompute_error:err,seed_gate_flags:violations};
}

import {readFileSync} from 'node:fs';
if(process.argv.length!==3) throw Error('node audit_seed_csv.mjs <P013 seed-results.csv>');
console.log(JSON.stringify(audit(readFileSync(process.argv[2],'utf8')),null,2));
