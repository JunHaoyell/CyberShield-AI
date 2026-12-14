import {readFileSync,writeFileSync} from "node:fs";
const H=8,B=5,E=1e-8,ok=(x,m)=>{if(!x)throw Error(m)};
const bits=n=>{let k=0;while(n){k+=n&1;n>>=1}return k};
function audit(r){
 const {L,U,h,M}=r, full=[[],[],[],[],[],[],[],[],[]];
 for(let m=0;m<256;m++)full[bits(m)].push(m);
 if(r.infeasible){ok(U>B&&h>0&&Math.abs(r.minimumOverflow-h)<E,"outside cap");return {L,U,h,M,infeasible:true}};
 let n=0, meanFalse=0, staticFalse=0,safe=0, witness;
 for(let t=1;t<=H;t++)for(let u=0;u<2**(t-1);u++){
  // Up at the candidate tick; earlier bits list the observed background outages.
  const k=bits(u), suffix=[];
  for(const [K,pr] of [[L,1-h],[U,h]])for(const m of full[K])if((m&((1<<t)-1))===u)suffix.push([K,pr/full[K].length,m]);
  if(!suffix.length)continue;
  const canL=L>=k&&L<=k+H-t,canU=U>=k&&U<=k+H-t;
  const max=canU?U:L;ok(canU||canL,"support exists");
  const total=suffix.reduce((s,x)=>s+x[1],0),avg=suffix.reduce((s,x)=>s+x[0]*x[1],0)/total;
  for(let a=0;a<=t-1-k&&a<M;a++){
   if(a+max>B)continue; // only already-safe augmented states
   const dyn=a+1+max<=B, stat=a+1+U<=B, mean=a+1+avg<=B+1e-12, brute=suffix.every(s=>a+1+s[0]<=B);
   ok(dyn===brute,"enumerated support guard");
   n++;safe+=Number(dyn);
   if(stat&&!dyn)throw Error("static not conservative");
   if(dyn&&!stat){staticFalse++;ok(!canU,"release only if upper total ruled out")}
   if(mean&&!dyn){meanFalse++;if(!witness)witness={t,k,a,avg,max,badTape:suffix.find(s=>a+1+s[0]>B)[2]}}
  }
 }
 ok(r.exact.cap<=B&&r.short.cap<=B&&r.staticQ.cap<=B&&Math.abs(r.exact.v-r.short.v)<E,"archive path cap");
 return {L,U,h,M,checked:n,meanFalse,staticFalse,safe,witness};
}
function run(x,y){
 ok(x.length===144&&y.length===144,"archive counts");
 ok(x.every(r=>r.downtimeTicks===5&&r.clockTicks===100&&Math.abs(r.exact-r.roll)<E),"known totals");
 const unique=new Map(y.map(r=>[JSON.stringify([r.L,r.U,r.h,r.M]),r]));const rows=[...unique.values()].map(audit);
 const sum=k=>rows.reduce((a,r)=>a+(r[k]??0),0);
 return {rows,summary:{archiveRows:x.length+y.length,distinctSupportAndCrewDesigns:rows.length,infeasibleDesigns:rows.filter(x=>x.infeasible).length,prefixActionChecks:sum("checked"),safe:sum("safe"),unsafeMeanPermissions:sum("meanFalse"),conservativeStaticRejections:sum("staticFalse"),formal:0,training:0}};
}
const dirs=[
  "Q158-EXOGENOUS-DOWNTIME-OVERLAP",
  "Q159-UNKNOWN-OUTAGE-RESERVE"
]
;
const i=dirs.map(p=>JSON.parse(readFileSync(new URL("../"+p+"/results.json",import.meta.url),"utf8"))),a=run(...i),b=run(...i);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
