import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((x,y)=>x+y,0);
function bin(n,p){let a=[1];for(let j=0;j<n;j++){const b=Array(j+2).fill(0);a.forEach((v,i)=>{b[i]+=v*(1-p);b[i+1]+=v*p;});a=b;}return a;}
function solve(g,d,acc,w){
 const zero=[0,0],wear=[.10,.25],S=(s,j,k)=>Math.max(.02,.55+(j===0?g:-g)-s[j]*wear[k]),B=(s,j,k)=>1-acc+(2*acc-1)*S(s,j,k);
 const next=(s,j)=>s.map((v,i)=>i===j?Math.min(3,v+1):Math.max(0,v-d));
 function update(s,q,j){const a=B(s,j,0),b=B(s,j,1),p=(1-q)*a+q*b;return [[p,p?q*b/p:q],[1-p,p<1?q*(1-b)/(1-p):q]];}
 function values(s,q,t,depth){return [0,1].map(j=>{
  const r=w[j]*((1-q)*S(s,j,0)+q*S(s,j,1));if(t===1)return r;
  const sn=next(s,j);
  return r+(depth?sum(update(s,q,j).map(([p,q])=>p?p*Math.max(...values(sn,q,t-1,depth-1)):0)):Math.max(...values(sn,q,t-1,0)));
 });}
 function replay(s,q,t,depth,k,frozen){
  if(!t)return 0;const v=values(s,frozen?.5:q,t,Math.min(depth,t-1)),j=Number(v[1]>v[0]+1e-12),sn=next(s,j),u=update(s,q,j),p=B(s,j,k);
  return w[j]*S(s,j,k)+p*replay(sn,u[0][1],t-1,depth,k,frozen)+(1-p)*replay(sn,u[1][1],t-1,depth,k,frozen);
 }
 return {root:b=>Math.max(...values(zero,b,5,4)),prob:[0,1].map(k=>B([2,0],0,k)),pol:(b,k,depth,frozen=false)=>replay(zero,b,5,depth,k,frozen)};
}
function run(old){
 A(old.length===324,"Q119 input");
 const wgrid=[[4,4],[4,8],[8,4]],rows=[];
 for(const g of [.10,.25])for(const d of [0,1])for(const acc of [.5,.75,1])for(const w of wgrid)for(const n of [0,4,16]){
  const f=solve(g,d,acc,w),m=f.prob.map(p=>bin(n,p)),v=[0,0,0,0],c=[0,0];let total=0;
  for(let j=0;j<=n;j++){
   const a=.5*m[0][j],b=.5*m[1][j],q=b/(a+b);total+=a+b;
   const x=f.pol(q,0,4),y=f.pol(q,1,4);
   A(Math.abs((1-q)*x+q*y-f.root(q))<1e-9,"true-type forward and Bellman");
   v[0]+=a*x+b*y;
   v[1]+=a*f.pol(q,0,1)+b*f.pol(q,1,1);
   v[2]+=a*f.pol(q,0,0)+b*f.pol(q,1,0);
   v[3]+=a*f.pol(.5,0,0,true)+b*f.pol(.5,1,0,true);
  }
  A(Math.abs(total-1)<1e-9&&v[0]+1e-9>=Math.max(...v.slice(1)),"model range and optimality");
  if(acc===.5)A(Math.max(...v)-Math.min(...v)<1e-9,"random feedback gives no information");
  rows.push({g,d,acc,w,n,values:v,gain:v[0]-Math.max(v[1],v[2]),infoGain:v[0]-v[3],downtime:5});
 }
 return {rows,summary:{n:rows.length,by:[0,4,16].map(n=>{const r=rows.filter(x=>x.n===n);return {n,rows:r.length,matchedAt1:r.filter(x=>x.gain>=1).length,max:Math.max(...r.map(x=>x.gain)),maxInfo:Math.max(...r.map(x=>x.infoGain))};}),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q119-RECOVERY-WEAR-LOOKAHEAD/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
