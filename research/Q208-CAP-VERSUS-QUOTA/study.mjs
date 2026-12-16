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
 const A=tables(),V=tables(),band=tables();let defects=0,strictNoops=0,maxGroup=0;
 for(let h=1;h<=T;h++)for(let z=0;z<2;z++)for(let k=0;k<=B;k++){
  const ds=[];
  for(let x=0;x<=M;x++){
   const i=idx(z,k,x),E=a=>R[a&&x<=ceiling?reset:x]+edges[i][a].reduce((s,[j,w])=>s+w*V[h-1][j],0);
   const v0=E(0),v1=k?E(1):Infinity, use=+(v1<v0-1e-12);
   V[h][i]=use?v1:v0;A[h][i]=use;ds.push(k?v1-v0:0);
   if(k&&x>ceiling&&v1<v0-1e-8)strictNoops++;
  }
  const loss=cut=>ds.reduce((s,d,x)=>s+(x>=cut&&x<=ceiling?Math.max(0,d):Math.max(0,-d)),0)/(M+1);
  const cut=Array.from({length:M+2},(_,j)=>j).reduce((best,j)=>loss(j)<loss(best)-1e-11?j:best,9);
  if(loss(cut)>1e-8)defects++;
  maxGroup=Math.max(maxGroup,loss(cut));
  for(let x=0;x<=M;x++)band[h][idx(z,k,x)]=+(k>0&&x>=cut&&x<=ceiling);
 }
 if(strictNoops)throw Error("dominated no-op");
 function forward(policy,h0,z0,x0,k0){
   let m=new Float64Array(N);m[idx(z0,k0,x0)]=1;let risk=0,spend=0;
   for(let h=h0;h>0;h--){
    const y=new Float64Array(N);
    for(let z=0;z<2;z++)for(let k=0;k<=B;k++)for(let x=0;x<=M;x++){
     const i=idx(z,k,x);if(!m[i])continue;const a=policy[h][i];
     if(k===0&&a)throw Error("budget");
     risk+=m[i]*R[a&&x<=ceiling?reset:x];spend+=m[i]*a;
     for(const [j,w] of edges[i][a])y[j]+=m[i]*w;
    }m=y;
   }
   eq(m.reduce((s,v)=>s+v,0),1);
   const used=Array(k0+1).fill(0);
   for(let z=0;z<2;z++)for(let k=0;k<=B;k++)for(let x=0;x<=M;x++){
     const v=m[idx(z,k,x)];if(k>k0&&v>1e-12)throw Error("new budget");if(k<=k0)used[k0-k]+=v;
   }
   eq(spend,used.reduce((s,v,j)=>s+j*v,0));return {risk,spend,used};
 }
 const cap=forward(A,T,0,0,B),interval=forward(band,T,0,0,B);
 eq(cap.risk,V[T][seed]);
 let gain=prior.diag[0].risk-cap.risk;if(gain<-1e-7)throw Error("subset");
 let witness=null;
 if(prior.diag.length>2){
   const {h,z,k,x}=prior.diag[2],i=idx(z,k,x),allow=forward(A,h,z,x,k),linked=forward(band,h,z,x,k);
   eq(allow.risk,V[h][i]);
   witness={h,z,k,x,priorGap:prior.diag[2].gap,capDecision:A[h][i],capIntervalGap:linked.risk-allow.risk,capSpending:allow.spend};
 }
 out.push({p,burst,threshold,feedback,reset,ceiling,cap,interval,exactQuota:prior.diag[0].risk,gain,intervalGap:interval.risk-cap.risk,defects,strictNoops,maxGroup,witness});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,maxGain:max("gain"),maxIntervalGap:max("intervalGap"),groups:out.reduce((s,x)=>s+x.defects,0),gainAtLeastOne:out.filter(x=>x.gain>=1-1e-9).length,followup:out.filter(x=>x.witness).length,maxFollowupGap:Math.max(...out.filter(x=>x.witness).map(x=>x.witness.capIntervalGap))}};
}
const rows=JSON.parse(readFileSync(new URL('../Q207-BAND-REACHABILITY-AUDIT/results.json',import.meta.url),'utf8'));console.log(JSON.stringify(study(rows)));
