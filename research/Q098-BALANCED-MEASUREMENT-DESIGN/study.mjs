import {readFileSync,writeFileSync} from "node:fs";
const I=[0,1,2],S=[0,1,2,3,4,5,6,7],B=[0,1],P=[[0,1],[0,2],[1,2]],E=[.72,.9,.86],W=[1.4,1,.8],H=[0,.35,.8,1],F=[.75,1],D=.25;
const ck=(b,m)=>{if(!b)throw Error(m)},bit=(x,j)=>(x>>j)&1, sum=x=>x.reduce((a,b)=>a+b,0),arg=x=>x.indexOf(Math.min(...x));
function fit(r,from,to,h,f){
 const {p,rho,q,J,shock}=r,pb=x=>x?p:1-p,o=I.find(i=>!shock.includes(i));
 const pr=S.map(s=>(1-rho)*I.reduce((v,i)=>v*pb(bit(s,i)),1)+rho*(bit(s,shock[0])===bit(s,shock[1])?pb(bit(s,shock[0]))*pb(bit(s,o)):0));
 const L=S.map(s=>sum(I.map(i=>W[i]*bit(s,i)))+sum(P.map(([i,j],k)=>J[k]*bit(s,i)*bit(s,j))));
 const C=S.map(s=>I.map(i=>(1-E[i])*L[s]+E[i]*L[s&~(1<<i)]));
 const tables=[];
 for(const obs of S){
  const a=S.map(s=>pr[s]*I.reduce((v,i)=>v*(bit(s,i)===bit(obs,i)?q:1-q),1));
  const v=I.map(i=>{
   let mid=0,premid=0;const y=[[0,0,0],[0,0,0]];
   for(const s of S)for(const z of B){
    const pz=a[s]*(z?E[i]:1-E[i]),s1=z?s&~(1<<i):s,lat=z*bit(s,i);
    premid+=pz*L[s1];const hc=bit(s1,from)*(1-bit(s1,to))*h;
    for(const is of B){
     const mass=pz*(is?hc:1-hc),s2=is?s1|(1<<to):s1;
     mid+=mass*L[s2];
     for(const b of B)for(const j of I)y[b][j]+=mass*(b===lat?f:1-f)*C[s2][j];
    }
   }
   return {premid,mid,y,dyn:D*mid+Math.min(...y[0])+Math.min(...y[1]),locked:D*mid+Math.min(...I.map(j=>y[0][j]+y[1][j]))};
  });
  tables.push(v.flatMap(a=>I.flatMap(j=>I.map(k=>D*a.mid+a.y[0][j]+a.y[1][k]))));
 }
 return tables;
}
const min=x=>Math.min(...x);
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const v=Array(i+2).fill(0);for(let k=0;k<=i;k++){v[k]+=a[k]*(1-p);v[k+1]+=a[k]*p;}a=v;}return a;}function law(n,p,m,v){
 let a=[1];for(const z of [...Array(n).fill(p),...Array(m).fill(v)]){
  ck(z>=0&&z<=1,"valid measurement");
  const b=Array(a.length+1).fill(0);a.forEach((x,i)=>{b[i]+=x*(1-z);b[i+1]+=x*z;});a=b;
 }return a;
}
function errors(A,B){
 let wrong=0,tie=0;for(let j=0;j<A.length;j++)for(let k=0;k<B.length;k++){if(j<k)wrong+=A[j]*B[k];if(j===k)tie+=A[j]*B[k];}
 ck(Math.abs(sum(A)*sum(B)-1)<1e-10,"normalized");
 return [wrong,tie];
}
function weights(x,y,w){let a=0,b=0;for(let i=0;i<x.length;i++){
 let k=0;for(let j=1;j<x[i].length;j++){
  const jv=w*x[i][j]+(1-w)*y[i][j],kv=w*x[i][k]+(1-w)*y[i][k];
  if(jv<kv||(jv===kv&&x[i][j]+y[i][j]<x[i][k]+y[i][k]))k=j;
 }
 a+=x[i][k];b+=y[i][k];
}return [a,b];}
function run(old,pre){
 ck(pre.length===1728,"prior archive count");
 const rows=[];
 for(const r of pre.filter(r=>r[4]===32&&r[5]===.65)){
  const [i,a,b,h]=r, x=fit(old[i],a,b,h,.75),y=fit(old[i],b,a,h,.75);
  const left=weights(x,y,1),right=weights(x,y,0),prior=sum(weights(x,y,.5))/2,oracle=(left[0]+right[1])/2,bad=(left[1]+right[0])/2;
  ck(Math.abs(prior-r[6])<1e-9&&Math.abs(oracle-r[9])<1e-9,"Q097 prior and oracle");
  const risk=(A,B)=>{const [w,t]=errors(A,B);return [(1-w-t)*oracle+w*bad+t*prior,w+.5*t];};
  const base=.35,g=.30*h;
  for(const n of [8,32,128])for(const m of [0,.5,.75]){
   const off=m*g;
   // Opposite offsets in the two possible worlds. Reverse world swaps the observed counts.
   const [unbalanced,err1]=risk(law(n,base+g-off,0,0),law(n,base+off,0,0));
   const [balanced,err2]=risk(law(n/2,base+g-off,n/2,base+g+off),law(n/2,base+off,n/2,base-off));
   if(m===0)ck(Math.abs(unbalanced-balanced)<1e-10,"same data distribution at zero bias");
   if(m===.5)ck(Math.abs(err1-.5)<1e-10,"equal-law construction");
   rows.push([i,a,b,h,n,m,prior,oracle,bad,unbalanced,balanced,err1,err2,prior-balanced,unbalanced-balanced]);
  }
 }
 const by=[8,32,128].flatMap(n=>[0,.5,.75].map(m=>{
  const a=rows.filter(r=>r[4]===n&&r[5]===m),avg=k=>sum(a.map(r=>r[k]))/a.length;
  return {n,m,fixtures:a.length,unbalancedError:avg(11),balancedError:avg(12),balancedAt1VsPrior:a.filter(r=>r[13]>=1).length,maxBalancedVsPrior:Math.max(...a.map(r=>r[13])),maxDesignGain:Math.max(...a.map(r=>r[14])),worstUnbalancedVsPrior:Math.max(...a.map(r=>r[9]-r[6]))};
 }));
 return {rows,summary:{n:rows.length,by,knownPriorRegretMax:Math.max(...rows.map(r=>r[6]-r[7])),exactAliasAlwaysZeroInformation:true,training:0,formal:0}};
}
function parse(s){return s.trim().split("\n").slice(1).map(l=>l.split(",").map(Number));}

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");const out=run(read("../Q094-CORRELATED-SERVICE-RECOVERY/results.jsonl").trim().split("\n").map(JSON.parse),parse(read("../Q097-SYNTHETIC-DIRECTION-CALIBRATION/results.csv")));
if(process.argv[2])writeFileSync(process.argv[2],"q094_index_0based,a,b,h,n_per_arm,bias_multiple,prior_risk,known_risk,wrong_direction_risk,unbalanced_risk,balanced_risk,unbalanced_error,balanced_error,balanced_gain_vs_prior,study_design_gain"+"\n"+out.rows.map(r=>r.join(",")).join("\n")+"\n");process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
