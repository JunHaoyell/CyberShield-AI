import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-9;
const TV=(a,b)=>.5*a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0);
function nearest(a,b,r){
 const lo=Math.max(r*a,r*b),hi=Math.min(a,b);
 if(lo<=hi)return [hi,hi];
 return a<=b?[a,r*b]:[r*a,b];
}
function stratum(p,r){
 const cls=[p.map(x=>1-x),p],out=cls.map(a=>nearest(a[0],a[1],r));
 const laws=[0,1].map(i=>[out[0][i],out[1][i],1-out[0][i]-out[1][i]]);
 for(let i=0;i<2;i++){
   ck(laws[i].every(a=>a>=-eps)&&Math.abs(laws[i].reduce((a,b)=>a+b,0)-1)<eps,"categorical law");
   for(let j=0;j<2;j++)ck(laws[i][j]>=r*cls[j][i]-eps&&laws[i][j]<=cls[j][i]+eps,"return floor");
 }
 const bound=Math.max(...cls.map(a=>Math.max(0,r*Math.max(...a)-Math.min(...a))));
 ck(Math.abs(TV(...laws)-bound)<eps,"sharp one-attempt TV");
 const cutoff=Math.min(...cls.map(a=>Math.min(...a)/Math.max(...a)));
 ck((bound<eps)===(r<=cutoff+eps),"overlap threshold");
 return {p,r,laws,cutoff,tv:bound};
}
function multinom(n,p){
 const out=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
  let c=1;for(let k=1;k<=i;k++)c*=(n-k+1)/k;
  for(let k=1;k<=j;k++)c*=(n-i-k+1)/k;
  out.push(c*p[0]**i*p[1]**j*p[2]**(n-i-j));
 }
 ck(Math.abs(out.reduce((a,b)=>a+b,0)-1)<eps,"sampling masses");
 return out;
}
function product(s,n,k){
 const P=s.map((x,i)=>x.laws.map(v=>multinom(i?k:n-k,v)));
 let overlap=0;
 for(let i=0;i<P[0][0].length;i++)for(let j=0;j<P[1][0].length;j++)
  overlap+=Math.min(P[0][0][i]*P[1][0][j],P[0][1][i]*P[1][1][j]);
 const lower=(1-s[0].tv)**(n-k)*(1-s[1].tv)**k;
 ck(overlap>=lower-eps&&overlap<=1+eps,"joint coupling bound");
 return overlap;
}
function run86(s,q,target){
 ck(s.n===240&&q.n===72&&target.length===432&&s.agg.every(x=>x.design1===0),"prior source");
 const distinct=target.filter(x=>x.delta>0),rows=[];
 for(const [i,x] of distinct.entries()){
  const C=[0,1].map(y=>x.models.map(z=>y?z.p*z.t/x.q:z.p*(1-z.t)/(1-x.q)));
  for(const rho of [0,.25,.5,.75,1]){
   const S=C.map(p=>stratum(p,rho)),both=S.every(z=>z.tv<eps),d=[];
   for(const n of [2,8]){
    const a=Array.from({length:n+1},(_,k)=>product(S,n,k)),overlap=Math.min(...a),floor=overlap*x.mm.cert;
    d.push({n,k:a.indexOf(overlap),overlap,floor});
   }
   rows.push({i,rho,kind:x.kind,params:[x.center,x.delta,x.q,x.J,x.w,x.req],noLabels:x.mm.cert,both,S,d});
  }
 }
 const agg=[0,.25,.50,.75,1].map(rho=>{
   const a=rows.filter(x=>x.rho===rho);
   return {rho,n:a.length,indistinct:a.filter(x=>x.both).length,
    exactAt1:a.filter(x=>x.both&&x.noLabels>=1-eps).length,
    floor2:a.filter(x=>x.d[0].floor>=1-eps).length,floor8:a.filter(x=>x.d[1].floor>=1-eps).length,
    maxFloor8:Math.max(...a.map(x=>x.d[1].floor))};
 });
 return {n:rows.length,agg,rows,training:0,formal:0};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));console.log(JSON.stringify(run86(read("../Q085-ANCHOR-QUALITY-DEGRADATION/summary.json"),read("../Q083-COSTED-STRATIFIED-ANCHORS/summary.json"),read("../Q082-PRIOR-CHANNEL-IDENTIFIABILITY/results.json")),null,2));
