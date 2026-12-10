import {readFileSync} from "node:fs";

const ck=(v,s)=>{if(!v)throw Error(s);},ne=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,v)=>s+v,0);
const vec=Array.from({length:8},(_,k)=>[0,1,2].map(i=>k>>i&1)),P=[[.25,.45,.6],[.38,.40,.42],[.62,.26,.5]];
const obs={weak:[[.59,.58,.57],[.41,.42,.43]],good:[[.88,.79,.84],[.12,.21,.16]],asymmetric:[[.95,.59,.83],[.05,.41,.17]],uninformative:[[.5,.5,.5],[.5,.5,.5]]};
const pairs=[[0,1],[0,2],[1,2]],weights=[[1,1,1],[.9,1.5,1.2]],values=[-.6,0,.6,2.4];
const prob=(x,p)=>x.reduce((s,y,i)=>s*(y?p[i]:1-p[i]),1);
const like=(x,a,M)=>prob(a,x.map((k,i)=>M[k?0:1][i]));
const arg=a=>a.reduce((j,x,i)=>x>a[j]+1e-12?i:j,0);
function solve(p,noise,w,bonus,top){
 const F=obs.weak,G=obs[noise],prior=vec.map(x=>prob(x,p));
 const raw=(x,i,j)=>x[i]*w[i]+x[j]*w[j]+x[i]*x[j]*bonus*(Math.min(i,j)===top[0]&&Math.max(i,j)===top[1]);
 const bank=[],done=()=>({dyn:0,fix:0,roll:0,add:0});
 let mass=0,ret=done(),rawRet=done(),rows=[],changes=0;
 ck(vec.every(x=>pairs.every(([i,j])=>raw(x,i,j)>=0)),"nonnegative gains");
 for(let a=0;a<8;a++){
  const u=vec.map((x,k)=>prior[k]*like(x,vec[a],F)),ma=sum(u);mass+=ma;
  const ev=(m,i,j)=>sum(vec.map((x,k)=>m[k]*raw(x,i,j)));
  const fixed=arg(pairs.map(([i,j])=>ev(u,i,j))),ij=pairs[fixed],probz=[],next=vec.map((z,zi)=>{
   const m=u.map((f,k)=>f*like(vec[k],z,G)),mz=sum(m);probz.push(mz);
   const C=vec[0].map((_,i)=>{
    const js=[0,1,2].filter(j=>j!==i),v=js.map(j=>ev(m,i,j)),pick=arg(v);
    const analytic=js.map(j=>{
     const q=p.map((pp,k)=>{
      const f=vec[a][k],s=z[k],lp=pp*(f?F[0][k]:1-F[0][k])*(s?G[0][k]:1-G[0][k]),ln=(1-pp)*(f?F[1][k]:1-F[1][k])*(s?G[1][k]:1-G[1][k]);return lp/(lp+ln);
     });
     return mz*(q[i]*w[i]+q[j]*w[j]+(Math.min(i,j)===top[0]&&Math.max(i,j)===top[1]?bonus*q[i]*q[j]:0));
    });
    ck(v.every((x,j)=>ne(x,analytic[j])),"bayesian factor crosscheck");
    return {i,j:js[pick],risk:v[pick]};
   });
   return {m,C};
  });
  ck(ne(sum(probz),ma),"observations");
  const cand=[0,1,2].map(i=>sum(next.map(z=>z.C[i].risk))),D=arg(cand),R=cand[ij[1]]>cand[ij[0]]+1e-12?ij[1]:ij[0];
  const P=arg(w.map((x,i)=>x*sum(u.map((v,k)=>v*vec[k][i]))));
  ck(cand[D]+1e-9>=cand[R]&&cand[R]+1e-9>=ev(u,...ij),"ordering");
  if(noise==="uninformative")ck(ne(cand[D],ev(u,...ij)),"blind second observation");
  ret.dyn+=cand[D];ret.roll+=cand[R];ret.fix+=ev(u,...ij);ret.add+=cand[P];
  for(let j=0;j<8;j++){
   const {m,C}=next[j],actions={dyn:[D,C[D].j],roll:[R,C[R].j],fix:ij,add:[P,C[P].j]};
   for(const [k,act] of Object.entries(actions))rawRet[k]+=ev(m,...act);
   rows.push([a,j,sum(m),...Object.values(actions).flat()]);
   ck(Object.values(actions).every(([a,b])=>a!==b),"exactly two distinct recoveries");
  }
  if(D!==R)changes+=ma;
 }
 ck(ne(mass,1)&&Object.keys(ret).every(k=>ne(ret[k],rawRet[k])),"mass and policy replay");
 return {ret,changes,rows,vsRoll:ret.dyn-ret.roll,vsFix:ret.dyn-ret.fix,vsAdd:ret.dyn-ret.add};
}
function run58(Q){
 ck(Q.n===32&&Q.fixedReplays===1024&&Q.out.every(x=>ne(x.exact,x.roll)),"Q057 reconciliation");
 const rows=[],paths=[];
 for(const [ip,p] of P.entries())for(const noise of Object.keys(obs))for(const [iw,w] of weights.entries())for(const bonus of values)for(const top of [[0,1],[1,2]]){
  const a=solve(p,noise,w,bonus,top);rows.push({id:rows.length,ip,noise,iw,bonus,top,...a,rows:undefined});paths.push(a.rows);
 }
 const max=key=>rows.reduce((a,b)=>a[key]>=b[key]?a:b);
 return {rows,paths,n:rows.length,replayed:sum(paths.map(x=>x.length)),maxRoll:max("vsRoll"),maxFix:max("vsFix"),maxAdd:max("vsAdd"),training:0,formal:0,config:{P,obs,weights,values,T:40,cost:2}};
}

const q=JSON.parse(readFileSync(new URL("../Q057-ADAPTIVE-CALIBRATION-STOP/summary.json",import.meta.url),"utf8"));const r=run58(q);if(!process.argv.includes("--all"))delete r.paths;console.log(JSON.stringify(r,null,2));
