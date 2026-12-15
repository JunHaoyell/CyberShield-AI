import {readFileSync,writeFileSync} from 'node:fs';
function audit(A,B,C){
 const eps=1e-9, eq=(a,b)=>{if(Math.abs(a-b)>eps)throw Error(`${a} != ${b}`);};
 const keys=x=>[x.n,x.bc,x.dc,x.g,x.w,x.p,x.q].join(",");
 const m=new Map(A.map(x=>[keys(x),x]));
 if(m.size!==972||B.length!==2916||C.length!==972)throw Error("size");
 for(const x of B.filter(x=>x.delay===0)){const a=m.get(keys(x));eq(a.exact,x.E);x.R.forEach((r,i)=>eq(r,a.rolls[i]));}
 const cohorts=[
 ["Q184",A.map(x=>({p:x.p,q:x.q,e:x.exact,s:x.strongGap,d:x.downtime,values:[...x.rolls,...x.priorities.map(o=>o[1])]}))],
 ...[1,2].map(k=>["Q185-delay"+k,B.filter(x=>x.delay===k).map(x=>({p:x.p,q:x.q,e:x.E,s:x.G,d:x.downtime,values:[...x.R,...x.P]}))]),
 ["Q186",C.map(x=>({p:x.p,q:x.q,e:x.optimal,s:x.gap,d:x.downtime,values:[...x.rolling,...x.indexes,...x.open]}))]
 ];
 return cohorts.map(([family,rows])=>{
  const ids=Array.from({length:rows[0].values.length},(_,i)=>i);
  function evals(rs,i){return rs.map(x=>Math.max(0,x.values[i]-x.e));}
  const risk=(rs,i,metric)=>{const z=evals(rs,i);return metric==="worst"?Math.max(...z):z.reduce((a,b)=>a+b,0)/z.length;};
  const labels=family==="Q186"?["roll1","roll2","roll3","roll4","index2","index3","index5",...Array.from({length:32},(_,i)=>"fixed-"+i)]:["roll1","roll2","roll3","roll4","abd","adb","bad","bda","dab","dba"];
  const choose=(rs,metric)=>ids.map(i=>[i,risk(rs,i,metric)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])[0][0];
  for(const x of rows){
   if(x.d!==.05||Math.min(...x.values)-x.e < -eps)throw Error("bound");
   eq(Math.min(...x.values.filter((_,i)=>i!==3))-x.e,x.s);
  }
  const pairs=[...new Set(rows.map(x=>[x.p,x.q].join(",")))].sort(),joined=[];
  const folds=pairs.map(pair=>{
   const keep=x=>[x.p,x.q].join(",")===pair;
   const fit=rows.filter(x=>!keep(x)),test=rows.filter(keep),im=choose(fit,"mean"),iw=choose(fit,"worst");
   const per=test.map(x=>({weak:x.values[0]-x.e,adaptive4:x.values[3]-x.e,augmented:Math.min(...x.values)-x.e,selectedMean:x.values[im]-x.e,selectedWorst:x.values[iw]-x.e,original:x.s}));
   joined.push(...per);
   return {pair,fit:fit.length,test:test.length,meanChoice:labels[im],worstChoice:labels[iw],per};
  });
  const aggregate={};
  for(const k of Object.keys(joined[0])){
   const a=joined.map(x=>x[k]);aggregate[k]={max:Math.max(...a),atLeast1:a.filter(v=>v>=1-eps).length,mean:a.reduce((x,y)=>x+y,0)/a.length};
  }
  return {family,rows:rows.length,folds,aggregate};
 });
}
const dirs=['Q184-CERTIFIED-RESTORATION-CHAIN','Q185-DELAYED-RESTORATION-CERTIFICATE','Q186-AGE-ESCALATION'];
const inputs=dirs.map((d,j)=>Array.from({length:j===1?18:9},(_,i)=>JSON.parse(readFileSync(new URL('../'+d+'/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat());
const out=JSON.stringify(audit(...inputs))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
