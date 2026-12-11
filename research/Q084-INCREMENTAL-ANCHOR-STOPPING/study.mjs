import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-7;
function solver(x,cap){
 const a=x.models.map(z=>[z.p*(1-z.t)/(1-x.q),z.p*z.t/x.q]);
 const pairs=[[0,0],[0,1],[1,1]];
 const terminal=[];
 for(let spent=0;spent<=cap;spent++){
   const B=5-spent,out=[];
   const loss=(z,k)=>{const u=z===0?k:B-k,d=[7,9][z];return x.w[z]*(x.kind==="gate"?d*(u>=x.req[z]?0:1):Math.max(0,d-u*x.req[z]));};
   for(let i=0;i<=B;i++)for(let j=0;j<=B;j++){
    ck([i,j].every(k=>spent+k+(B-k)===5),"hard cap");
    const v=x.models.map((u,z)=>(1-u.p)*((1-u.f)*loss(0,i)+u.f*loss(0,j))+u.p*((1-u.t)*loss(1,i)+u.t*loss(1,j))-x.oracle[z]);
    out.push(v);
   }terminal.push(out);
 }
 const pack=pairs.map(([s,t])=>[[0,0],[0,1],[1,0],[1,1]].map(([i,j])=>{
   const pr=a.map(r=>(i?r[s]:1-r[s])*(j?r[t]:1-r[t])),add=[0,0,0,0];add[2*s+i]++;add[2*t+j]++;
   return {pr,add};
 }));
 ck(pack.every(o=>[0,1].every(i=>Math.abs(o.reduce((s,x)=>s+x.pr[i],0)-1)<eps)),"package probability");
 function seq(n){return n===0?[[]]:seq(n-1).flatMap(a=>[0,1,2].map(k=>[...a,k]));}
 const lib=Array.from({length:cap+1},(_,i)=>seq(i)).flat();
 function policy(lambda,mode){
  const wt=(v,c)=>[0,1].map(i=>{
   let e=i?lambda:1-lambda;
   for(let s=0;s<2;s++)e*=a[i][s]**c[2*s+1]*(1-a[i][s])**c[2*s];
   return e*v[i];
  }).reduce((a,b)=>a+b,0);
  const pick=(arr,c)=>arr.reduce((a,b)=>wt(a,c)<=wt(b,c)?a:b);
  function evaluate(schedule,canStop){
   const cache=new Map();
   function rec(c,k){
    const key=c.join(",");if(cache.has(key))return cache.get(key);
    const options=[];
    if(canStop||k===schedule.length)options.push(pick(terminal[k],c));
    const P=k===cap?[]:schedule===null?[0,1,2]:k<schedule.length?[schedule[k]]:[];
    for(const j of P){
     const g=[0,0];
     for(const {pr,add} of pack[j]){
      const t=rec(c.map((a,i)=>a+add[i]),k+1);
      for(let l=0;l<2;l++)g[l]+=pr[l]*t[l];
     }
     options.push(g);
    }
    ck(options.length>0,"terminal available");
    const result=pick(options,c);cache.set(key,result);return result;
   }return rec([0,0,0,0],0);
  }
  let v;
  if(mode==="adaptive")v=evaluate(null,true);
  else if(mode==="fixed")v=pick(lib.map(s=>evaluate(s,false)),[0,0,0,0]);
  else v=pick(seq(cap).map(s=>evaluate(s,true)),[0,0,0,0]);
  return {v,d:v[1]-v[0],u:(1-lambda)*v[0]+lambda*v[1],lambda};
 }
 function certificate(mode){
   let lo=policy(0,mode),hi=policy(1,mode),dual,primal;
   if(lo.d<=0){dual=lo.u;primal=Math.max(...lo.v);}
   else if(hi.d>=0){dual=hi.u;primal=Math.max(...hi.v);}
   else {
    for(let i=0;i<45;i++){const r=policy((lo.lambda+hi.lambda)/2,mode);if(r.d>0)lo=r;else hi=r;}
    const t=lo.d/(lo.d-hi.d);dual=Math.max(lo.u,hi.u);
    primal=Math.max(...lo.v.map((z,i)=>(1-t)*z+t*hi.v[i]));
   }
   ck(primal>=dual-eps&&primal-dual<eps,"primal vs least favorable prior");
   return {v:primal,dual};
 }
 const full=certificate("adaptive"),fixed=certificate("fixed"),stop=certificate("stop");
 ck(full.v<=stop.v+eps&&stop.v<=fixed.v+eps&&fixed.v<=x.mm.cert+eps,"nested policy classes");
 return {cap,full,stop,fixed,net:x.mm.cert-full.v,overFixed:fixed.v-full.v,overStop:stop.v-full.v};
}
function run84(s,prev,raw){
 ck(s.n===72&&s.fixtureN===24&&raw.length===432,"Q083 recovery");
 const key=x=>JSON.stringify(x),index=new Map(raw.map(x=>[key([x.kind,x.center,x.delta,x.q,x.J,x.w,x.req]),x]));
 const selected=prev.filter(x=>x.n===2);
 const rows=[];
 for(const y of selected){
   const x=index.get(key([y.kind,...y.params]));ck(x&&Math.abs(x.mm.cert-y.base.v)<eps,"Q083 fixture identity");
   for(const cap of [1,2,3])rows.push({i:y.i,kind:y.kind,base:x.mm.cert,...solver(x,cap)});
 }
 const agg=[1,2,3].map(cap=>{
   const a=rows.filter(x=>x.cap===cap),max=k=>a.reduce((u,v)=>u[k]>=v[k]?u:v);
   return {cap,n:a.length,maxNet:max("net"),maxStop:max("overStop"),maxFixed:max("overFixed"),
    net1:a.filter(x=>x.net>=1-eps).length,stop1:a.filter(x=>x.overStop>=1-eps).length,fixed1:a.filter(x=>x.overFixed>=1-eps).length};
 });
 return {n:rows.length,rows,agg,formal:0,training:0};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));console.log(JSON.stringify(run84(read("../Q083-COSTED-STRATIFIED-ANCHORS/summary.json"),read("../Q083-COSTED-STRATIFIED-ANCHORS/results.json"),read("../Q082-PRIOR-CHANNEL-IDENTIFIABILITY/results.json")),null,2));
