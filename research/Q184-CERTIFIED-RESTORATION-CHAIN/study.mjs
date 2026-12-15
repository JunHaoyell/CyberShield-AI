import {writeFileSync} from 'node:fs';
function study(){
 const out=[];let checks=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);};
 for(const n of [2,3])for(const bc of [0.2,0.6,1.0])for(const dc of [0.2,0.5,0.8])for(const g of [0,0.2,0.4])for(const w of [1.2,2.4,3.6])for(const p of [0.55,0.8,1])for(const q of [0.6,0.9]){
  // a=advance shared restoration chain, b/d=restore independent services, x=scheduled diagnostics
  const actions=["a","b","d","x"], loss=(s)=>w*(s.j<n)+g*(n-s.j)+(s.b?0:bc)+(s.d?0:dc);
  const allowed=s=>actions.filter(a=>a==="x"||a==="a"&&s.j<n||a==="b"&&!s.b||a==="d"&&!s.d);
  const next=(s,a)=> a==="a"?{...s,j:s.j+1}:a==="b"?{...s,b:1}:a==="d"?{...s,d:1}:s;
  const prob=a=>a==="a"?p:a==="x"?1:q;
  const memo=new Map();
  function plan(s,h){
   if(!h)return [0,"x"];
   const key=`${s.j},${s.b},${s.d},${h}`;
   if(!memo.has(key)){
    let best=[Infinity,"x"];
    for(const a of allowed(s)){const u=next(s,a),r=prob(a),v=r*(loss(u)+plan(u,h-1)[0])+(1-r)*(loss(s)+plan(s,h-1)[0]);if(v<best[0]-1e-12)best=[v,a];}
    memo.set(key,best);
   }return memo.get(key);
  }
  const s0={j:0,b:0,d:0};
  function score(policy){
   // Forward propagation of probability mass, independently of Bellman evaluation.
   let mass=[{s:s0,m:1,c:0}];
   for(let t=5;t>0;t--){
    const newMass=[];
    for(const {s,m,c} of mass){const a=policy(s,t);if(!allowed(s).includes(a))throw Error("ineligible");const r=prob(a);for(const [u,v] of [[next(s,a),r],[s,1-r]])if(v>0)newMass.push({s:u,m:m*v,c:c+loss(u)});}
    eq(newMass.reduce((sum,z)=>sum+z.m,0),1);checks++;mass=newMass;
   }return mass.reduce((sum,z)=>sum+z.m*z.c,0);
  }
  const exact=score((s,t)=>plan(s,t)[1]);eq(exact,plan(s0,5)[0]);checks++;
  const rolls=[1,2,3,4].map(h=>score((s,t)=>plan(s,Math.min(h,t))[1]));
  const priorities=["abd","adb","bad","bda","dab","dba"].map(order=>[order,score(s=>[...order,"x"].find(a=>allowed(s).includes(a)))]);
  const pri=Math.min(...priorities.map(x=>x[1])), strongest=Math.min(pri,...rolls.slice(0,3));
  if(strongest<exact-1e-9||rolls[3]<exact-1e-9)throw Error("exact bound");
  out.push({n,bc,dc,g,w,p,q,exact,rolls,priorities,greedyGap:rolls[0]-exact,strongGap:strongest-exact,rolling4Gap:rolls[3]-exact,downtime:0.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {summary:{n:out.length,checks,maxGreedy:max("greedyGap"),maxStrong:max("strongGap"),maxRolling4:max("rolling4Gap"),above1Strong:out.filter(r=>r.strongGap>=1-1e-9).length,above1Greedy:out.filter(r=>r.greedyGap>=1-1e-9).length},out};
}
const result=JSON.stringify(study(),null,2)+'\n'; if(process.argv[2])writeFileSync(process.argv[2],result); else console.log(result);
