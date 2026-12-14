import {readFileSync,writeFileSync} from "node:fs";
function run(raw,ref){
 const ok=(v,m)=>{if(!v)throw Error(m)},R=n=>Array.from({length:n},(_,i)=>i);
 ok(raw.length===216&&ref.length===216,"restore archive");
 const rows=[];
 for(const [k,f] of raw.entries()){
  const {p,h,repair,a,D}=f,N=p.length,T=h.reduce((s,x)=>s+x,0), rem=R(N+1).map(t=>h.slice(t).reduce((s,v)=>s+v,0)),den=10**N;
  const L=(t,u)=>u?repair===0?0:repair===1?Math.floor(h[t]/2):Math.max(0,h[t]-3):h[t];
  let fullStates=0,shortStates=0,checks=0,best=null;
  for(let eta=0;eta<=T;eta++){
   const mf=new Map(),mc=new Map();
   const key=(t,b,v)=>t+","+b+","+v;
   function full(t,b,s){
    if(t===N)return [Math.max(s-eta,0),0];
    const k=key(t,b,s);if(mf.has(k))return mf.get(k);
    let best=[Infinity,0];
    for(let u=0;u<=Number(b>0);u++){const v=(10-p[t])*full(t+1,b-u,s)[0]+p[t]*full(t+1,b-u,s+L(t,u))[0];if(v<best[0])best=[v,u];}
    mf.set(k,best);return best;
   }
   // State is the positive distance from the commitment threshold; realized excess is additive sunk cost.
   function compact(t,b,r){
    if(t===N||r>=rem[t])return [0,0];
    const k=key(t,b,r);if(mc.has(k))return mc.get(k);
    let best=[Infinity,0];
    for(let u=0;u<=Number(b>0);u++){
     const step=L(t,u),next=r-step;
     const v=(10-p[t])*compact(t+1,b-u,r)[0]+p[t]*(compact(t+1,b-u,Math.max(0,next))[0]+Math.max(0,-next)*10**(N-t-1));
     if(v<best[0])best=[v,u];
    }
    mc.set(k,best);return best;
   }
   const root=full(0,2,0)[0],v=compact(0,2,eta)[0];ok(root===v,"root equivalence");
   for(const [id,[z,u]] of mf){
    const [t,b,s]=id.split(",").map(Number),[w,x]=compact(t,b,Math.max(0,eta-s));
    ok(z===w+Math.max(0,s-eta)*10**(N-t)&&u===x,"state identity and tie order");
    checks++;
   }
   fullStates+=mf.size;shortStates+=mc.size;ok(mc.size<=mf.size,"compressed memo");
   const cv=D*eta+10*v;
   if(!best||cv<best.cv)best={eta,cv};
  }
  ok(best.cv===f.root&&best.cv===ref[k].exact.cv,"archive exact match");
  rows.push({p,h,repair,a,eta:best.eta,cvNumerator:best.cv,cvDenominator:D,fullStates,shortStates,checks,downtime:5});
 }
 const sum=k=>rows.reduce((s,r)=>s+r[k],0),F=sum("fullStates"),C=sum("shortStates");
 return {rows,summary:{fixtures:rows.length,stateChecks:sum("checks"),fullMemoEntries:F,compactMemoEntries:C,reduction:1-C/F,allExact:rows.length,training:0,formal:0}};
}
const read=d=>JSON.parse(readFileSync(new URL("../"+d+"/results.json",import.meta.url),"utf8"));
const x=read("Q170-TAIL-RISK-COMMITMENT"),y=read("Q168-TAIL-RISK-RECOVERY-ALLOCATION"),a=run(x,y),b=run(x,y);
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
