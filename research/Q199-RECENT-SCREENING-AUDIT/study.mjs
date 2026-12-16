import {readFileSync} from 'node:fs';
function audit(S,T,U,V,W,target){
 const eps=1e-8, threshold=x=>x>=1-eps;
 const eq=(a,b)=>{
   if(a===null||b===null){if(a!==b)throw Error("unavailable comparator");}
   else if(Math.abs(a-b)>eps)throw Error(`${a} != ${b}`);
 };
 const groups=[];
 const id=x=>[x.ex.join("-"),x.cap,x.center,x.width,x.spike].join("/");
 const emit=(family,key,weak,strong,extra={})=>{if(strong< -eps||weak< -eps)throw Error("invalid gap");groups.push({family,key,weak,strong,...extra});};
 for(const x of S){
  const strong=Math.min(...x.roll.slice(0,3),...x.base.map(z=>z.value))-x.exact;
  eq(strong,x.gap);eq(x.downtime,.05);
  emit("Q197",[x.lead,x.cap,x.pa,x.pb,x.ratio,x.initial].join(","),x.roll[0]-x.exact,strong,{worstExtraHorizon:Math.max(...x.roll.slice(1).map((z,i)=>z-x.roll[i]))});
 }
 let targetHits=0;
 for(const x of T){
  let strong=Math.min(...x.rollV)-x.visible;
  eq(strong,x.margin);eq(x.downtime,.05);
  if(threshold(strong)){
   for(const k of ["cap","pa","pb","ratio","initial","chance","visible"])eq(target[k],x[k]);
   if(x.pair.join(",")!==target.pair.join(","))throw Error("target case mismatch");
   strong=Math.min(...x.rollV,target.roll4,...target.fixed.map(x=>x.value))-x.visible;
   eq(strong,target.strongGap);targetHits++;
  }
  emit("Q198",[...x.pair,x.cap,x.pa,x.pb,x.ratio,x.initial,x.chance].join(","),x.rollV[0]-x.visible,strong,{differentInfo:x.opaque-x.visible,
    worstExtraHorizon:Math.max(...x.rollV.slice(1).map((z,i)=>z-x.rollV[i]))});
 }
 eq(targetHits,1);
 const indexed=new Map(V.map(x=>[id(x),x]));
 for(const x of U){
  const y=indexed.get(id(x));if(!y)throw Error("Q194 pair absent");
  const pop=m=>{let n=0;while(m){m&=m-1;n++;}return n;};
  eq(x.paths.reduce((z,x)=>z+pop(x.mask),0),y.originalSum);
  eq(Math.max(...y.frontier.filter(Boolean).map(a=>a.v)),x.exact);
  eq(y.originalStrongGap,x.strongGap);
  emit("Q193-Q194",id(x),x.exact-x.roll[0],x.exact-y.frontier[y.originalSum].v,{fixedMatchedGap:y.gap,
    potentialScopeViolations:x.hit,worstExtraHorizon:Math.max(...x.roll.slice(1).map((z,i)=>x.roll[i]-z))});
 }
 for(const x of W.filter(x=>x.spread!==0)){
  const strong=Math.min(...x.short.slice(0,3),x.avg)-x.oracle;
  eq(strong,x.gap);eq(x.downtime,.05);
  emit("Q190", [x.n,x.bc,x.dc,x.w,x.p,x.sign].join(","),x.short[0]-x.oracle,strong,{worstExtraHorizon:Math.max(...x.short.slice(1).map((z,i)=>z-x.short[i]))});
 }
 const names=[...new Set(groups.map(x=>x.family))];
 const summary=names.map(f=>{
   const a=groups.filter(x=>x.family===f),max=k=>Math.max(...a.map(x=>x[k]??0));
   if(new Set(a.map(x=>x.key)).size!==a.length)throw Error("duplicate within "+f);
   return {family:f,count:a.length,peakWeak:max("weak"),weakHits:a.filter(x=>threshold(x.weak)).length,peakStrong:max("strong"),
     strongHits:a.filter(x=>threshold(x.strong)).length,positiveHorizonReversal:a.filter(x=>x.worstExtraHorizon>eps).length,
     peakHorizonReversal:max("worstExtraHorizon"),peakDifferentInfo:max("differentInfo"),
     unsafeCases:a.filter(x=>x.potentialScopeViolations>0).length};
 });
 return {groups,summary,totals:{evaluated:groups.length,weakHits:groups.filter(x=>threshold(x.weak)).length,strongHits:groups.filter(x=>threshold(x.strong)).length}};
}
const get=(d,f='results.json')=>JSON.parse(readFileSync(new URL('../'+d+'/'+f,import.meta.url),'utf8'));
const w=Array.from({length:3},(_,i)=>get('Q190-PERSISTENT-REPAIR-DEPENDENCE','results-'+(i+1)+'.json')).flat();
console.log(JSON.stringify(audit(get('Q197-SPARE-PARTS-LEAD-TIME'),get('Q198-DELIVERY-ETA-VALUE'),get('Q193-UNCERTAIN-OUTAGE-STREAK'),get('Q194-MATCHED-OUTAGE-RECOURSE'),w,get('Q198-DELIVERY-ETA-VALUE','summary.json').refine)));
