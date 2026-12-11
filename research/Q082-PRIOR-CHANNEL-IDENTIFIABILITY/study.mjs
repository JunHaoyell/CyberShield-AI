import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-8;
function minimax(plans){
 const worst=v=>Math.max(...v),zero=plans.reduce((a,b)=>worst(a.v)<=worst(b.v)?a:b);
 let best={a:zero.k,b:zero.k,m:0,v:zero.v};
 for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++){
   const a=plans[i],b=plans[j],g=a.v[0]-a.v[1],h=b.v[0]-b.v[1],m=g/(g-h);
   if(!Number.isFinite(m)||m<=0||m>=1)continue;
   const v=a.v.map((x,l)=>(1-m)*x+m*b.v[l]);
   if(worst(v)<worst(best.v)-1e-12)best={a:a.k,b:b.k,m,v};
 }
 let cert=-Infinity;
 const cr=m=>{if(Number.isFinite(m)&&m>=0&&m<=1)cert=Math.max(cert,Math.min(...plans.map(x=>(1-m)*x.v[0]+m*x.v[1])));};cr(0);cr(1);
 for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++){
   const a=plans[i].v,b=plans[j].v,g=a[0]-b[0],h=a[1]-b[1];cr(g/(g-h));
 }
 ck(Math.abs(cert-worst(best.v))<eps,"primal vs dual");return {...best,cert};
}
function fixture(center,delta,q,J,w,req,kind){
 const ps=[center-delta,center+delta],models=ps.map(p=>({p,f:q-p*J,t:q+(1-p)*J}));
 ck(models.every(x=>x.f>=0&&x.t<=1&&Math.abs((1-x.p)*x.f+x.p*x.t-q)<eps&&x.t>x.f),"indistinguishable marginal with positive diagnostic");
 const loss=(i,k)=>{const d=[7,9][i],a=i===0?k:5-k;return w[i]*(kind==="gate"?d*(a>=req[i]?0:1):Math.max(0,d-a*req[i]));};
 const value=(k,x)=>(1-x.p)*((1-x.f)*loss(0,k[0])+x.f*loss(0,k[1]))+x.p*((1-x.t)*loss(1,k[0])+x.t*loss(1,k[1]));
 const policies=[];for(let i=0;i<=5;i++)for(let j=0;j<=5;j++){const k=[i,j];ck(k.every(a=>a+(5-a)===5),"exact outage");policies.push({k,r:models.map(x=>value(k,x))});}
 const oracle=[0,1].map(i=>Math.min(...policies.map(x=>x.r[i])));
 const src={p:center,f:q-center*J,t:q+(1-center)*J};
 const fit=policies.reduce((a,b)=>value(a.k,src)<=value(b.k,src)+1e-12?a:b);
 const p=policies.map(x=>({k:x.k,v:x.r.map((z,i)=>z-oracle[i])}));
 const mm=minimax(p),blind=minimax(p.filter(x=>x.k[0]===x.k[1]));
 const fitR=fit.r.map((v,i)=>v-oracle[i]);
 ck(mm.cert<=blind.cert+eps&&mm.cert<=Math.max(...fitR)+eps,"fair lower bound");
 if(delta===0)ck(mm.cert<eps,"equal target model boundary");
 const corrections=models.map(x=>(q-x.f)/J);
 ck(corrections.every((p,i)=>Math.abs(p-ps[i])<eps)&&Math.abs((q-src.f)/J-center)<eps,"known channel inversion");
 // Both endpoints generate the same probability on each unlabeled binary history.
 for(const n of [1,8,64])for(let k=0;k<=n;k++){
  const laws=models.map(x=>{const u=(1-x.p)*x.f+x.p*x.t;return u**k*(1-u)**(n-k);});
  ck(Math.abs(laws[0]-laws[1])<eps,"unlabeled likelihood equality");
 }
 return {center,delta,q,J,w,req,kind,models,oracle,fit:fit.k,fitRegret:Math.max(...fitR),mm,blind,
  gap:Math.max(...fitR)-mm.cert,signalGain:blind.cert-mm.cert,
  disjoint:!p.some(x=>x.v.every(y=>y<eps))};
}
function run82(base){
 ck(base.n===648&&base.agg.every(x=>x.screens===0),"Q081 recovery");
 const rows=[];
 for(const c of [.35,.5,.65])for(const delta of [0,.15,.3])for(const q of [.4,.5,.6])for(const J of [.2,.35])
 for(const w of [[1,1],[1,1.5]])for(const req of [[2,2],[3,3]])for(const kind of ["concave","gate"])
 rows.push(fixture(c,delta,q,J,w,req,kind));
 const agg=["concave","gate"].map(kind=>{const a=rows.filter(x=>x.kind===kind),max=k=>a.reduce((u,v)=>k(u)>=k(v)?u:v);
   return {kind,n:a.length,disjoint:a.filter(x=>x.disjoint).length,boundAt1:a.filter(x=>x.mm.cert>=1-eps).length,
    bestFitGap:max(x=>x.gap),highestBound:max(x=>x.mm.cert),bestSignalGain:max(x=>x.signalGain),
    gainAt1:a.filter(x=>x.signalGain>=1-eps).length};});
 return {n:rows.length,agg,rows,training:0,formal:0};
}

const q=JSON.parse(readFileSync(new URL("../Q081-FINITE-PRIOR-CALIBRATION/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run82(q),null,2));
