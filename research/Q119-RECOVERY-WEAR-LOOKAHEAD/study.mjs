import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},T=5;
function solve(g,wear,recover,acc,p,w){
 const s0=[0,0],success=(s,j,m)=>Math.max(.02,.55+(j===m?g:-g)-s[j]*wear);
 const step=(s,j)=>s.map((x,i)=>i===j?Math.min(3,x+1):Math.max(0,x-recover));
 const signal=(s,j,m)=>1-acc+(2*acc-1)*success(s,j,m);
 const ev=(s,b,j)=>(1-b)*w[j]*success(s,j,0)+b*w[j]*success(s,j,1);
 function branches(s,b,j){
  const x=signal(s,j,0),y=signal(s,j,1),z=(1-b)*x+b*y;
  return [[z,z?b*y/z:b],[1-z,z<1?b*(1-y)/(1-z):b]];
 }
 function values(s,b,t,k){
  return [0,1].map(j=>{
   let v=ev(s,b,j);if(t===1)return v;
   const u=step(s,j);
   if(!k)return v+Math.max(...values(u,b,t-1,0));
   return v+branches(s,b,j).reduce((z,[p,b])=>p?z+p*Math.max(...values(u,b,t-1,k-1)):z,0);
  });
 }
 function replay(s,b,t,k,m,greedy=false){
  if(!t)return 0;
  const v=greedy?[ev(s,b,0),ev(s,b,1)]:values(s,b,t,Math.min(k,t-1)),j=Number(v[1]>v[0]+1e-12);
  const a=signal(s,j,m),u=step(s,j),bp=branches(s,b,j);
  return w[j]*success(s,j,m)+a*replay(u,bp[0][1],t-1,k,m,greedy)+(1-a)*replay(u,bp[1][1],t-1,k,m,greedy);
 }
 const rr=(k,greedy)=>(1-p)*replay(s0,p,T,k,0,greedy)+p*replay(s0,p,T,k,1,greedy);
 const [r0,r1,r2,exact]=[0,1,2,4].map(k=>rr(k,false)),myopic=rr(0,true),static0=Math.max(...values(s0,p,T,0));
 A(Math.abs(exact-Math.max(...values(s0,p,T,4)))<1e-9&&Math.max(r0,r1,r2,myopic,static0)<=exact+1e-9,"forward / Bellman");
 if(acc===.5)A(Math.max(...[r0,r1,r2,static0].map(x=>Math.abs(x-exact)))<1e-9,"uninformative observations");
 return {r0,r1,r2,exact,myopic,static0,gap1:exact-r1,gap2:exact-r2,gapSimple:exact-myopic};
}
function run(old){
 A(old.n===1188,"Q118 continuity");
 const rows=[];
 for(const g of [.10,.25])for(const wear of [0,.10,.25])for(const recover of [0,1])for(const acc of [.5,.75,1])for(const p of [.25,.50,.75])for(const w of [[4,4],[4,8],[8,4]]){
  rows.push({g,wear,recover,acc,p,w,downtime:5,...solve(g,wear,recover,acc,p,w)});
 }
 const summary=[0,.10,.25].map(wear=>{const r=rows.filter(x=>x.wear===wear),max=k=>r.reduce((a,b)=>a[k]>b[k]?a:b),num=k=>r.filter(x=>x[k]>=1).length;return {wear,n:r.length,at1:[num("gapSimple"),num("gap1"),num("gap2")],max1:max("gap1"),max2:max("gap2"),maxSimple:max("gapSimple")};});
 return {rows,summary:{n:rows.length,summary,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q118-CONDITIONAL-COVERAGE-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
