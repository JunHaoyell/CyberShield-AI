import {readFileSync,writeFileSync} from "node:fs";
const H=5,F=100n,E=1e-9,must=(x,m)=>{if(!x)throw Error(m)};
function solve(r){
 const {p,f,e,d}=r;
 const pct=x=>{const a=Math.round(x*100);must(Math.abs(a/100-x)<1e-12,"decimal");return BigInt(a)};
 const P=pct(p),S=pct(f),N=pct(e),D=d.map(pct);
 const likelihood=(z,y)=>z===y?1-e:e, pred=b=>f+(1-2*f)*b;
 function norm(b,v){const n=b*v[1],m=(1-b)*v[0]+n;return [n/m,m]}
 function exact(seq){
  let x=F-P,y=P,den=F;
  for(let i=0;i<seq.length;i++){
   if(i){[x,y]=[x*(F-S)+y*S,y*(F-S)+x*S];den*=F}
   const z=seq[i],type=z>=2,v=z%2;
   x*=type?D[0]:F-D[0];y*=type?D[1]:F-D[1];den*=F;
   if(z!==4){x*=v===0?F-N:N;y*=v===1?F-N:N;den*=F}
  }
  return {posterior:Number(y)/Number(x+y),p:Number(x+y)/Number(den),optimal:x<y?1:0,zero:Number(x)/Number(den),one:Number(y)/Number(den)};
 }
 let max=0,probErr=0,risk=0,bad=0,n=0,check=0;
 const totals=Array(H).fill(0);
 function walk(t,h,b,bug,prior,prevPending){
  if(t===H)return;
  // Resolve the previous pending packet by multiplying ONLY its payload likelihood.
  const opts=prevPending?[0,1]:[-1];
  for(const label of opts){
   let x=b,y=bug,m=prior,history=h;
   if(prevPending){
    const v=[likelihood(0,label),likelihood(1,label)], a=norm(b,v);
    x=pred(a[0]);m*=a[1];y=pred(norm(bug,v.map((z,i)=>z*d[i]))[0]);
    history=[...h.slice(0,-1),2+label];
   }
   for(const code of [0,1,4]){
    const pend=code===4,v=d.map((w,z)=>pend?w:(1-w)*likelihood(z,code)), a=norm(x,v), u=norm(y,v);
    const seq=[...history,code], q=exact(seq);n++;
    max=Math.max(max,Math.abs(q.posterior-a[0]));probErr=Math.max(probErr,Math.abs(q.p-m*a[1]));
    const loss=c=>4*(c?q.zero:q.one);
    const A=a[0]>.5+1e-12?1:0,V=u[0]>.5+1e-12?1:0;
    risk+=loss(A);bad+=loss(V);if(loss(V)>loss(q.optimal)+1e-12)check++;
    totals[t]+=q.p;
    walk(t+1,seq,pend?a[0]:pred(a[0]),pend?u[0]:pred(u[0]),m*a[1],pend);
   }
  }
 }
 walk(0,[],p,p,1,false);
 must(max<E&&probErr<E&&Math.abs(risk-r.risk.exact)<E&&totals.every(x=>Math.abs(x-1)<E),"archive or streaming replay");
 if(d[0]===d[1])must(Math.abs(bad-risk)<E,"neutral timing");
 return {p,f,e,d,histories:n,maxPosteriorError:max,maxHistoryMassError:probErr,risk,duplicateTimingRisk:bad,duplicateTimingGap:bad-risk,strictlyWorseDecisions:check};
}
function run(r){
 must(r.length===135,"rows");
 const rows=r.map(solve),p=rows.reduce((a,b)=>b.duplicateTimingGap>a.duplicateTimingGap?b:a);
 return {rows,summary:{n:rows.length,histories:rows.reduce((a,x)=>a+x.histories,0),maxPosteriorError:Math.max(...rows.map(x=>x.maxPosteriorError)),maxMassError:Math.max(...rows.map(x=>x.maxHistoryMassError)),worstDuplicate:p,duplicateAt1:rows.filter(x=>x.duplicateTimingGap>=1).length,training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q152-INFORMATIVE-REPORT-TIMING/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
