import {readFileSync,writeFileSync} from "node:fs";
const edges=[0,.35,.5,.65,1],T=[.35,.5,.65],E=1e-9;
const ok=(v,m)=>{if(!v)throw Error(m)},id=r=>JSON.stringify([r.p,r.f,r.e,r.d,r.t]);
const quant=(b,edges)=>{for(let i=1;i<edges.length;i++)if(b<edges[i]||i===edges.length-1)return (edges[i-1]+edges[i])/2};
const Q=(b,k)=>(Math.min(k-1,Math.floor(k*b))+.5)/k;
const A=(b,t)=>b<t?t*Q(b/t,2):t+(1-t)*Q((b-t)/(1-t),2);
function solve(r,t,old){
 const {p,f,e,d}=r, move=b=>f+(1-2*f)*b, lab=c=>[c?e:1-e,c?1-e:e];
 const up=(b,v)=>{const m=(1-b)*v[0]+b*v[1];return [b*v[1]/m,m]};
 let n=0,R=[0,0,0,0,0],ms=Array(5).fill(0);
 function visit(j,pending,b,w,qs){
  if(j===5)return;
  for(const y of pending?[0,1]:[-1]){
   const payload=x=>y<0?[x,1]:up(x,lab(y)), next=x=>j?move(payload(x)[0]):x;
   for(const c of [0,1,2]){
    const em=c===2?d:d.map((z,i)=>(1-z)*lab(c)[i]),[z,m]=up(next(b),em),p=w*m*payload(b)[1], tmp=qs.map(x=>up(next(x),em)[0]);
    const q=[quant(tmp[0],edges),Q(tmp[1],4),A(tmp[2],t)],ls=[z,...q,quant(z,edges)];
    ls.forEach((v,i)=>R[i]+=p*8*(v>t?(1-z)*t:z*(1-t)));
    ms[j]+=p;n++;visit(j+1,c===2,z,p,q);
   }
  }
 }
 visit(0,false,p,1,[p,p,p]);const [x,s,u,a,v]=R;
 ok(n===r.n&&ms.every(m=>Math.abs(m-1)<E)&&Math.abs(v-x)<E,"mass/readout");
 ok(Math.abs(u-x-old.L[1].fixed)<E&&Math.abs(a-x-old.L[1].anchored)<E,"Q155 gaps");
 if(t===.5)ok(Math.abs(x-r.risk)<E,"Q154 risk");
 return {p,f,e,d,t,shared:s-x,anchored:a-x,uniform:u-x,readResidual:v-x};
}
function run(a,b){
 const m=new Map(b.map(v=>[id(v),v]));ok(a.length===135&&b.length===405&&m.size===b.length,"archive");
 const rows=a.flatMap(r=>T.map(t=>solve(r,t,m.get(id({...r,t})))));
 return {rows,summary:{n:rows.length,distinctModels:a.length,prefixEvaluations:3*a.reduce((z,x)=>z+x.n,0),groups:T.map(t=>{
 const rr=rows.filter(r=>r.t===t);
 return {t,maxShared:Math.max(...rr.map(x=>x.shared)),sharedAt1:rr.filter(x=>x.shared>=1).length,
 worseVsAligned:rr.filter(x=>x.shared>x.anchored+E).length,betterVsAligned:rr.filter(x=>x.shared<x.anchored-E).length,
 maxExtraVsAligned:Math.max(...rr.map(x=>x.shared-x.anchored)),maxUniform:Math.max(...rr.map(x=>x.uniform)),maxAligned:Math.max(...rr.map(x=>x.anchored))};
 }),training:0,formal:0}};
}
const read=p=>JSON.parse(readFileSync(new URL("../"+p+"/results.json",import.meta.url),"utf8"));
const i=read("Q154-BELIEF-PRECISION-BOUNDARY"),j=read("Q155-THRESHOLD-ALIGNED-QUANTIZATION"),a=run(i,j),b=run(i,j);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
