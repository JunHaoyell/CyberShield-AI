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
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const v=Array(i+2).fill(0);for(let k=0;k<=i;k++){v[k]+=a[k]*(1-p);v[k+1]+=a[k]*p;}a=v;}return a;}
function run(old,archive){
 const rows=[];
 for(let i=0;i<old.length;i++){
  const r=old[i];if(![.25,.45].includes(r.p)||r.rho!==.8||![.7,.9].includes(r.q)||r.k!==24)continue;
  for(const [a,b] of P)for(const h of [.35,.8]){
   const ref=archive.get([i,a,b,h].join());const reverse=archive.get([i,b,a,h].join());
   const x=fit(r,a,b,h,.75),y=fit(r,b,a,h,.75),oracle=.5*(sum(x.map(min))+sum(y.map(min)));
   ck(Math.abs(sum(x.map(min))-ref)<1e-9&&Math.abs(sum(y.map(min))-reverse)<1e-9,"Q096 oracle reproduction");
   const frontier=x.map((u,k)=>u.map((v,j)=>[v,y[k][j]]).filter(([v,w],j,all)=>!all.some(([vv,ww])=>vv<=v&&ww<=w&&(vv<v||ww<w))));
   const act=(l,m,weight)=>sum(frontier.map(t=>{
    let best=Infinity,ret=0;for(const [x,y] of t){
     const v=weight*x+(1-weight)*y;if(v<best){best=v;ret=l*x+m*y;}
    }
    return ret;
   }));
   const prior=act(.5,.5,.5);
   for(const n of [0,2,8,32])for(const quality of [.5,.65,.9]){
    const p0=1-quality,p1=p0+(2*quality-1)*h,lo=bin(n,p0),hi=bin(n,p1);
    let bayes=0,plugin=0,error=0,total=0;
    for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
     const l=hi[j]*lo[k]/2,m=lo[j]*hi[k]/2;if(l+m===0)continue;total+=l+m;
     bayes+=act(l,m,l/(l+m));plugin+=act(l,m,l===m?.5:l>m?1:0);error+=Math.min(l,m);
    }
    ck(Math.abs(total-1)<1e-9&&bayes<=Math.min(prior,plugin)+1e-9&&oracle<=bayes+1e-9,"Bayes ordering and mass");
    if(n===0||quality===.5)ck(Math.abs(bayes-prior)<1e-9&&Math.abs(error-.5)<1e-9,"no information");
    rows.push([i,a,b,h,n,quality,prior,bayes,plugin,oracle,error,prior-bayes,plugin-bayes]);
   }
  }
 }
 const by=[0,2,8,32].flatMap(n=>[.5,.65,.9].map(q=>{
  const a=rows.filter(r=>r[4]===n&&r[5]===q);
  return {n,q,nrows:a.length,meanError:sum(a.map(r=>r[10]))/a.length,at1VsPrior:a.filter(r=>r[11]>=1).length,maxVsPrior:Math.max(...a.map(r=>r[11])),at1VsPlugin:a.filter(r=>r[12]>=1).length,maxVsPlugin:Math.max(...a.map(r=>r[12]))};
 }));
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}
function inputCSV(s){return new Map(s.trim().split("\n").slice(1).map(x=>x.split(",").map(Number)).filter(x=>x[4]===.75).map(x=>[x.slice(0,4).join(),x[8]]));}

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");const out=run(read("../Q094-CORRELATED-SERVICE-RECOVERY/results.jsonl").trim().split("\n").map(JSON.parse),inputCSV(read("../Q096-PROPAGATING-SERVICE-FAILURES/results.csv")));
if(process.argv[2])writeFileSync(process.argv[2],"q094_index_0based,a,b,h,n_per_probe,calibration_accuracy,prior_rule,bayes,plugin,known_direction,error,no_data_gap,same_data_gap"+"\n"+out.rows.map(r=>r.join(",")).join("\n")+"\n");process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
