import {readFileSync} from "node:fs";

const ck=(v,m)=>{if(!v)throw Error(m);}, near=(a,b)=>Math.abs(a-b)<1e-9;
const sum=a=>a.reduce((s,v)=>s+v,0), best=a=>a.reduce((i,v,j)=>v>a[i]+1e-12?j:i,0);
function replay(Q,raw){
 const rows=raw.flatMap(x=>x.trimEnd().split(/\r?\n/).slice(1).map(l=>l.split(",").map((x,i)=>i===1?x:Number(x))));
 ck(rows.length===Q.total&&new Set(rows.map(x=>x[2])).size===rows.length&&rows.every(x=>x[3]===5),"prior split and downtime");
 for(const s of Q.result){const a=rows.filter(x=>x[0]===s.id&&x[1]==="dev");ck(a.length===s.n&&near(sum(a.map(x=>x[5]-x[7+Q.ranking[0].j]))/a.length,s.oracleVsWindow.mean),"prior paired result");}
 return rows.length;
}
function model(Q,noise,r,d,shape){
 const {p,weights,actual}=Q.config,[se,fp]=actual[noise];const A=Array.from({length:8},(_,a)=>[0,1,2].map(i=>a>>i&1));
 const L=A.map(x=>p.map(row=>row.reduce((z,h,i)=>z*(x[i]?h*se[i]+(1-h)*fp[i]:h*(1-se[i])+(1-h)*(1-fp[i])),1)));
 const g=A.map(x=>p.map(row=>row.map((h,i)=>{const a=h*(x[i]?se[i]:1-se[i]);return a/(a+(1-h)*(x[i]?fp[i]:1-fp[i]));})));
 ck(near(sum(L.map(x=>x[0])),1)&&near(sum(L.map(x=>x[1])),1),"emissions");
 const w=(t,i)=>weights[i]*(shape==="flat"?1:[2.2,1.8,1.6][i]**+(t===[2,3,4][i]));
 const future=(q,dt)=>.5+(q-.5)*r**dt;
 const pred=(q,a)=>{const v=[(1-q)*L[a][0],q*L[a][1]];return [sum(v),v[1]/sum(v)];};
 const score=(q,a,t)=>p[0].map((_,i)=>w(t,i)*((1-q)*g[a][0][i]+q*g[a][1][i])+sum(Array.from({length:d-1},(_,k)=>{
 const u=future(q,k+1);return w(t+k+1,i)*((1-u)*p[0][i]+u*p[1][i]);})));
 let choices=0,nodes=0,audit=0;
 const build=(q,t,h,mass)=>{
  nodes++;const k=h.at(-1),u=score(q,k,t),i=best(u),take=u[i];
  const kids=t<3?A.map((_,a)=>{const [m,z]=pred(future(q,1),a);return build(z,t+1,[...h,a],mass*m);}):[];
  const exp=f=>sum(kids.map(x=>x.mass/mass*f(x)));
  const fixed=[take,...(kids[0]?.fixed.map((_,i)=>exp(c=>c.fixed[i]))??[])];
  const dpwait=kids.length?exp(c=>c.dp):-Infinity,wfix=kids.length?Math.max(...fixed.slice(1)):-Infinity;
  const da=take>=dpwait-1e-12,ra=take>=wfix-1e-12,dp=da?take:dpwait,roll=ra?take:exp(c=>c.roll);
  if(da!==ra)choices++;
  ck(dp+1e-9>=roll&&roll+1e-9>=Math.max(...fixed),"local rollout dominance");
  if(h.every(x=>x===0||x===3||x===7)){
   const latent=[0,0];for(let z=0;z<2**h.length;z++){
    let v=.5;for(let j=0;j<h.length;j++){const b=z>>j&1;v*=L[h[j]][b];if(j)v*=b===(z>>(j-1)&1)?(1+r)/2:(1-r)/2;}latent[z>>(h.length-1)&1]+=v;
   }
   ck(near(sum(latent),mass)&&near(q,latent[1]/sum(latent)),"latent path crosscheck");
   if(t===0) ck(u.every((v,i)=>near(v, w(0,i)*sum(latent.map((v,z)=>v*g[k][z][i]))/mass+sum(Array.from({length:d-1},(_,dt)=>{
    let u=0;for(let z=0;z<2**(dt+2);z++){let a=latent[z&1];for(let j=1;j<=dt+1;j++)a*=(z>>j&1)===(z>>(j-1)&1)?(1+r)/2:(1-r)/2;u+=a*p[z>>(dt+1)&1][i];}return w(dt+1,i)*u/mass;
   })))),"direct future protection");audit++;
  }
  return {kids,fixed,mass,i,t,take,dp,roll,da,ra,h};
 };
 const roots=A.map((_,a)=>{const [m,q]=pred(.5,a);return build(q,0,[a],m);});
 const fixed=roots[0].fixed.map((_,k)=>sum(roots.map(x=>x.mass*x.fixed[k]))),fi=best(fixed);
 const dyn=sum(roots.map(x=>x.mass*x.dp)),roll=sum(roots.map(x=>x.mass*x.roll));
 let mass=0,dpReplay=0,rReplay=0,fReplay=0,timing=0,lines=[];
 const inspect=(x,D,R,F)=>{
  if(!D&&x.da)D=x;if(!R&&x.ra)R=x;if(x.t===fi)F=x;
  if(x.kids.length){x.kids.forEach(c=>inspect(c,D,R,F));return;}
  ck(D&&R&&F,"one booking pathwise each policy");
  const risk=[D,R,F].map(u=>u.take);
  mass+=x.mass;dpReplay+=x.mass*risk[0];rReplay+=x.mass*risk[1];fReplay+=x.mass*risk[2];if(D.t!==R.t)timing+=x.mass;
  lines.push([x.h.join(""),x.mass,D.t,D.i,R.t,R.i,F.t,F.i,...risk].join(","));
 };
 roots.forEach(x=>inspect(x,null,null,null));ck(near(mass,1)&&near(dpReplay,dyn)&&near(rReplay,roll)&&near(fReplay,fixed[fi]),"forward policy replay");
 return {stats:{noise,r,d,shape,fixed,fi,dyn,roll,vsFixed:dyn-fixed[fi],vsRoll:dyn-roll,timing,choices,nodes,audit,leaves:lines.length,downtime_ticks:1,accounting_ticks:20},lines};
}
function run48(Q,raw){
 const inputRows=replay(Q,raw),result=[],trace=[];
 for(const noise of ["same","weak","shift"])for(const r of [0,.75,.95])for(const d of [1,3])for(const shape of ["flat","pulses"]){
  const v=model(Q,noise,r,d,shape);
  result.push({id:result.length,...v.stats});trace.push(v.lines);
 }
 const p=result.reduce((a,b)=>a.vsRoll>=b.vsRoll?a:b),f=result.reduce((a,b)=>a.vsFixed>=b.vsFixed?a:b);
 return {summary:{inputRows,exploratory:true,training:0,formal:0,result,max_vs_rollout:p,max_vs_fixed:f,decision_histories:sum(result.map(x=>x.nodes)),terminal_histories:sum(result.map(x=>x.leaves)),independent_prefix_checks:sum(result.map(x=>x.audit)),practical_margin_per_100_ticks:1,blocks_per_100:5},trace};
}

const get=n=>readFileSync(new URL("../Q047-PERSISTENT-REGIME-FILTER/"+n,import.meta.url),"utf8");
const r=run48(JSON.parse(get("summary.json")),["same","weak","shift"].map(n=>get("raw-"+n+".csv")));
console.log(JSON.stringify(process.argv.includes("--all")?r:r.summary,null,2));
