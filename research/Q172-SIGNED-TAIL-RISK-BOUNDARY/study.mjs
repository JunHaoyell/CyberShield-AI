import {writeFileSync} from "node:fs";
function study(){
 const pos=x=>Math.max(x,0),eq=(x,y,m)=>{if(x!==y)throw Error(m+': '+x+' != '+y)};
 const rows=[], raw=[];let states=0,checks=0,collapsed=0,trajectories=0;
 for(const severity of [3,5,8])for(const c of [1,2,4])for(const p0 of [1,2,3])for(const shape of [0,1,2]){
  const N=6,B=2,fixed=3,total=100,cap=5;
  const p=Array.from({length:N},(_,t)=>1+(p0-1+t*shape)%3), H=Array.from({length:N},(_,t)=>severity+(t+shape)%3);
  // Unexpected positive burden or unexpected recovery credit; action reduces the high outcome but costs credit on the low outcome.
  const z=(t,u,y)=>y?H[t]-u*(2+(t%2)):-c+u*(1+(t%2));
  const lo=Array(N+1).fill(0),hi=Array(N+1).fill(0),den=Array.from({length:N+1},(_,t)=>4**(N-t));
  for(let t=N-1;t>=0;t--){const a=[z(t,0,0),z(t,0,1),z(t,1,0),z(t,1,1)];lo[t]=lo[t+1]+Math.min(...a);hi[t]=hi[t+1]+Math.max(...a);}
  const F=new Map(),K=new Map(),J=new Map(),M=new Map();
  function pick(t,b,calc){let best=[Infinity,-1];for(let u=0;u<=(b>0?1:0);u++){
    const v=(4-p[t])*calc(u,0)+p[t]*calc(u,1);if(v<best[0])best=[v,u];
  }return best;}
  function memo(map,k,fn){if(!map.has(k))map.set(k,fn());return map.get(k);}
  function full(t,b,r){if(t===N)return[pos(-r),0];return memo(F,[t,b,r].join(),()=>pick(t,b,(u,y)=>full(t+1,b-u,r-z(t,u,y))[0]));}
  function mean(t,b){if(t===N)return[0,0];return memo(M,[t,b].join(),()=>pick(t,b,(u,y)=>z(t,u,y)*den[t+1]+mean(t+1,b-u)[0]));}
  function bound(t,b,r){
    if(r>=hi[t])return[0,0];
    if(r<=lo[t]){const[v,a]=mean(t,b);return[v-r*den[t],a];}
    return memo(K,[t,b,r].join(),()=>pick(t,b,(u,y)=>bound(t+1,b-u,r-z(t,u,y))[0]));
  }
  function naive(t,b,r){if(t===N)return[0,0];return memo(J,[t,b,r].join(),()=>pick(t,b,(u,y)=>{const x=r-z(t,u,y);return pos(-x)*den[t+1]+naive(t+1,b-u,pos(x))[0];}));}
  function audit(eta,policy){
   let w=0,n=0,value=0,m=0,exceed=0;
   for(let mask=0;mask<2**N;mask++){
    let r=eta,s=0,b=B,weight=1,nr=pos(eta);
    for(let t=0;t<N;t++){
     const y=(mask>>t)&1,u=policy==="full"?full(t,b,r)[1]:naive(t,b,nr)[1];
     const d=z(t,u,y);s+=d;r-=d;nr=pos(nr-d);b-=u;weight*=y?p[t]:4-p[t];
    }
    const ticks=fixed+B-b; n++;w+=weight;value+=weight*pos(s-eta);m+=weight*ticks;
    if(ticks>cap)exceed+=weight;
   }
   eq(w,den[0],"path total weight");eq(exceed,0,"hard cap");trajectories+=n;
   return {value,ticks:m/den[0]};
  }
  let maxGap=0,maxAt=null,diff=0,thresholds=0;
  for(let eta=lo[0];eta<=hi[0];eta++){
   const f=full(0,B,eta),g=bound(0,B,eta);
   eq(f[0],g[0],"root value");eq(f[1],g[1],"root action");
   const a=audit(eta,"full"),b=audit(eta,"naive");
   eq(a.value,f[0],"enumerated optimal policy");
   if(b.value<a.value)throw Error("negative regret");
   if(b.value>a.value)diff++;
   raw.push([rows.length,eta,a.value,b.value,a.ticks,b.ticks]);
   const gap=(b.value-a.value)/den[0]; if(gap>maxGap){maxGap=gap;maxAt={eta,fullHinge:a.value/den[0],naiveHinge:b.value/den[0],exactMeanTicks:a.ticks,naiveMeanTicks:b.ticks};}
   thresholds++;
  }
  for(const [key,f] of F){const [t,b,r]=key.split(',').map(Number),g=bound(t,b,r);eq(f[0],g[0],"reachable value");eq(f[1],g[1],"reachable decision");checks++;if(r<=lo[t]||r>=hi[t])collapsed++;}
  states+=K.size+M.size;
  rows.push({severity,credit:c,p0,shape,thresholds,diff,maxGap,maxAt,fullMemo:F.size,boundedMemo:K.size+M.size});
 }
 const caseStudy={eta:0,s:2};
 // Stronger counterexample: the correct policy prefers the gamble but the clipped one prefers the fixed outcome.
 caseStudy.futureChoices=[[-4,1],[0,0]];
 caseStudy.trueMeans=caseStudy.futureChoices.map(v=>v.reduce((a,x)=>a+pos(caseStudy.s+x-caseStudy.eta),0)/2);
 caseStudy.naiveMeans=caseStudy.futureChoices.map(v=>v.reduce((a,x)=>a+pos(caseStudy.s-caseStudy.eta)+pos(x),0)/2);
 eq(caseStudy.trueMeans[0]<caseStudy.trueMeans[1],true,"true chooses gamble");
 eq(caseStudy.naiveMeans[0]>caseStudy.naiveMeans[1],true,"clipped chooses fixed");
 const summary={fixtures:rows.length,thresholds:rows.reduce((s,r)=>s+r.thresholds,0),nonzeroRegret:rows.reduce((s,r)=>s+r.diff,0),affectedFixtures:rows.filter(r=>r.diff).length,worst:rows.reduce((a,b)=>b.maxGap>a.maxGap?b:a),states,checks,collapsed,trajectories,caseStudy};
 const e=raw.filter(v=>v[4]===v[5]);
 summary.matchedMeanTicks={thresholds:e.length,nonzeroRegret:e.filter(v=>v[3]>v[2]).length,maxGap:Math.max(...e.map(v=>(v[3]-v[2])/4096))};
 return {summary,rows,raw};
}
const out=JSON.stringify(study())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
