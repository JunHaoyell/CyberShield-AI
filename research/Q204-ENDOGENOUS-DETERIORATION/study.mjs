function study(){
 const T=100,B=5,M=8,N=2*(B+1)*(M+1),idx=(z,k,x)=>(z*(B+1)+k)*(M+1)+x;
 const out=[];let checks=0;
 function eq(a,b){if(Math.abs(a-b)>1e-7)throw Error([a,b]);checks++;}
 for(const p of [.75,.95])for(const burst of [.22,.42])for(const threshold of [2,4,6])for(const feedback of [0,.2,.45])for(const reset of [0,1]) {
 const R=Array.from({length:M+1},(_,x)=>x+.35*Math.max(0,x-threshold)**2);
 const edges=Array.from({length:N},()=>[[],[]]);
 for(let z=0;z<2;z++)for(let k=0;k<=B;k++)for(let x=0;x<=M;x++)for(let a=0;a<=+(k>0);a++){
  const pre=a?reset:x, up=(z?burst:.04)+(pre>=threshold?feedback:0), down=.05, stay=1-up-down;
  if(stay<0)throw Error("transition");
  const e=edges[idx(z,k,x)][a];
  for(let dz=0;dz<2;dz++)for(let d=-1;d<=1;d++)e.push([idx(dz,k-a,Math.max(0,Math.min(M,pre+d))),(z===dz?p:1-p)*[down,stay,up][d+1]]);
  eq(e.reduce((s,[,w])=>s+w,0),1);
 }
 const seed=idx(0,B,0);
 const tables=()=>Array.from({length:T+1},()=>new Float64Array(N));
 function step(h,continuation,depth,fix,policy,write){
  const V=new Float64Array(N);
  for(let z=0;z<2;z++)for(let k=0;k<=Math.min(h,B);k++)for(let x=0;x<=M;x++){
   const i=idx(z,k,x);
   const evalA=a=>{let s=R[a?reset:x];const e=edges[i][a];for(let ii=0;ii<6;ii++)s+=e[ii][1]*continuation[e[ii][0]];return s;};
   const chosen=!k?0:k===h?1:fix!==null?+(x>=fix[z]):policy?policy[h][i]:+(evalA(1)<evalA(0)-1e-12);
   V[i]=evalA(chosen);if(write)write[i]=chosen;
  }return V;
 }
 function valued(fix,policy=null){
  const V=tables(),A=tables();
  for(let h=1;h<=T;h++)V[h]=step(h,V[h-1],1,fix,policy,A[h]);
  return {V,A};
 }
 function forward(A){
  let m=new Float64Array(N);m[seed]=1;let risk=0,skip=0;
  for(let h=T;h>0;h--){
   const y=new Float64Array(N);
   for(let z=0;z<2;z++)for(let k=0;k<=Math.min(h,B);k++)for(let x=0;x<=M;x++){
    const i=idx(z,k,x),a=A[h][i];if(!m[i])continue;
    if((!k&&a)||(h===k&&!a))throw Error("pathwise action/budget");
    risk+=m[i]*R[a?reset:x];
    skip+=a*m[i];
    for(const [j,w] of edges[i][a])y[j]+=m[i]*w;
   }m=y;
  }
  eq(m.reduce((s,x)=>s+x,0),1);eq(skip,5);
  for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let x=0;x<=M;x++)eq(m[idx(z,k,x)],0);
  return risk;
 }
 let base=Infinity,best,cut;
 for(const lo of [1,3,5,7,9])for(const hi of [1,3,5,7,9]){
  const k=valued([lo,hi]),price=k.V[T][seed];if(price<base){best=k;base=price;cut=[lo,hi];}
 }
 const exact=valued(null);
 eq(forward(exact.A),exact.V[T][seed]);eq(forward(best.A),base);
 function rollout(ref,depth){
  const A=tables();
  for(let h=1;h<=T;h++){
   const k=Math.max(0,h-depth);let w=ref[k];
   for(let j=k+1;j<=h;j++)w=step(j,w,1,null,null,j===h?A[h]:null);
  }
  return valued(null,A);
 }
 const a=rollout(best.V,1), b=rollout(best.V,3), c=rollout(best.V,6), d=rollout(a.V,1), groups=[a,b,c,d];
 for(const g of groups)eq(forward(g.A),g.V[T][seed]);
 const scores=groups.map(g=>g.V[T][seed]);
 const optimum=exact.V[T][seed],strong=Math.min(...scores);
 if(strong>base+1e-7||optimum>strong+1e-7)throw Error("ordering");
 out.push({p,burst,threshold,feedback,reset,cut,base,scores,optimum,strongGap:strong-optimum,thresholdGap:base-optimum,downtime:.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,maxStrong:max("strongGap"),maxThreshold:max("thresholdGap"),overStrong:out.filter(x=>x.strongGap>=1-1e-9).length,overThreshold:out.filter(x=>x.thresholdGap>=1-1e-9).length}};
}
console.log(JSON.stringify(study()));
