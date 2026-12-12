import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)};
const gcd=(a,b)=>b?gcd(b,a%b):a;
function solve(r,cache,merge){
 const q=Math.round(10*r.q),P=Math.round(4*r.p),w=r.w,J=[0,1,2],K=[0,1];
 const gcdPair=(a,b)=>{const g=gcd(a,b);return [a/g,b/g];};
 const done=(s,m,j)=>s[m*3+j]>=r.modes[m][j];
 const move=(s,a)=>s.map((v,k)=>{const m=k>=3?1:0,j=k%3;return done(s,m,j)?v:j===a?v+1:Math.max(0,v-r.d);});
 const val=(s,b)=>K.reduce((z,m)=>z+b[m]*J.reduce((x,j)=>x+(done(s,m,j)?w[j]:0),0),0)/(b[0]+b[1]);
 let n=0,hits=0,merged=0;const M=new Map;
 function calc(s,b,t){
  const key=t+'|'+s.join('')+'|'+b.join();
  if(cache&&M.has(key)){hits++;return M.get(key);}
  const a=J.map(j=>{
   n++;const v=move(s,j);if(t===1)return val(v,b);
   const l=K.map(m=>done(v,m,j)?q:10-q);
   if(merge&&(l[0]===l[1]||b.some(x=>!x))){merged++;return Math.max(...calc(v,b,t-1));}
   const p=b.map((x,i)=>x*l[i]),m=b.map((x,i)=>x*(10-l[i]));
   const sp=p[0]+p[1],sm=m[0]+m[1];
   return ((sp?sp*Math.max(...calc(v,gcdPair(...p),t-1)):0)+(sm?sm*Math.max(...calc(v,gcdPair(...m),t-1)):0))/(sp+sm);
  });
  if(cache)M.set(key,a);
  return a;
 }
 const a=calc([0,0,0,0,0,0],gcdPair(4-P,P),5);
 return {a,n,hits,merged,states:M.size};
}
function run(rows){
 const out=rows.map((r,index)=>{
  A(r.downtime===5,"archival cap");
  const x=solve(r,false,false),y=solve(r,true,false),z=solve(r,true,true);
  A([y,z].every(o=>o.a.every((v,i)=>Math.abs(v-x.a[i])<1e-10))&&Math.abs(Math.max(...z.a)-r.full)<1e-10,"root agreement");
  A(z.n<=y.n&&y.n<=x.n,"counter order");
  return {index,q:r.q,plain:x.n,memo:y.n,merged:z.n,cacheStates:z.states,eliminated:z.merged,root:z.a,exact:r.full};
 });
 const sum=k=>out.reduce((a,x)=>a+x[k],0);
 const n=[sum("plain"),sum("memo"),sum("merged")];
 return {rows:out,summary:{n:out.length,actionEvaluations:n,fractionAvoided:1-n[2]/n[0],memoOnlyFractionAvoided:1-n[1]/n[0],mergedOverMemoFractionAvoided:1-n[2]/n[1],identicalRootActions:out.length*3,training:0,formal:0}};
}

const out=run(JSON.parse(readFileSync(new URL("../Q102-THIRD-RECOVERY-JOB/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out.rows,null,2)+"\n");process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
