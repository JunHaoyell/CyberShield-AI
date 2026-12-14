import {readFileSync,writeFileSync} from "node:fs";
const grid={p:[.1,.25,.45],rho:[0,.4,.8,1],quality:[.5,.7,.9,1],scale:[0,4,12,24],shape:[[1,.2,.4],[.25,1,.6]],shock:[[0,1],[0,2],[1,2]],w:[1.4,1,.8],eff:[.72,.9,.86],spent:5,T:100};
const assert=(x,m)=>{if(!x)throw Error(m)},bit=(x,j)=>(x>>j)&1,states=[0,1,2,3,4,5,6,7],ids=[0,1,2],pairs=[[0,1],[0,2],[1,2]];
function fit(p,r,q,J,pair){
 const {w,eff}=grid,z=[0,0,0,0],same=[],lost=[0,0],pbit=b=>b?p:1-p;
 const outer=ids.find(x=>!pair.includes(x));
 const prior=states.map(s=>{
  const [a,b]=pair.map(j=>bit(s,j));return (1-r)*ids.reduce((v,i)=>v*pbit(bit(s,i)),1)+r*(a===b?pbit(a)*pbit(bit(s,outer)):0);
 });
 assert(Math.abs(prior.reduce((a,b)=>a+b,0)-1)<1e-12&&ids.every(j=>Math.abs(states.reduce((a,s)=>a+prior[s]*bit(s,j),0)-p)<1e-12),"matched marginal and normalization");
 const loss=s=>ids.reduce((v,j)=>v+w[j]*bit(s,j),0)+pairs.reduce((v,[i,j],k)=>v+J[k]*bit(s,i)*bit(s,j),0);
 let total=0;
 for(const obs of states){
  const x=states.map(s=>prior[s]*ids.reduce((v,i)=>v*(bit(s,i)===bit(obs,i)?q:1-q),1)),P=x.reduce((v,a)=>v+a,0);
  if(!P)continue;total+=P;
  const mf=ids.map(j=>states.reduce((a,s)=>a+x[s]*bit(s,j),0)/P);
  const pairF=pairs.map(([i,j])=>states.reduce((a,s)=>a+x[s]*bit(s,i)*bit(s,j),0)/P);
  const benefit=(m,b)=>ids.map(i=>eff[i]*(w[i]*m[i]+pairs.reduce((v,t,k)=>v+(t.includes(i)?J[k]*b[k]:0),0)));
  const approx=benefit(mf,pairs.map(([i,j])=>mf[i]*mf[j])),full=benefit(mf,pairF),ind=benefit(mf,[0,0,0]);
  const target=ids.map(i=>states.reduce((v,s)=>v+x[s]*((1-eff[i])*loss(s)+eff[i]*loss(s&~(1<<i))),0));
  const clear=states.reduce((v,s)=>v+x[s]*loss(s),0);
  assert(ids.every(i=>Math.abs(clear-P*full[i]-target[i])<1e-10),"joint score vs exhaustive state transition");
  const arg=v=>v.indexOf(Math.max(...v));
  z[0]+=target[arg(ind)];z[1]+=target[arg(approx)];z[2]+=target[arg(full)];z[3]+=Math.min(...target);
  lost[0]+=target[arg(approx)]-Math.min(...target)>1e-10?P:0;
 }
 assert(Math.abs(total-1)<1e-12&&Math.abs(z[2]-z[3])<1e-10&&z[1]+1e-10>=z[3]&&z[0]+1e-10>=z[3],"optimal and fair");
 if(!r||q===1||J.every(j=>j===0))assert(Math.abs(z[1]-z[3])<1e-10,"independence or perfect alert or additive loss");
 return {marginal:z[0],projected:z[1],joint:z[2],brute:z[3],gap:z[1]-z[3],additiveGap:z[0]-z[3],changedBestMass:lost[0]};
}
function run(old){
 assert(old.n===672,"Q093 continuity");
 const rows=[];for(const p of grid.p)for(const rho of grid.rho)for(const q of grid.quality)for(const k of grid.scale)for(const shape of grid.shape)for(const shock of grid.shock){
  const J=shape.map(x=>x*k),f=fit(p,rho,q,J,shock);
  rows.push({p,rho,q,k,shape,shock,J,downtime:grid.spent,...f});
 }
 const alt=rows.reduce((a,b)=>a.gap>b.gap?a:b);
 return {rows,summary:{n:rows.length,grid,practicalVsMarginal:rows.filter(r=>r.additiveGap>=1).length,practicalVsProjected:rows.filter(r=>r.gap>=1).length,exactVsJointMax:Math.max(...rows.map(r=>Math.abs(r.brute-r.joint))),maxProjected:alt,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q093-FINITE-FPR-VALIDATION/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],a.rows.map(x=>JSON.stringify(x)).join("\n")+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
