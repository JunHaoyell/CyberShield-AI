import {readFileSync} from "node:fs";

const ck=(a,m)=>{if(!a)throw Error(m)},eq=(a,b)=>Math.abs(a-b)<1e-8;
function audit(q,raw){
 ck(q.length===10&&q.every(a=>a.formal===0&&a.training===0),"scope");
 const peak=(rows,f)=>rows.reduce((a,b)=>f(a)>=f(b)?a:b);
 const m=raw.map(x=>{const b2=x.exact-Math.max(x.r0,x.r1,x.r2),b3=x.exact-Math.max(x.r0,x.r1,x.r2,x.r3);
   ck(eq(x.gap,b2)&&eq(x.gap3,b3)&&b3>=-1e-8,"re-rank baseline study");
   return {...x,b2,b3};
 });
 const weak=m.filter(x=>x.b2>=1-1e-8),strong=m.filter(x=>x.b3>=1-1e-8);
 ck(weak.length===1&&strong.length===0&&eq(peak(m,x=>x.b3).b3,.21987)&&eq(weak[0].b3,0),"Q078 classification");
 const ledger=[
 ["Q069","Cancellation rights vs same-rights rolling",q[0].maxLocked.gap,q[0].maxRoll.gap,"common 100-tick, mean matched within hard cap"],
 ["Q070","Duration-shift mismatch",q[1].recap[2].largestRiskDelta.G.max.v,q[2].max.feasibleMax.gain,"matched drift value independently refined in Q071"],
 ["Q071","Analytic sensitivity audit",null,q[2].max.feasibleMax.gain,"same frozen policies as Q070; not new independent points"],
 ["Q072","Persistent response and short-horizon control",q[3].agg[2].maximumStrong.dStrong,q[4].agg[2].maxNew.gapNew,"12 windows; Q073 result must be divided by 12 for per-100"],
 ["Q073","IDS and diagnostic-stop references",null,q[4].agg[2].maxNew.gapNew,"12 windows; not evidence of RL"],
 ["Q074","Unobserved switching",null,q[5].maxAbsolute.gap,"total over 5 or 7 windows; per-100 needs its own maximum"],
 ["Q075","Setup and recourse",q[6].topStatic.staticGap,q[6].top.gap,"strong baseline includes reallocation"],
 ["Q076","Concavity boundary",q[7].boundary.largest.gap,0,"DP matches brute-force; algorithmic exactness, not RL"],
 ["Q077","Carry permission",q[8].maxAblation.ablation,q[8].maxGap.gap,"blocked completion if carry is forbidden"],
 ["Q078","Delayed signal vs deeper rolling",weak[0].b2,peak(m,x=>x.b3).b3,"same 100-tick model and hard five"]
 ];
 ck(ledger.every(x=>x[3]<1),"strong comparisons all under local practical cutoff");
 return {ledger,rawN:m.length,weakN:weak.length,strongN:strong.length,decisive:weak[0],largestStrong:peak(m,x=>x.b3),formal:0,training:0};
}

const paths=["../Q069-CHECKPOINT-CANCELLATION/summary.json","../Q070-DURATION-SHIFT-CERTIFICATE/summary.json","../Q071-COMPARATOR-LEDGER/results.json","../Q072-PERSISTENT-SELECTIVE-FEEDBACK/summary.json","../Q073-INFORMATION-DIRECTED-COMPARATORS/summary.json","../Q074-SWITCHING-RECOVERY-MODE/summary.json","../Q075-IRREVERSIBLE-SETUP-RECOURSE/summary.json","../Q076-MARGINAL-ALLOCATION-BOUNDARY/summary.json","../Q077-CARRIED-THRESHOLD-PROGRESS/summary.json","../Q078-DELAYED-SIGNAL-LIMIT/summary.json"];const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));console.log(JSON.stringify(audit(paths.map(read),read("../Q078-DELAYED-SIGNAL-LIMIT/results.json")),null,2));
