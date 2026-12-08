function audit(x){
 function demand(e, label){if(!e)throw Error(label);}
 const [r,i,j,k,l,m,n,o]=x;
 const extract=z=>JSON.parse(z.split("+ python analyze.py frozen analyzed.json\n")[1].split("\n+")[0]);
 const report=extract(j.audit), replay=extract(k.audit), manuscript=JSON.parse(n.audit), safety=JSON.parse(o.audit);
 const markers={};
 markers.R008=(r.audit.match(/^PASS /gm)||[]).length===7&&r.audit.includes("90 rows; max absolute numerical delta: 0.0")&&r.audit.includes("PackageNotFoundError")&&r.outline.includes("five training seeds");
 markers.I001=i.audit.includes('"models": 72')&&i.audit.includes('"training": 110592')&&i.audit.includes('"dual_probe": 55296')&&i.audit.includes('"calibration": 466944')&&i.audit.includes('"id_ood_generated": false');
 markers.J001=report.data_audit.id_episode_rows===700416&&report.data_audit.ood_episode_rows===700416&&report.data_audit.id_violations===0&&report.data_audit.ood_violations===0&&Object.values(report.ID_Holm).every(p=>p===1);
 const checks=k.audit.split("+ sha256sum -c expected-output.sha256\n")[1].match(/: OK$/gm).length;
 markers.K001=checks===8&&JSON.stringify(report)===JSON.stringify(replay);
 markers.L001=l.audit.includes("audited 720 block rows and 184320 policy-episode rows")&&l.audit.includes("Ran 5 tests")&&l.outline.includes("| 283 | 2 |");
 markers.M001=m.audit.includes("Ran 4 tests")&&m.audit.includes("+ diff -r figures repeat")&&m.outline.includes("2,304 probe paths");
 markers.N001=manuscript.title_plus_sections===21&&manuscript.verified_bibliographic_entries===9&&manuscript.figure_links===3;
 markers.O001=safety.source_scripts_checked===15&&safety.unique_replay_hash_checks===8&&["id","ood"].every(b=>Object.entries(report[b]).every(([m,row])=>safety.seed_and_metric_reconciliation[b][m].seed_count===24&&safety.seed_and_metric_reconciliation[b][m].risk_delta===row.risk_delta&&safety.seed_and_metric_reconciliation[b][m].downtime_delta===row.down_delta));
 demand(Object.keys(markers).length===8&&Object.values(markers).every(Boolean),"historical comparison failed");
 return {review:"retrospective/read-only; not a simulation or a replay",report_count:x.length,checks:markers,reconciled_j001_k001_seed_aggregate:safety.seed_and_metric_reconciliation,identical_replay_checks:checks,source_pairs:x.map(({id,outline_path,outline_blob,audit_path,audit_blob})=>({id,outline_path,outline_blob,audit_path,audit_blob}))};
}
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const [repo,revision,file]=process.argv.slice(2);
if(!repo||!revision||!file) throw Error('node audit_historical.mjs <local repo> <snapshot commit> <historical-audit.json>');
const pairs=JSON.parse(readFileSync(file,'utf8')).source_pairs;
const get=(path,want)=>{
  const data=execFileSync('git',['-C',repo,'show',revision+':'+path],{encoding:'utf8'});
  const got=execFileSync('git',['-C',repo,'hash-object','--stdin'],{input:data,encoding:'utf8'}).trim();
  if(got!==want)throw Error('blob mismatch '+path);
  return data;
};
const source=pairs.map(p=>({...p,outline:get(p.outline_path,p.outline_blob),audit:get(p.audit_path,p.audit_blob)}));
console.log(JSON.stringify(audit(source),null,2));
