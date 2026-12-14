import {readFileSync,writeFileSync} from "node:fs";
const K=[2,4,8,16],T=[.35,.5,.65],H=5;
const ok=(b,m)=>{if(!b)throw Error(m)};
function q(x,k){return (Math.min(k-1,Math.floor(k*x))+.5)/k}
function anchored(x,k,t){return x<t?t*q(x/t,k/2):t+(1-t)*q((x-t)/(1-t),k/2)}
function run(old){
 const rows=[];
 for(const r of old)for(const t of T){
 const {p,f,e,d}=r, L=K.map(k=>({k,fixed:0,anchored:0,readFixed:0,readAnchored:0}));
 const pred=b=>f+(1-2*f)*b, lab=y=>[y?e:1-e,y?1-e:e], up=(b,v)=>{const m=(1-b)*v[0]+b*v[1];return [b*v[1]/m,m]};
 let exact=0,n=0;const totals=Array(H).fill(0);
 function visit(j,pending,b,weight,plain,edge){
  if(j===H)return;
  for(const y of pending?[0,1]:[-1]){
   const update=x=>y<0?[x,1]:up(x,lab(y)), next=x=>j?pred(update(x)[0]):x;
   const [_,prevMass]=update(b);
   for(const c of [0,1,2]){
    const v=c===2?d:d.map((a,z)=>(1-a)*lab(c)[z]),[post,m]=up(next(b),v), mass=weight*prevMass*m;
    const loss=x=>8*(x>t?(1-post)*t:post*(1-t)), a=[],z=[];
    exact+=mass*loss(post);totals[j]+=mass;n++;
    K.forEach((k,i)=>{
     a[i]=q(up(next(plain[i]),v)[0],k);z[i]=anchored(up(next(edge[i]),v)[0],k,t);
     L[i].fixed+=mass*loss(a[i]);L[i].anchored+=mass*loss(z[i]);
     L[i].readFixed+=mass*loss(q(post,k));L[i].readAnchored+=mass*loss(anchored(post,k,t));
    });
    visit(j+1,c===2,post,mass,a,z);
   }
  }
 }
 visit(0,false,p,1,K.map(()=>p),K.map(()=>p));
 ok(n===r.n&&totals.every(x=>Math.abs(x-1)<1e-9),"mass");
 for(let i=0;i<K.length;i++){
  for(const k of ["fixed","anchored","readFixed","readAnchored"]){L[i][k]-=exact;ok(L[i][k]>=-1e-9,"dominance")}
  ok(Math.abs(L[i].readAnchored)<1e-9,"anchored readout");
  if(t===.5)ok(Math.abs(exact-r.risk)<1e-9&&Math.abs(L[i].fixed-r.levels[i].gap)<1e-9&&Math.abs(L[i].fixed-L[i].anchored)<1e-9,"archive");
 }
 rows.push({p,f,e,d,t,L,n,downtimeTicks:5});
 }
 const stats=K.map((k,i)=>{
 const xs=rows.filter(r=>r.t!==.5).map(r=>r.L[i]);
 return {k,...Object.fromEntries(["fixed","anchored","readFixed","readAnchored"].map(p=>[p,{max:Math.max(...xs.map(x=>x[p])),ge1:xs.filter(x=>x[p]>=1).length}]))};
 });
 return {rows,summary:{n:rows.length,uniqueInputs:old.length,prefixEvaluations:rows.reduce((s,r)=>s+r.n,0),stats,formal:0,training:0}};
}
const o=JSON.parse(readFileSync(new URL("../Q154-BELIEF-PRECISION-BOUNDARY/results.json",import.meta.url),"utf8"));
const a=run(o),b=run(o);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
