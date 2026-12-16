import {readFileSync} from 'node:fs';
function study(input){
 const T=100,B=5,M=8,N=2*(B+1)*(M+1),idx=(z,k,x)=>(z*(B+1)+k)*(M+1)+x;
 const out=[];let checks=0;
 function eq(a,b){if(Math.abs(a-b)>1e-7)throw Error([a,b]);checks++;}
 for(const prior of input.filter(v=>v.p===.95&&v.burst===.42))for(const ceiling of [3,6,8]) {
 const {p,burst,threshold,feedback,reset,cut}=prior;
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
 function forward(A){
  let m=new Float64Array(N);m[seed]=1;let risk=0,skip=0;
  for(let h=T;h>0;h--){
   const y=new Float64Array(N);
   for(let z=0;z<2;z++)for(let k=0;k<=Math.min(h,B);k++)for(let x=0;x<=M;x++){
    const i=idx(z,k,x),a=A[h][i];if(!m[i])continue;
    if((!k&&a)||(h===k&&!a))throw Error("pathwise action/budget");
    risk+=m[i]*R[a&&x<=ceiling?reset:x];
    skip+=a*m[i];
    for(const [j,w] of edges[i][a])y[j]+=m[i]*w;
   }m=y;
  }
  eq(m.reduce((s,x)=>s+x,0),1);eq(skip,5);
  for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let x=0;x<=M;x++)eq(m[idx(z,k,x)],0);
  return risk;
 }
 const exact=valued(null),optimum=exact.V[T][seed];
 if(ceiling===8)eq(optimum,prior.optimum);
 eq(forward(exact.A),optimum);
 const plain=tables(),band=tables();
 let nonNested=0,nonBand=0,n=0,maxLocal=0,witness=null;
 for(let h=1;h<=T;h++)for(let z=0;z<2;z++)for(let k=0;k<=Math.min(B,h);k++){
   if(!k||h===k){
     for(let x=0;x<=M;x++)plain[h][idx(z,k,x)]=band[h][idx(z,k,x)]=+(k>0);
     continue;
   }
   const d=Array.from({length:M+1},(_,x)=>{
      const i=idx(z,k,x),E=a=>R[a&&x<=ceiling?reset:x]+edges[i][a].reduce((s,[j,w])=>s+w*exact.V[h-1][j],0);
      return E(1)-E(0);
   });
   const loss=(cut,cap)=>d.reduce((s,v,x)=>s+(x>=cut&&x<=cap?Math.max(v,0):Math.max(-v,0)),0)/(M+1);
   const pick=cap=>Array.from({length:M+2},(_,i)=>i).reduce((b,x)=>loss(x,cap)<loss(b,cap)-1e-11?x:b,9);
   const u=pick(M),v=pick(ceiling),l=loss(u,M),m=loss(v,ceiling);
   if(l>1e-8)nonNested++;
   if(m>1e-8)nonBand++;
   if(l>maxLocal){maxLocal=l;witness={h,z,k,u,v,d,loss:l,bandLoss:m};}
   n++;
   for(let x=0;x<=M;x++){plain[h][idx(z,k,x)]=+(x>=u);band[h][idx(z,k,x)]=+(x>=v&&x<=ceiling);}
 }
 const r1=forward(plain),r2=forward(band);
 if(r1<optimum-1e-7||r2<optimum-1e-7)throw Error("projection better than exact");
 out.push({p,burst,threshold,feedback,reset,ceiling,optimum,plain:r1,band:r2,plainGap:r1-optimum,bandGap:r2-optimum,nonNested,nonBand,n,maxLocal,witness,downtime:.05});
 }
 const sum=k=>out.reduce((s,x)=>s+x[k],0), max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,controls:out.filter(x=>x.ceiling===8).length,decisionGroups:sum("n"),nonNested:sum("nonNested"),nonBand:sum("nonBand"),maxLocal:max("maxLocal"),maxPlain:max("plainGap"),maxBand:max("bandGap")}};
}
const rows=JSON.parse(readFileSync(new URL('../Q205-BUDGET-TIME-THRESHOLDS/results.json',import.meta.url),'utf8'));console.log(JSON.stringify(study(rows)));
