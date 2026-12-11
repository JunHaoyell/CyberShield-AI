import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},eps=1e-9;
function bin(n,p){
 if(p===0||p===1)return Array.from({length:n+1},(_,k)=>+(k===n*p));
 if(p>.5)return bin(n,1-p).reverse();
 const a=[(1-p)**n];for(let k=1;k<=n;k++)a.push(a[k-1]*(n-k+1)/k*p/(1-p));return a;
}
function integrate(N,s,g){
 const m=bin(N,s),z=.5+g;let e=0;
 for(let i=0;i<=N;i++){
  const a=bin(i,z).reduce((sum,p,j)=>sum+p*(j<i/2?1:j===i/2?.5:0),0);
  e+=m[i]*a;
 }
 const law=[new Float64Array(2*N+1),new Float64Array(2*N+1)];
 law[0][N]=law[1][N]=1;
 for(let n=0;n<N;n++)for(let k=0;k<2;k++){
  const q=new Float64Array(2*N+1),p=k?z:1-z;
  for(let i=N-n;i<=N+n;i++){
   const w=law[k][i];q[i-1]+=w*s*(1-p);q[i]+=w*(1-s);q[i+1]+=w*s*p;
  }
  law[k]=q;
 }
 const d=law[0].reduce((v,a,i)=>v+Math.min(a,law[1][i])/2,0);
 const sign=law[1].reduce((v,a,i)=>v+a*(i<N?1:i===N?.5:0),0);
 ck(Math.abs(d-e)<eps&&Math.abs(sign-e)<eps,"independent likelihood error");
 ck(law.every(a=>Math.abs(a.reduce((v,x)=>v+x,0)-1)<eps),"probability normalization");
 const miss=(1-s)**N;
 ck(e+.000000001>=.5*miss&&e<=.5+eps,"exposure bounds");
 if(s===0)ck(Math.abs(e-.5)<eps,"lack of support");
 return {e,miss,information:1-2*e};
}
function run88(q){
 ck(q.n===1440&&q.agg[1].atLeast1By8===22,"Q087 recovery");
 const rows=[];
 for(const N of [16,64,256])for(const prevalence of [.10,.25,.50])for(const logging of [0,.02,.10,.25,.50])
 for(const gamma of [.10,.20,.35]){
   const s=prevalence*logging,V=integrate(N,s,gamma);
   for(const scale of [8,16,24]){
    const cost=5,oracleGap=prevalence*scale*gamma,
     regret=oracleGap*V.e,agnostic=oracleGap/2,gain=agnostic-regret;
    ck(cost===5&&regret>=-eps&&gain>=-eps,"hard cap and benchmark");
    rows.push({N,prevalence,logging,gamma,scale,cost,s,...V,expectedInformative:N*s,oracleGap,regret,agnostic,gain});
   }
 }
 const threshold=rows.filter(x=>x.oracleGap>=2-eps);
 const counts=[0,.02,.1,.25,.5].map(logging=>{
   const a=rows.filter(x=>x.logging===logging),b=a.filter(x=>x.oracleGap>=2-eps),best=a.reduce((a,b)=>a.gain>=b.gain?a:b);
   return {logging,n:a.length,reachable:b.length,practical:a.filter(x=>x.gain>=1-eps).length,
     residualAt1:b.filter(x=>x.regret>=1-eps).length,best};
 });
 return {n:rows.length,rows,counts,theoreticallyReachable:threshold.length,formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q087-ADAPTIVE-LABEL-LOWER-BOUND/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run88(q),null,2));
