import {readFileSync} from "node:fs";

const ck=(v,s)=>{if(!v)throw Error(s);},ne=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,v)=>s+v,0);
const d=[1,1,4,4,2,3],N=12,B=5,H=100,E=Array.from({length:6},(_,i)=>i),J=i=>E.filter(j=>j!==i&&d[i]+d[j]===B);
const R=[
 [[.65,.24,.72,.22,.55,.35],[.25,.70,.28,.76,.30,.65]],
 [[.31,.60,.40,.69,.51,.38],[.50,.33,.63,.35,.59,.31]]
];
const W=[1,1,1.18,.96,1.2,1.1];
const P=[[[0,2],[1,3]],[[0,3],[1,2]]];
const choose=(a,f)=>a.reduce((i,j)=>f(j)>f(i)+1e-12?j:i);
function books(i,j,mode,bonus,pair,window){
 const gain=(k,t)=>W[k]*(window&&t>=7?(k%2?1.5:1.15):1)*mode[k];
 const together=t=>bonus*mode[i]*mode[j]*(pair.some(([a,b])=>a===Math.min(i,j)&&b===Math.max(i,j)));
 let u=0,v=0,occ=0;
 for(let t=0;t<N;t++){
  const service=(t<d[i]?i:t<B?j:null);if(service!==null)occ++;
  if(t>=d[i])u+=gain(i,t);if(t>=B)u+=gain(j,t)+together(t);
 }
 v=sum(Array.from({length:N-d[i]},(_,k)=>gain(i,k+d[i])))+sum(Array.from({length:N-B},(_,k)=>gain(j,k+B)+together(k+B)));
 ck(ne(u,v)&&occ===5&&d[i]+d[j]===B,"shared repair occupancy");
 return u;
}
function bin(n,p){let a=[1];for(let t=0;t<n;t++)a=Array.from({length:t+2},(_,k)=>(a[k]??0)*(1-p)+(a[k-1]??0)*p);return a;}
function fixture(m,rel,bonus,top,window,fixedRead=false){
 const pair=P[top],M=R[m],A=E.flatMap(i=>J(i).map(j=>[i,j]));
 const gains=Object.fromEntries(A.map(([i,j])=>[[i,j].join(":"),M.map(mode=>books(i,j,mode,bonus,pair,window))]));
 const score=(ij,q)=>{const [g,h]=gains[ij.join(":")];return (1-q)*g+q*h;};
 const distribution=E.map(i=>bin(fixedRead?1:d[i],rel));
 const res={fixed:0,roll:0,dynamic:0,oracle:0},details=[];let fixes=0;
 for(const u of [0,1]){
  const a=u?.34:.66,b=1-a,q=b; // initial synthetic alert with accuracy .66 and stationary prior .5
  const fix=choose(A,ij=>score(ij,q)), first=[];
  for(const i of E){
   const outcomes=[],xx=distribution[i];let p=0,ev=0;
   for(let y=0;y<xx.length;y++){
    const x0=(1-q)*xx[xx.length-1-y],x1=q*xx[y],mass=x0+x1,post=x1/mass,j=choose(J(i),j=>score([i,j],post)),[a,b]=gains[[i,j].join(":")];
    ck(ne(score([i,j],post)*mass,a*x0+b*x1),"two-mode replay");
    p+=mass;ev+=a*x0+b*x1;
    outcomes.push({y,p:mass,post,j});
   }
   ck(ne(p,1),"prefix mass");first.push({ev,outcomes});
  }
  const exact=choose(E,i=>first[i].ev),roll=fix[0]; // best ordered fixed pair first, then use all new alerts to choose second
  const exactVal=first[exact].ev,rollVal=first[roll].ev,fixedVal=score(fix,q),oracle=(1-q)*Math.max(...A.map(x=>score(x,0)))+q*Math.max(...A.map(x=>score(x,1)));
  ck(oracle>=exactVal-1e-9&&exactVal>=rollVal-1e-9&&rollVal>=fixedVal-1e-9,"same-budget dominance");
  if(rel===.5)ck(ne(exactVal,fixedVal),"no new info");
  fixes+=A.length;
  res.fixed+=fixedVal/2;res.roll+=rollVal/2;res.dynamic+=exactVal/2;res.oracle+=oracle/2;
  details.push({u,q,fix,exact,roll,first,exactVal,fixedVal,rollVal});
 }
 return {m,rel,bonus,top,window,res,fixes,details,fixGain:res.dynamic-res.fixed,rollGain:res.dynamic-res.roll};
}
function run59(Q,raw){
 const L=raw.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split(","));
 ck(Q.n===192&&L.length===64&&ne(sum(L.map(x=>+x[2])),1)&&L.every(x=>[3,5,7,9].every(i=>x[i]!==x[i+1]))&&ne(Q.maxRoll.ret.dyn-Q.maxRoll.ret.roll,Q.maxRoll.vsRoll),"Q058 recovery witness");
 const out=[];
 for(const m of [0,1])for(const rel of [.5,.60,.75,.9])for(const bonus of [-.35,0,.8,2])for(const top of [0,1])for(const w of [false,true])out.push(fixture(m,rel,bonus,top,w));
 const best=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 const ablation=out.map(x=>fixture(x.m,x.rel,x.bonus,x.top,x.window,true));return {out,ablation,n:out.length,maxRoll:best("rollGain"),maxFixed:best("fixGain"),reach:out.filter(x=>x.rollGain>=1).length,replayed:sum(out.map(x=>sum(x.details.map(d=>sum(d.first.map(z=>z.outcomes.length)))))),config:{N,B,H,d,R,W,P},formal:0,training:0};
}

const get=n=>readFileSync(new URL("../Q058-RESTORATION-COMPLEMENTARITY/"+n,import.meta.url),"utf8");const r=run59(JSON.parse(get("summary.json")),get("max-rollout-gap.csv"));if(!process.argv.includes("--all"))for(const k of ["out","ablation"])r[k]=r[k].map(({details,...x})=>x);console.log(JSON.stringify(r,null,2));
