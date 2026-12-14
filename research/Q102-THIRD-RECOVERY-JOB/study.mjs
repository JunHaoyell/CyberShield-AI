import {readFileSync,writeFileSync} from "node:fs";
const ok=(x,m)=>{if(!x)throw Error(m)};
const rng=n=>Array.from({length:n},(_,i)=>i), total=a=>a.reduce((x,y)=>x+y,0);
function solve(modes,w,decay,q,p){
 const ix=rng(w.length),done=(s,m,j)=>s[m][j]>=modes[m][j],initial=modes.map(()=>w.map(()=>0));
 const terminal=(s,b)=>total(s.map((sv,m)=>b[m]*total(w.map((v,j)=>done(s,m,j)?v:0))));
 const move=(s,a)=>s.map((v,m)=>v.map((x,j)=>done(s,m,j)?x:j===a?x+1:Math.max(0,x-decay)));
 const probs=(s,a)=>modes.map((_,m)=>done(s,m,a)?q:1-q);
 const split=(s,a,b)=>{const u=probs(s,a);return [u,u.map(x=>1-x)].map(v=>{const z=v.map((x,i)=>x*b[i]),m=total(z);return [m,m?z.map(x=>x/m):b];});};
 let Q=0;
 function scores(s,b,t,k){
  return ix.map(a=>{
   Q++;const ns=move(s,a);
   if(t===1)return terminal(ns,b);
   if(!k)return Math.max(...scores(ns,b,t-1,0));
   return total(split(ns,a,b).map(([m,x])=>m?m*Math.max(...scores(ns,x,t-1,k-1)):0));
  });
 }
 function visit(s,b,t,k){
  if(!t)return terminal(s,b);
  const v=scores(s,b,t,Math.min(k,t-1)),a=v.findIndex(x=>x>=Math.max(...v)-1e-12),ns=move(s,a);
  return total(split(ns,a,b).map(([m,x])=>m?m*visit(ns,x,t-1,k):0));
 }
 const b=[1-p,p],first=ix.map(a=>Math.abs(probs(move(initial,a),a)[0]-probs(move(initial,a),a)[1]));
 const v=[0,1,2,4].map(k=>visit(initial,b,5,k)),full=Math.max(...scores(initial,b,5,4));
 ok(Math.abs(full-v[3])<1e-9&&v.every(x=>x<=full+1e-9),"global maximum verified");
 if(q===.5)ok(v.every(x=>Math.abs(x-full)<1e-9),"no information");
 return {one:full-v[1],two:full-v[2],full,v,firstInfo:Math.max(...first)>1e-12,actionEvaluations:Q};
}
function run(prev){
 for(const x of prev){const s=solve([x.theta.slice(0,2),x.theta.slice(2)],x.w,x.decay,x.q,x.p);ok([x.rolling0,x.rolling1,x.rolling2,x.exact].every((v,i)=>Math.abs(v-s.v[i])<1e-9),"Q101 values");}
 const rows=[];
 const pairs=[[[2,3,2],[3,2,3]],[[2,4,2],[4,2,3]],[[2,3,3],[4,2,2]],[[1,3,3],[3,1,2]],[[1,3,2],[2,1,3]],[[1,4,3],[3,1,2]]];
 for(const modes of pairs)for(const w of [[5,5,5],[5,9,5],[9,5,5]])for(const d of [0,1])for(const q of [.5,.7,.9,1])for(const p of [.25,.5,.75]){
  const x=solve(modes,w,d,q,p);rows.push({modes,w,d,q,p,downtime:5,...x});
 }
 const f=rows.filter(x=>x.firstInfo),r=rows.filter(x=>!x.firstInfo);
 const stats=a=>({n:a.length,at1:a.filter(x=>x.two>=1).length,nonzero:a.filter(x=>x.two>1e-9).length,max:a.reduce((v,x)=>x.two>v.two?x:v)});
 return {rows,summary:{n:rows.length,old:prev.length,early:stats(f),noEarly:stats(r),all:stats(rows),training:0,formal:0}};
}

const out=run(JSON.parse(readFileSync(new URL("../Q101-ACTION-DEPENDENT-PROGRESS/results.json",import.meta.url),"utf8")));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out.rows,null,2)+"\n");process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
