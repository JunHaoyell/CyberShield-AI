import {readFileSync,writeFileSync} from "node:fs";
const H=8,B=5,E=1e-9,ok=(x,m)=>{if(!x)throw Error(m)};
function solve(K,M,p,rho,gain,eff){
 const A=B-K;
 const next=(y,mode)=>mode?y*rho+(1-rho)*p:p;
 const mem=new Map(), reward=(d,y)=>gain[y]*(d?eff:1);
 function actions(n,k,a,m,d){
  const up=n-k, no=m>=a&&a<=up-Number(!d), yes=m>0&&(d?m-1>=a:a>0&&m>=a);
  const out=[];if(no)out.push(0);if(yes)out.push(1);return out;
 }
 function V(n,k,a,m,y,depth,free){
  if(!n){ok(!a&&!k,"terminal");return 0}
  const key=[n,k,a,m,y,depth,Number(free)].join();if(mem.has(key))return mem.get(key);
  const pd=k/n;let val=0;
  for(const d of [0,1])if(d?pd>0:pd<1)val+=(d?pd:1-pd)*scores(n,k,a,m,y,d,depth,free).value;
  mem.set(key,val);return val;
 }
 function scores(n,k,a,m,y,d,depth,free){
  const py=next(y,depth>0),dd=Math.max(0,depth-1);
  const opts=actions(n,k,a,m,d).filter(q=>free||!d||q===0);ok(opts.length,"empty feasible");
  return opts.map(q=>{
   const a1=a-Number(q&&!d);
   return {q,value:q*reward(d,y)+(1-py)*V(n-1,k-d,a1,m-q,0,dd,free)+py*V(n-1,k-d,a1,m-q,1,dd,free)};
  }).reduce((a,b)=>b.value>a.value+1e-12?b:a);
 }
 function forward(depth,free){
  let v=0,mass=0,count=0,states=new Map([[[K,A,M,0].join(),1-p],[[K,A,M,1].join(),p]]);
  for(let n=H;n>=1;n--){
   const newStates=new Map();
   for(const [key,w] of states){
    if(w===0)continue;
    const [k,a,m,y]=key.split(",").map(Number), l=k/n;
    for(const d of [0,1]){
     const pr=d?l:1-l;if(!pr)continue;
     const {q}=scores(n,k,a,m,y,d,depth,free),a1=a-Number(q&&!d);
     ok(B-(k-d)-a1<=B&&m-q>=0&&a1>=0&&a1<=n-1-(k-d),"availability and crew");v+=w*pr*q*reward(d,y);count++;
     const py=next(y,true);
     if(n===1){ok(a1===0&&k===d,"final budget exhausted");mass+=w*pr;}
     else for(const z of [0,1]){const key=[k-d,a1,m-q,z].join();newStates.set(key,(newStates.get(key)||0)+w*pr*(z?py:1-py))}
    }
   }
   states=newStates;
  }
  ok(Math.abs(mass-1)<E,"path mass");return {v,count};
 }
 const a=forward(H,true),roll=forward(2,true),blind=forward(0,true),solo=forward(H,false);
 ok(Math.abs(a.v-((1-p)*V(H,K,A,M,0,H,true)+p*V(H,K,A,M,1,H,true)))<E&&a.v+E>=Math.max(roll.v,blind.v,solo.v),"comparison");
 if(rho===0)ok(Math.abs(a.v-blind.v)<E,"memoryless");
 return {K,M,p,rho,gain,eff,exact:a.v,roll:roll.v,approx:blind.v,noOverlap:solo.v,rollGap:a.v-roll.v,overlapGap:a.v-solo.v,states:a.count+roll.count+blind.count+solo.count,downtimeTicks:B,clockTicks:100};
}
function run(old){
 ok(old.sideBySideCases===471,"continuity");
 const rows=[];
 for(const K of [2,3,4])for(const M of [3,4])for(const p of [.25,.6])for(const rho of [0,.4,.8])for(const g of [[.5,2],[1,3]])for(const e of [.5,1])rows.push(solve(K,M,p,rho,g,e));
 const stats={};for(const k of ["rollGap","overlapGap"])stats[k]={max:Math.max(...rows.map(x=>x[k])),n1:rows.filter(x=>x[k]>=1).length};
 return {rows,summary:{n:rows.length,states:rows.reduce((s,x)=>s+x.states,0),stats,training:0,formal:0}};
}
const old=JSON.parse(readFileSync(new URL("../Q157-COMPARISON-CEILING-AUDIT/summary.json",import.meta.url),"utf8"));
const a=run(old),b=run(old);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
