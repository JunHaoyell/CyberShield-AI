import {readFileSync,writeFileSync} from "node:fs";
const G={ns:[0,6,24],delta:[.25,.38],W:[16,24],h:[.25,.45],n:[4,16,64],s:[.5,.9],f:[0,.02,.10],cost:[.5,1],tolerance:.02};
const check=(v,m)=>{if(!v)throw Error(m)};
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);for(let j=0;j<=i;j++){b[j]+=a[j]*(1-p);b[j+1]+=a[j]*p;}a=b;}return a;}
function err(a){return a.reduce((v,x,k)=>v+x*(2*k<a.length-1?1:2*k===a.length-1?.5:0),0);}
function gain(ns,d,h,n,W){
 const U=W*d,s=bin(ns,.5+d),a=bin(n,.5+2*h*h),b=bin(n,.5-2*h*h),E=err(s),e=err(a);
 const closed=U*(1-2*E)*(.5-e);let opt=0,total=0;
 for(let j=0;j<=ns;j++)for(let k=0;k<=n;k++){
  const m=(s[j]*a[k]+s[ns-j]*b[k])/4, l=(s[j]*b[k]+s[ns-j]*a[k])/4;
  opt+=Math.min(m,l);total+=m+l;
 }
 check(Math.abs(total-1)<1e-10&&Math.abs(closed-U*(.5-opt))<1e-10,"finite joint Bayes sign lift");
 if(!ns)check(Math.abs(closed)<1e-10,"no source information");
 return closed;
}
function study(prev){
 check(prev.fixtures===48&&prev.minPenalty>.5,"Q091 archived boundary read");
 const rows=[];
 for(const ns of G.ns)for(const d of G.delta)for(const W of G.W)for(const h of G.h)for(const n of G.n){
  const A=gain(ns,d,h,n,W);
  for(const s of G.s)for(const f of G.f)for(const k of G.cost){
   const benefit=A-k;
   const netPlus=s*benefit,netZero=-f*k,avg=(netPlus+netZero)/2;
   // Equal prior on zero versus the two symmetric alternatives combined.
   const base=Math.max(0,(benefit-k)/2);
   const bayes=Math.max(0,avg)+Math.max(0,((1-s)*benefit-(1-f)*k)/2);
   check(bayes+1e-10>=base&&bayes+1e-10>=avg,"fair ungated comparisons");
   const strict=benefit>0 && f===0?netPlus:0;
   // Constrain net loss at c=0; optimal allocation since s/f exceeds off-flag ratio.
   const qPlus=benefit>0?(f===0?1:Math.min(1,G.tolerance/(k*f))):0;
   const qMinus=benefit>0?Math.min(1,Math.max(0,G.tolerance/k-f*qPlus)/(1-f)):0;
   const tolAlt=(s*qPlus+(1-s)*qMinus)*benefit,tolNull=-k*(f*qPlus+(1-f)*qMinus);
   check(tolNull>=-G.tolerance-1e-10,"null risk cap");
   if(f===0 && benefit>0)check(strict===netPlus,"null exclusions");
   rows.push([ns,d,W,h,n,s,f,k,A,netPlus,netZero,base,bayes,strict,tolAlt,tolNull]);
  }
 }
 const byF=G.f.map(f=>{const r=rows.filter(x=>x[6]===f);
   const num=fn=>r.filter(fn).length;const max=fn=>Math.max(...r.map(fn));
   return {f,n:r.length,practicalStrict:num(x=>x[13]>=1),maxStrict:max(x=>x[13]),practicalTolerance:num(x=>x[14]>=1),maxTolerance:max(x=>x[14]),practicalBayesVsNoFlag:num(x=>x[12]-x[11]>=1),maxBayesVsNoFlag:max(x=>x[12]-x[11])};
 });
 return {rows,summary:{n:rows.length,config:G,downtime:5,horizon:100,byF,training:0,formal:0}};
}
function lp(rows){
 for(const r of rows){
  const [,,,,,s,f,k,A]=r,b=A-k,B=.02/k;
  const vs=[]; const add=(x,y)=>{if(x>=-1e-10&&y>=-1e-10&&x<=1+1e-10&&y<=1+1e-10&&f*x+(1-f)*y<=B+1e-10)vs.push((s*x+(1-s)*y)*b);};
  for(const x of [0,1]){for(const y of [0,1])add(x,y);add(x,(B-f*x)/(1-f));}
  if(f>0)for(const y of [0,1])add((B-(1-f)*y)/f,y);
  if(Math.abs(Math.max(...vs)-r[14])>1e-10)throw Error("tolerance LP vertices");
 }
 return rows.length;
}

const out=study(JSON.parse(readFileSync(new URL("../Q091-TRANSFER-CALIBRATION-AUDIT/summary.json",import.meta.url),"utf8")));lp(out.rows);
if(process.argv[2])writeFileSync(process.argv[2],"ns,delta,W,h,n,sensitivity,falsePositive,fee,grossAlt,flagAltNet,flagNullNet,noFlagBayes,flagBayes,strictAltNet,tolerantAltNet,tolerantNullNet"+"\n"+out.rows.map(r=>r.join(",")).join("\n")+"\n");
process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
