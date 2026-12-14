import {readFileSync,writeFileSync} from "node:fs";
const E=1e-8,ok=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>Math.abs(a-b)<E;
function run([a,b,c,d,e,f]){
 ok([a,b,c,d,e,f].map(x=>x.length).join()==="120,120,108,108,135,405","input lengths");
 const key=r=>JSON.stringify([r.p,r.bonus,r.len,r.low,r.high]), mb=new Map(b.map(r=>[key(r),r]));
 ok(mb.size===120&&new Set(a.map(key)).size===120,"unique paired repair");
 const rows=[];
 for(const r of a){const v=mb.get(key(r));ok(v&&eq(r.gapPlus,v.gapOriginal)&&eq(r.gapLen,v.gapShort)&&r.clockTicks===100&&r.downtimeTicks===5&&v.downtime===5,"repair pair");
  rows.push({family:"repair",id:key(r),headline:r.gapNoBundle,headlineKind:"remove a legal action",secondary:r.gapPlus,secondaryKind:"rolling tie weakness",strong:v.gapRollout});
 }
 for(const r of c){ok(eq(r.meanRelax-r.hardExact,r.relaxGapHard)&&eq(r.hardExact-r.hardQuantile,r.quantileGap)&&r.relaxAverageDown===5&&r.hardPathDown===5,"constraint comparable");
  rows.push({family:"budget",id:JSON.stringify([r.H,r.P,r.g]),headline:r.relaxGapHard,headlineKind:"different constraint",strong:r.quantileGap});
 }
 for(const r of d){ok(eq(r.risk.calendar-r.risk.exact,r.calendarGap)&&eq(r.risk.latest3-r.risk.exact,r.threeGap)&&r.downtimeTicks===5&&r.clockTicks===100,"arrival");
  rows.push({family:"timestamp",id:JSON.stringify([r.init,r.flip,r.err,r.lag]),headline:r.calendarGap,headlineKind:"withhold observations",strong:r.threeGap});
 }
 for(const r of e){ok(eq(r.risk.ignoreTiming-r.risk.exact,r.timingGap)&&eq(r.risk.timed3-r.risk.exact,r.threeGap)&&r.downtimeTicks===5&&r.clockTicks===100,"timing");
  rows.push({family:"timing",id:JSON.stringify([r.p,r.f,r.e,r.d]),headline:r.timingGap,headlineKind:"ignore timing likelihood",strong:r.threeGap});
 }
 ok(new Set(rows.map(r=>r.family+r.id)).size===rows.length,"unique family keys");
 const tab=Object.fromEntries([...new Set(rows.map(x=>x.family))].map(k=>{
 const r=rows.filter(x=>x.family===k);
 return [k,{n:r.length,hMax:Math.max(...r.map(x=>x.headline)),hAt1:r.filter(x=>x.headline>=1).length,strongMax:Math.max(...r.map(x=>x.strong)),strongAt1:r.filter(x=>x.strong>=1).length}];
 }));
 // Precision deliberately restricts policy memory; do not treat this as new equal-information evidence.
 const g=new Set(f.map(r=>JSON.stringify([r.p,r.f,r.e,r.d])));
 ok(g.size===135&&e.every(r=>g.has(JSON.stringify([r.p,r.f,r.e,r.d])))&&f.every(r=>Math.abs(r.readResidual)<E),"precision overlaps timing inputs");
 return {rows,summary:{archivedRows:[a,b,c,d,e,f].reduce((s,r)=>s+r.length,0),sideBySideCases:rows.length,precisionRowsExcluded:f.length,tab,formal:0,training:0}};
}
const dirs=[
  "Q145-COMPLEMENTARY-RECOVERY",
  "Q146-ROLLING-TIE-AUDIT",
  "Q147-EXPECTED-VS-PATHWISE-BUDGET",
  "Q150-TIMESTAMPED-OBSERVATION",
  "Q152-INFORMATIVE-REPORT-TIMING",
  "Q156-SHARED-PRECISION-THRESHOLDS"
]
;
const i=dirs.map(p=>JSON.parse(readFileSync(new URL("../"+p+"/results.json",import.meta.url),"utf8"))),a=run(i),b=run(i);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
