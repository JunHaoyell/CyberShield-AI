import {readFileSync} from 'node:fs';
function study(input){
 const T=100,B=5,M=8,N=2*(B+1)*(M+1),idx=(z,k,x)=>(z*(B+1)+k)*(M+1)+x;
 const out=[];let checks=0;
 function eq(a,b){if(Math.abs(a-b)>1e-7)throw Error([a,b]);checks++;}
 for(const prior of input) {
 const {p,burst,threshold,feedback,reset,cut}=prior;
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
    risk+=m[i]*R[a?reset:x];
    skip+=a*m[i];
    for(const [j,w] of edges[i][a])y[j]+=m[i]*w;
   }m=y;
  }
  eq(m.reduce((s,x)=>s+x,0),1);eq(skip,5);
  for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let x=0;x<=M;x++)eq(m[idx(z,k,x)],0);
  return risk;
 }
 const exact=valued(null), optimum=exact.V[T][seed];
 eq(optimum,prior.optimum);eq(forward(exact.A),optimum);
 const base=valued(z=>cut[z]);eq(base.V[T][seed],prior.base);
 let fit=base, bestParams=[0,0], candidates=0, checked=0, nonThreshold=0;
 for(const g of [1,3,5])for(const j of [0,1,2]){
   const policy=valued((z,k,h)=>Math.max(1,Math.min(9,cut[z]+(100*k<5*h?j:0)-(100*k>5*h?g:0))));
   candidates++;
   if(policy.V[T][seed]<fit.V[T][seed]){fit=policy;bestParams=[g,j];}
 }
 eq(forward(fit.A),fit.V[T][seed]);
 function improved(old){
   const A=tables();
   for(let h=1;h<=T;h++)step(h,old.V[h-1],1,null,null,A[h]);
   const u=valued(null,A);
   if(u.V[T][seed]>old.V[T][seed]+1e-7)throw Error('policy improvement');
   return u;
 }
 let obj=fit, control=base;
 const scores=[],staticScores=[];
 for(let pass=1;pass<=8;pass++){
   obj=improved(obj);control=improved(control);
   scores.push(obj.V[T][seed]);staticScores.push(control.V[T][seed]);
   if(pass===2)eq(staticScores[1],prior.scores[3]);
 }
 eq(forward(obj.A),scores.at(-1));eq(forward(control.A),staticScores.at(-1));
 // Losslessly encode exact choices as a first-action threshold if monotonically ordered.
 let minCut=0,maxCut=0;
 for(let h=1;h<=T;h++)for(let z=0;z<2;z++)for(let k=1;k<Math.min(h,B+1);k++){
   let seen=false,j=9; checked++;
   for(let x=0;x<=M;x++){
     if(exact.A[h][idx(z,k,x)]){if(!seen)j=x;seen=true;}
     else if(seen){nonThreshold++;break;}
   }
   if(cut[z]===j)minCut++;else maxCut++;
 }
 const gap=Math.min(prior.optimum+prior.strongGap,scores.at(-1),staticScores.at(-1))-optimum;
 if(gap < -1e-7)throw Error('optimal');
 out.push({p,burst,threshold,feedback,reset,cut,optimum,prior:prior.strongGap,fit:fit.V[T][seed],bestParams,candidates,scores,staticScores,gap,checked,nonThreshold,cutSame:minCut,cutDifferent:maxCut,downtime:.05});
 }
 const max=out.reduce((a,b)=>a.gap>=b.gap?a:b);
 return {out,summary:{n:out.length,checks,max,over:out.filter(x=>x.gap>=1-1e-9).length,checked:out.reduce((s,x)=>s+x.checked,0),nonThreshold:out.reduce((s,x)=>s+x.nonThreshold,0),
 stages:[1,2,4,8].map(i=>({i,max:Math.max(...out.map(x=>Math.min(x.scores[i-1],x.staticScores[i-1])-x.optimum)),over:out.filter(x=>Math.min(x.scores[i-1],x.staticScores[i-1])-x.optimum>=1-1e-9).length}))}};
}
function monotonicity(input) {
 let checks=0;
 for(const {burst,threshold,feedback} of input)for(const z of [0,1])for(let x=0;x<8;x++){
  const F=(s,b)=>{const up=(z?burst:.04)+(s>=threshold?feedback:0);return [-1,0,1].map(d=>Math.max(0,Math.min(8,s+d))<=b).reduce((v,i,d)=>v+(i?[.05,.95-up,up][d]:0),0);};
  for(let b=0;b<=8;b++){if(F(x,b)+1e-12<F(x+1,b))throw Error('FOSD');checks++;}
 }
 return checks;
}
const rows=JSON.parse(readFileSync(new URL('../Q204-ENDOGENOUS-DETERIORATION/results.json',import.meta.url),'utf8'));console.log(JSON.stringify({...study(rows),cdfChecks:monotonicity(rows)}));
