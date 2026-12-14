import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)}, sum=x=>x.reduce((a,b)=>a+b,0);
function bin(n,p){A(p>=0&&p<=1,"probability");let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function diff(a,b){const v=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>v[i-j+b.length-1]+=x*y));return v;}
function counts(h,n,r){
 const g=.30*h,p=.35,b=.5*g,m=n/2,pa=p+(1-r)*g,pb=p+r*g;
 const x=diff(bin(m,pa-b),bin(m,pb-b)),y=diff(bin(m,pa+b),bin(m,pb+b));
 const logit=p=>Math.log(p/(1-p)),l=logit(pa-b)-logit(pb-b),u=logit(pa+b)-logit(pb+b);
 const mass=Array(2*n+1).fill(0);let W=0,T=0;
 x.forEach((xp,i)=>y.forEach((yp,j)=>{
  const z=xp*yp,lr=(i-m)*l+(j-m)*u;mass[i+j]+=z;
  if(lr < -1e-12)W+=z;else if(Math.abs(lr)<=1e-12)T+=z;
 }));
 const wrong=sum(mass.slice(0,n)),tie=mass[n],best=W+.5*T,err=wrong+.5*tie;
 A(Math.abs(sum(mass)-1)<1e-10&&best<=err+1e-9,"normalized and optimal classification");
 if(r===.5)A(Math.abs(err-.5)<1e-10&&Math.abs(best-.5)<1e-10,"equal-probability directions for both devices");
 return {wrong,tie,err,best};
}
function run(prev){
 const base=prev.filter(x=>[32,128].includes(x[4])&&x[5]===.5);
 A(base.length===288,"Q098 rows available");const rows=[];
 const cache={};
 for(const x of base)for(const r of [0,.25,.5,.6]){
  const [i,a,b,h,n,,,,,,,,]=x, prior=x[6], low=x[7],high=x[8],key=[h,n,r].join(),s=cache[key]??=counts(h,n,r);
  const decision=(1-s.wrong-s.tie)*low+s.wrong*high+s.tie*prior;
  if(!r)A(Math.abs(s.err-x[12])<1e-9&&Math.abs(decision-x[10])<1e-9,"Q098 aligned replay");
  if(r===.5)A(decision>=prior-1e-9,"same logs cannot beat prior");
  for(const fee of [0,.25,.75])rows.push([i,a,b,h,n,r,fee,s.err,s.best,prior,decision,prior-decision-fee]);
 }
 const by=[32,128].flatMap(n=>[0,.25,.5,.6].map(r=>{
  const a=rows.filter(x=>x[4]===n&&x[5]===r);
  return {n,r,meanError:sum(a.map(x=>x[7]))/a.length,meanOracleError:sum(a.map(x=>x[8]))/a.length,byFee:[0,.25,.75].map(fee=>{
   const t=a.filter(x=>x[6]===fee);return {fee,count:t.length,at1:t.filter(x=>x[11]>=1).length,max:Math.max(...t.map(x=>x[11])),min:Math.min(...t.map(x=>x[11]))};
  })};
 }));
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}
function parse(s){return s.trim().split("\n").slice(1).map(l=>l.split(",").map(Number));}

const a=run(parse(readFileSync(new URL("../Q098-BALANCED-MEASUREMENT-DESIGN/results.csv",import.meta.url),"utf8")));
if(process.argv[2])for(const n of [32,128])writeFileSync(process.argv[2]+"-"+n+".csv","q094_row,a,b,h,n_per_arm,residual_ratio,fee,pooled_error,known_residual_optimal_error,prior_risk,pooled_risk,net_gain"+"\n"+a.rows.filter(r=>r[4]===n).map(r=>r.join(",")).join("\n")+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
