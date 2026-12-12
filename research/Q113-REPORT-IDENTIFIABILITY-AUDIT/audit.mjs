import {readFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9,key=x=>[x.p??x.p0,x.s,x.rho,x.W,x.n,x.scan].join("|");
function run([a,b,c]){
 A([a,b,c].map(x=>x.length).join()==="216,528,1386","archives");
 const ib=new Map(b.filter(x=>x.fee===.25).map(x=>[key(x),x])),clean=new Map(c.filter(x=>!x.e).map(x=>[key(x),x]));
 let legacy=0;
 for(const [k,x] of clean){const y=ib.get(k);A(y&&near(x.random,y.rand)&&near(x.negative,y.target+(y.targetCost-y.randomCost)),"Q111 clean reconstruction");legacy++;}
 const pairs=new Map;
 for(const x of c.filter(x=>!x.scan&&x.e>0)){
  const k=key(x)+"|"+x.falseReport;if(!pairs.has(k))pairs.set(k,[clean.get(key(x))]);pairs.get(k).push(x);
 }
 let comparisons=0,strict=0,maxLoss=0;
 for(const v of pairs.values()){
  v.sort((a,b)=>a.e-b.e);A(v.length===4&&v[0].e===0,"complete path");
  for(let j=1;j<v.length;j++){const d=v[j].random-v[j-1].random;A(d>=-1e-9,"monotone random-arm garbling");comparisons++;if(d>1e-9)strict++;}
  maxLoss=Math.max(maxLoss,v.at(-1).random-v[0].random);
 }
 const t=c.filter(x=>x.scan>0),at1=x=>x.filter(r=>r.bestGain>=1).length;
 return {summary:{rows:a.length+b.length+c.length,q110Bounds:a.filter(x=>x.limit>=1).length,q111FreeNet:b.filter(x=>x.scan===0&&x.net>=1).length,q111PaidNet:b.filter(x=>x.scan>0&&x.net>=1).length,q112PaidAt1:at1(t),q112PaidMax:Math.max(...t.map(x=>x.bestGain)),legacy,comparisons,strict,maxLoss,training:0,formal:0},worst:pairs.size};
}

const files=["../Q110-DUPLICATE-RECOVERY-REPORTS/results.json","../Q111-COSTED-NEGATIVE-REPORT-AUDIT/results.json","../Q112-FALSE-REPORT-AUDIT-DESIGN/results.json"];process.stdout.write(JSON.stringify(run(files.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")))).summary,null,2)+"\n");
