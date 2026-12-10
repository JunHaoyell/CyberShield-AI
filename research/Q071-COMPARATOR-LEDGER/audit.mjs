import {readFileSync} from "node:fs";

const assert=(x,m)=>{if(!x)throw Error(m)};
const ev=(a,x)=>((a[3]*x+a[2])*x+a[1])*x+a[0];
function turning(c,lo,hi){
 const a=3*c[3],b=2*c[2],d=c[1],D=b*b-4*a*d;
 return (Math.abs(a)<1e-12?(Math.abs(b)<1e-12?[]:[-d/b]):D>=0?[(-b-Math.sqrt(D))/(2*a),(-b+Math.sqrt(D))/(2*a)]:[]).filter(p=>p>lo&&p<hi).sort((a,b)=>a-b);
}
function crossings(c,v,lo,hi){
 const k=[lo,...turning(c,lo,hi),hi],out=[];
 for(let i=1;i<k.length;i++){
  let a=k[i-1],b=k[i],fa=ev(c,a)-v,fb=ev(c,b)-v;
  if(Math.abs(fa)<1e-11)out.push(a);
  if(Math.abs(fb)<1e-11)out.push(b);
  if(fa*fb>=0)continue;
  for(let j=0;j<60;j++){const m=(a+b)/2;if((ev(c,m)-v)*fa>0)a=m;else b=m;}
  out.push((a+b)/2);
 }return out;
}
function verify(rows,old){
 assert(rows.length===113&&old.policies===8160&&old.formal===0&&old.training===0,"provenance shape");
 const target=old.worstExpect.expect;
 assert(Math.abs(target.v-.685)<1e-10&&Math.abs(target.d-5)<1e-10,"archived counterexample");
 const all=rows.map(row=>{
  const [a,b]=row.polynomial,delta=j=>a[j].map((v,i)=>v-b[j][i]),d=delta(0),g=delta(1);
  const p0=row.D[1],lo=p0-.2,hi=p0+.2;
  assert(Math.abs(ev(d,p0))<1e-8&&row.max.every(x=>x<=5),"nominal or hard cap");
  const root=[...crossings(d,.2,lo,hi),...crossings(d,-.2,lo,hi)];
  const X=[lo,hi,...root,...turning(g,lo,hi)].filter(p=>Math.abs(ev(d,p))<=.2+1e-9);
  assert(X.length>0,"nominal must have feasible interval");
  const feasibleMax=X.map(p=>({p,deltaD:ev(d,p),gain:ev(g,p)})).reduce((a,b)=>a.gain>=b.gain?a:b);
  for(let i=0;i<=1000;i++){const p=lo+(hi-lo)*i/1000;if(Math.abs(ev(d,p))<=.2)assert(ev(g,p)<=feasibleMax.gain+1e-8,"grid exceeds certified feasible max");}
  return {fixture:[row.D,row.w,row.c,row.t],root,feasibleMax};
 });
 return {n:all.length,formal:0,training:0,max:all.reduce((a,b)=>a.feasibleMax.gain>=b.feasibleMax.gain?a:b),crossingCases:all.filter(x=>x.root.length>0).length,all};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(verify(read("../Q070-DURATION-SHIFT-CERTIFICATE/results.json"),read("../Q068-DOWNTIME-CONSTRAINT-SEMANTICS/summary.json")),null,2));
