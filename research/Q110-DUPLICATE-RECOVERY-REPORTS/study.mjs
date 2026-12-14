import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9;
function prob(p,s,r){const j=s*s+r*s*(1-s),m=p*s;return [1-2*m+p*j,2*(m-p*j),p*j];}
function interval(m,j,R){
 const a=m*m/j,b=j<=R*m?1:Math.min(1,(1-R)*m*m/(j-R*m));return [a,b];
}
function law(n,P){
 let a=new Map([[0,1]]),M=n+1;
 for(let i=0;i<n;i++){
  const b=new Map;for(const [k,v] of a)for(const [j,step] of [0,1,M].entries())b.set(k+step,(b.get(k+step)||0)+v*P[j]);a=b;
 }
 A(near([...a.values()].reduce((s,x)=>s+x,0),1),"count mass");return [...a].map(([k,v])=>[Math.floor(k/M),k%M,v]);
}
function run(old){
 A(old.archived===768,"Q109 provenance");
 const rows=[];
 for(const p of [.25,.4,.6,.75])for(const s of [.45,.65,.85])for(const rho of [0,.25,.5]){
  const P=prob(p,s,rho),m=p*s,j=P[2],r0=interval(m,j,0)[0];
  if(!rho)A(near(r0,p),"conditional-independent identification");
  const bound=interval(m,j,.5),a=bound[0],b=bound[1],theta=.5;
  A(a<=p+1e-10&&p<=b+1e-10,"true completion in sharp interval");
  for(const v of bound){
   const c=(v*j-m*m)/(v*m-m*m);
   A(c>=-1e-9&&c<=.5+1e-9&&prob(v,m/v,c).every((x,i)=>near(x,P[i])),"exact equivalent-law witness");
  }
  for(const n of [16,64])for(const W of [8,16,24]){
   const q=law(n,P);let ep=0,b0=0,ma=0,undetermined=0;
   for(const [both,single,w] of q){
    const u=(2*both+single)/(2*n),jj=both/n;
    const estimate=jj?Math.min(1,u*u/jj):u>0?1:0;
    const chose=x=>x>.5?1:x===.5?.5:0;
    const err=x=>p>.5?1-chose(x):chose(x);
    ep+=w*err(estimate);b0+=w*err(u/.65);ma+=w*Math.abs(estimate-p);undetermined+=w*Number(!both);
   }
   const lm=Math.max(0,theta-a),rm=Math.max(0,b-theta),limit=lm+rm?W*lm*rm/(lm+rm):0;
   const scale=W*Math.abs(p-.5);
   rows.push({p,s,rho,n,W,independenceValue:r0,bound,scoreIndependent:ep*scale,scoreFixedSensitivity:b0*scale,ma,undetermined,limit,downtime:5});
  }
 }
 const agg=[0,.25,.5].map(rho=>{const r=rows.filter(x=>x.rho===rho);return {rho,n:r.length,limitsAt1:r.filter(x=>x.limit>=1).length,maxLimit:Math.max(...r.map(x=>x.limit)),betterAt1:r.filter(x=>x.scoreFixedSensitivity-x.scoreIndependent>=1).length,worseAt1:r.filter(x=>x.scoreIndependent-x.scoreFixedSensitivity>=1).length,maxBenefit:Math.max(...r.map(x=>x.scoreFixedSensitivity-x.scoreIndependent)),maxHarm:Math.max(...r.map(x=>x.scoreIndependent-x.scoreFixedSensitivity))};});
 return {rows,summary:{n:rows.length,agg,training:0,formal:0}};
}

const x=run(JSON.parse(readFileSync(new URL("../Q109-ROLLING-FEASIBILITY-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
