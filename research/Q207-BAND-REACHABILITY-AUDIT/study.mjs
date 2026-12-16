import {readFileSync} from 'node:fs';
function study(input){
 const T=100,B=5,M=8,N=2*(B+1)*(M+1),idx=(z,k,x)=>(z*(B+1)+k)*(M+1)+x;
 const out=[];let checks=0;
 function eq(a,b){if(Math.abs(a-b)>1e-7)throw Error([a,b]);checks++;}
 for(const prior of input) {
 const {p,burst,threshold,feedback,reset,ceiling}=prior;
 const R=Array.from({length:M+1},(_,x)=>x+.35*Math.max(0,x-threshold)**2);
 const edges=Array.from({length:N},()=>[[],[]]);
 for(let z=0;z<2;z++)for(let k=0;k<=B;k++)for(let x=0;x<=M;x++)for(let a=0;a<=+(k>0);a++){
  const pre=a&&x<=ceiling?reset:x, up=(z?burst:.04)+(pre>=threshold?feedback:0), down=.05, stay=1-up-down;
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
   const evalA=a=>{let s=R[a&&x<=ceiling?reset:x];const e=edges[i][a];for(let ii=0;ii<6;ii++)s+=e[ii][1]*continuation[e[ii][0]];return s;};
   const chosen=!k?0:k===h?1:fix!==null?+(x>=fix(z,k,h)):policy?policy[h][i]:+(evalA(1)<evalA(0)-1e-12);
   V[i]=evalA(chosen);if(write)write[i]=chosen;
  }return V;
 }
 function valued(fix,policy=null){
  const V=tables(),A=tables();
  for(let h=1;h<=T;h++)V[h]=step(h,V[h-1],1,fix,policy,A[h]);
  return {V,A};
 }
 function forward(A,G,H,s,K){
  let m=new Float64Array(N);m[s]=1;let risk=0,skip=0,regret=0,exposure=0;
  for(let h=H;h>0;h--){
   const y=new Float64Array(N);
   for(let z=0;z<2;z++)for(let k=0;k<=Math.min(h,B);k++)for(let x=0;x<=M;x++){
    const i=idx(z,k,x),a=A[h][i];if(!m[i])continue;
    if((!k&&a)||(h===k&&!a))throw Error("pathwise action/budget");
    risk+=m[i]*R[a&&x<=ceiling?reset:x];
    skip+=a*m[i];regret+=m[i]*G[h][i];if(G[h][i]>1e-8)exposure+=m[i];
    for(const [j,w] of edges[i][a])y[j]+=m[i]*w;
   }m=y;
  }
  eq(m.reduce((s,x)=>s+x,0),1);eq(skip,K);
  for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let x=0;x<=M;x++)eq(m[idx(z,k,x)],0);
  return {risk,regret,exposure};
 }
 const exact=valued(null), G=tables(), band=tables(), cases=[];
 eq(exact.V[T][seed],prior.optimum);
 let broken=0, worstLocal=null;
 for(let h=1;h<=T;h++)for(let z=0;z<2;z++)for(let k=0;k<=Math.min(h,B);k++){
  if(!k||h===k){for(let x=0;x<=M;x++)band[h][idx(z,k,x)]=+(k>0);continue;}
  const d=Array.from({length:M+1},(_,x)=>{
    const i=idx(z,k,x),V=a=>R[a&&x<=ceiling?reset:x]+edges[i][a].reduce((s,[j,w])=>s+w*exact.V[h-1][j],0);
    return V(1)-V(0);
  });
  const loss=cut=>d.reduce((s,v,x)=>s+(x>=cut&&x<=ceiling?Math.max(v,0):Math.max(-v,0)),0)/(M+1);
  const cut=Array.from({length:M+2},(_,x)=>x).reduce((b,x)=>loss(x)<loss(b)-1e-11?x:b,9);
  if(loss(cut)>1e-8)broken++;
  for(let x=0;x<=M;x++){
    const i=idx(z,k,x),a=+(x>=cut&&x<=ceiling);band[h][i]=a;G[h][i]=a?Math.max(d[x],0):Math.max(-d[x],0);
    if(G[h][i]>1e-8&&(!worstLocal||G[h][i]>worstLocal.loss))worstLocal={h,z,k,x,a,d:d[x],loss:G[h][i],cut};
  }
 }
 eq(broken,prior.nonBand);
 const bandV=valued(null,band).V;
 const score=(h,z,k,x)=>bandV[h][idx(z,k,x)]-exact.V[h][idx(z,k,x)];
 for(let z=0;z<2;z++)for(let x=0;x<=M;x++){
  const gap=score(T,z,B,x);if(gap<-1e-7)throw Error("exact bound");
  cases.push({z,x,gap});
 }
 const longest=cases.reduce((a,b)=>a.gap>=b.gap?a:b);
 const diag=[{h:T,z:0,k:B,x:0},{h:T,z:longest.z,k:B,x:longest.x}];
 if(worstLocal)diag.push(worstLocal);
 for(const q of diag){
   const i=idx(q.z,q.k,q.x), observed=forward(band,G,q.h,i,q.k);
   eq(observed.risk,bandV[q.h][i]);eq(observed.regret,score(q.h,q.z,q.k,q.x));
   Object.assign(q,observed,{gap:score(q.h,q.z,q.k,q.x)});
 }
 eq(diag[0].risk,prior.band);
 out.push({p,burst,threshold,feedback,reset,ceiling,broken,cases,longest,diag});
 }
 return {out,summary:{n:out.length,checks,starts:out.length*18,
  maxStart:out.reduce((a,b)=>a.longest.gap>=b.longest.gap?a:b),
  witness:out.filter(x=>x.diag.length>2).reduce((a,b)=>a.diag[2].gap>=b.diag[2].gap?a:b),
  broken:out.reduce((s,x)=>s+x.broken,0),
  aboveOne:out.flatMap(x=>x.cases).filter(x=>x.gap>=1-1e-9).length}};
}
const rows=JSON.parse(readFileSync(new URL('../Q206-STATE-LIMITED-MAINTENANCE/results.json',import.meta.url),'utf8'));console.log(JSON.stringify(study(rows)));
