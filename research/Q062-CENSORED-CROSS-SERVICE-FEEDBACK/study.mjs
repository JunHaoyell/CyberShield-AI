import {readFileSync} from "node:fs";

const ck=(x,s)=>{if(!x)throw Error(s);},near=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,x)=>s+x,0);
const modes=[[0,0],[0,1],[1,0],[1,1]],weights=[[1,1],[1.2,1],[1,1.25],[1.4,1],[1,1.4]];
const fam={wide:[[[.18,.22,.60],[.67,.20,.13]],[[.12,.28,.60],[.63,.24,.13]]],narrow:[[[.25,.23,.52],[.36,.25,.39]],[[.22,.29,.49],[.35,.25,.40]]],late:[[[.25,.1,.65],[.25,.55,.20]],[[.27,.06,.67],[.27,.53,.20]]]};
function likelihood(row,C){return C===1?[row[0],row[1]+row[2]]:C===2?[row[0],row[1],row[2]]:row;}
function build(n,sets){
 let r=[{l:[1,1],seen:[],c:0}];for(let i=0;i<n;i++)r=r.flatMap(o=>sets[0].map((_,a)=>({l:o.l.map((v,s)=>v*sets[s][a]),seen:[...o.seen,a],c:o.c+(a===sets[0].length-1)})));return r;
}
const prior=(r)=>modes.map(([a,b])=>(a===b?1+r:1-r)/4);
const choose=(sc)=>sc[0]>=sc[1]-1e-12?0:1;
function model(name,N,C,rho,trace=null){
 const D=fam[name],states=prior(rho),ls=D.map((d,i)=>build(N[i],d.map(x=>likelihood(x,C[i]))));
 for(const s of ls)ck([0,1].every(k=>near(sum(s.map(o=>o.l[k])),1)),"observation mass");
 const chance=modes.map(([a,b])=>[D[0][a][0]+D[0][a][1],D[1][b][0]+D[1][b][1]]);
 let mass=0,dist=0,total={exact:0,local:0,pool:0,guard:0,oracle:0},different=0;
 for(const a of ls[0])for(const b of ls[1]){
  const L=modes.map(([i,j])=>a.l[i]*b.l[j]),m=sum(states.map((p,i)=>p*L[i]));mass+=m;
  const ev=(r)=>{const p=prior(r).map((p,i)=>p*L[i]),u=sum(p);return [0,1].map(j=>sum(p.map((s,i)=>s*chance[i][j]))/u);};
  const A=ev(rho),l=ev(0),p=ev(.6),g=ev(.25);
  const bx=modes.map(([i,j])=>(states[i*2+j]*L[i*2+j])/m);
  ck(A.every((v,j)=>near(v,sum(bx.map((b,i)=>b*chance[i][j])))),"enumerated posterior");
  if(rho===0|| (name==="late"&&C[0]===1&&C[1]===1))ck(A.every((v,i)=>near(v,l[i])),"no applicable sharing information");
  for(const w of weights){
   const sc=s=>s.map((v,i)=>v*w[i]),q=sc(A),co={exact:choose(q),local:choose(sc(l)),pool:choose(sc(p)),guard:choose(sc(g))};
   for(const [k,j] of Object.entries(co))total[k]+=m*q[j];
   if(trace)trace.push([a.seen.join(''),b.seen.join(''),m,weights.indexOf(w),...A,...l,...p,...g,co.exact,co.local,co.pool,co.guard]);
   total.oracle+=m*sum(bx.map((x,i)=>x*Math.max(...sc(chance[i]))));
   if(co.exact!==co.local)different+=m;
   ck(q[co.exact]+1e-9>=Math.max(...Object.values(co).map(i=>q[i])),"upper");
  }
 }
 ck(near(mass,1)&&total.oracle>=total.exact-1e-9,"mass and oracle");
 return {name,N,C,rho,total,paths:ls[0].length*ls[1].length,different,vsLocal:total.exact-total.local,poolVsLocal:total.pool-total.local,guardVsLocal:total.guard-total.local};
}
function run62(Q){
 ck(Q.rows.length===10&&Q.matchedComparatorAudits===4&&Q.passedNewFormal===0,"Q061 scope");
 const rows=[];
 for(const name of Object.keys(fam))for(const rho of [-.6,0,.6,.95])for(const N of [[0,0],[4,0],[4,2]])for(const C of [[1,1],[2,1],[2,2]])rows.push(model(name,N,C,rho));
 const max=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b),bad=rows.reduce((a,b)=>a.poolVsLocal<=b.poolVsLocal?a:b);
 const m=max('vsLocal'),trace=[];model(m.name,m.N,m.C,m.rho,trace);
 return {rows,trace,n:rows.length,maxLocal:max("vsLocal"),maxPool:max("poolVsLocal"),bad,paths:sum(rows.map(a=>a.paths)),formal:0,training:0,config:{weights,fam,slots:5,horizon:100}};
}

const q=JSON.parse(readFileSync(new URL("../Q061-MECHANISM-EVIDENCE-AUDIT/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run62(q),null,2));
