import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p;});a=b;}return a;}
function upper(n,k,a=.025){
 if(k===n)return 1;
 let l=0,u=1;for(let i=0;i<52;i++){const p=(l+u)/2,c=bin(n,p).slice(0,k+1).reduce((s,x)=>s+x,0);if(c>a)l=p;else u=p;}return u;
}
function solve(f,t,tau){
 if(t<=f)return null;
 const z=(1-2*tau)/(t-f),lo=Math.max(0,1-tau-t*z),hi=Math.min(1-z,tau-f*z);
 return lo<=hi+eps?[lo,lo+z]:null;
}
function comply(f,t,tau,p){
 const [x,y]=p;return (1-f)*x+f*y<=tau+eps&&1-(1-t)*x-t*y<=tau+eps;
}
const sum=a=>a.reduce((x,y)=>x+y,0),near=(a,b)=>Math.abs(a-b)<1e-9;
function margin(f,t){
 if(t<=f)return [.5,.5];
 const s=f+t,z=Math.min(1,1/s,1/(2-s)),x=(1-s*z)/2;
 return [x,x+z];
}
function compute(f,t,tau,n,U,selected,level){
 const L=U.map((_,k)=>1-U[n-k]),a=bin(n,f),b=bin(n,t);
 function catchProb(rule){
  const [x,y]=rule,z=y-x;
  const p=sum(a.map((w,i)=>x+U[i]*z<=tau+eps?w:0)),r=sum(b.map((w,i)=>1-x-L[i]*z<=tau+eps?w:0));
  const bad=!comply(f,t,tau,rule);
  if(bad)A(p*r<=level+1e-9,"conditional IUT type I");
  return [p*r,bad?p*r:0];
 }
 if(!selected)return catchProb([0,1]);
 let c=0,bad=0;
 const at=bin(selected,f),bt=bin(selected,t);
 for(let i=0;i<=selected;i++)for(let j=0;j<=selected;j++){
  const v=catchProb(margin(i/selected,j/selected)),p=at[i]*bt[j];c+=p*v[0];bad+=p*v[1];
 }
 return [c,bad];
}
function run(prev){
 A(prev.length===108,"Q115 input");
 const M=new Map;function U(n,alpha){const tag=n+"|"+alpha;if(!M.has(tag))M.set(tag,Array.from({length:n+1},(_,i)=>upper(n,i,alpha)));return M.get(tag);}
 const rows=prev.map(x=>{
  const {n,f,t,tau}=x,a=bin(n,f),b=bin(n,t),u=U(n,.025);
  let p=0,bad=0;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
   const s=solve(u[i],1-u[n-j],tau);if(s){const m=a[i]*b[j];p+=m;if(!comply(f,t,tau,s))bad+=m;}
  }
  A(near(p,x.cp.cert)&&near(bad,x.cp.badPolicy),"Q115 exact replay");
  const k=n/4,m=n-k;
  return {n,f,t,tau,actual:x.actual,cp:[p,bad],fixed:compute(f,t,tau,n,U(n,.05),0,.05),split25:compute(f,t,tau,m,U(m,.05),k,.05),split50:compute(f,t,tau,n/2,U(n/2,.05),n/2,.05),split25bonf:compute(f,t,tau,m,U(m,.025),k,.05),downtime:5};
 });
 const by=[16,32,64].map(n=>{const r=rows.filter(x=>x.n===n),a=r.filter(x=>x.actual);
  return {n,counts:a.length,policies:["cp","fixed","split25","split50","split25bonf"].map(k=>({k,power:sum(a.map(x=>x[k][0]))/a.length,maxBad:Math.max(...r.map(x=>x[k][1])),beatsCP:a.filter(x=>x[k][0]>x.cp[0]+eps).length}))};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q115-FINITE-CONDITIONAL-CERTIFICATE/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
