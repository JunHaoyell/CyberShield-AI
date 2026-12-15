import {writeFileSync} from "node:fs";
function run(table,pairs){
 const rows=[];let nodes=0, fullReach=0, countReach=0, terminalPaths=0;
 const eq=(a,b,l)=>{if(a!==b)throw Error(`${l}: ${a} vs ${b}`)};
 for(const [profile,A] of table.entries())for(const p of [2,5,8])for(const [family,Q] of pairs.entries())for(const c of [[0,0],[2,2],[5,5],[8,8],[2,8],[8,2],[0,10],[10,0]]){
  const T=A.length, W=[10-p,p], original=[W[0]*(10-c[0]),W[0]*c[0],W[1]*(10-c[1]),W[1]*c[1]];
  const modes=[0,0,1,1];
  const q=(a,k,m,y)=>m===y?Q[k][a]:10-Q[k][a];
  const lik=(i,z,kind)=>{
    const a=z>>1,y=z&1,m=modes[i];
    if(kind==='fresh')return (10-c[m])*q(a,0,m,y)+c[m]*q(a,1,m,y);
    return 10*q(a,i%2,m,y);
  };
  const benefit=(t,a,m)=>a===m?A[t][m]:Math.floor(A[t][m]/3);
  function solve(kind,compress){
   const cache=new Map(), ret=(t,a,w)=>w.reduce((s,x,i)=>s+x*benefit(t,a,modes[i]),0);
   function walk(t,b,H){
    if(b===0)return [0,-1];
    if(T-t<b)return [-Infinity,-1];
    const history=compress?[...H].sort((a,b)=>a-b):H, key=[t,b,...history].join();
    if(cache.has(key))return cache.get(key);
    const w=original.map((x,i)=>history.reduce((u,z)=>u*lik(i,z,kind),x));
    let best=[walk(t+1,b,H)[0],-1];
    for(const a of [0,1]){
     const val=ret(t,a,w)*100**(b-1)+(b===1?0:walk(t+1,b-1,[...H,a*2])[0]+walk(t+1,b-1,[...H,a*2+1])[0]);
     if(val>best[0])best=[val,a];
    }
    cache.set(key,best);return best;
   }return {walk,cache};
  }
  const full=solve('true',false), count=solve('true',true), fresh=solve('fresh',false);
  const exact=full.walk(0,3,[])[0]; eq(count.walk(0,3,[])[0],exact,'count objective');fresh.walk(0,3,[]);
  for(const [key,v] of full.cache){
   const [t,b,...H]=key.split(',').map(Number);
   const z=count.walk(t,b,H);eq(z[0],v[0],'count value');eq(z[1],v[1],'count action');nodes++;
  }
  // Evaluate all four feedback branches and four initial latents in the true environment.
  function evaluate(policy){
   let val=0, weights=0;
   for(let i=0;i<4;i++)for(let path=0;path<4;path++){
    let t=0,b=3,H=[],weight=original[i],returnSum=0;
    while(b){
     const a=policy.walk(t,b,H)[1];
     if(t>=T)throw Error('invalid terminal timing');
     if(a!==-1){
      returnSum+=benefit(t,a,modes[i]);
      if(b>1){const y=(path>>(3-b))&1;const z=a*2+y;weight*=lik(i,z,'true');H.push(z);}
      --b;
     }++t;
    }
    eq(2+3,5,'path cap'); terminalPaths++;weights+=weight;val+=weight*returnSum;
   }
   eq(weights,1000000,'path probability');return val;
  }
  eq(evaluate(full),exact,'independent full policy evaluation');eq(evaluate(count),exact,'count policy evaluation');
  const v=evaluate(fresh),delta=(exact-v)/1000000;
  if(delta<0)throw Error('fresh beats true');
  if(family===3||c.every(x=>x===0||x===10))eq(delta,0,'channel fixed given m');
  fullReach+=full.cache.size;countReach+=count.cache.size;
  rows.push({profile,p,family,c,full:exact/1000000,freshReevaluated:v/1000000,gap:delta,exactFirst:full.walk(0,3,[])[1],freshFirst:fresh.walk(0,3,[])[1]});
 }
 return {table,pairs,summary:{fixtures:rows.length,nodes,fullReach,countReach,terminalPaths,damaged:rows.filter(x=>x.gap>0).length,ge1:rows.filter(x=>x.gap>=1).length,firstActionDiff:rows.filter(x=>x.exactFirst!==x.freshFirst).length,worst:rows.reduce((a,b)=>a.gap>=b.gap?a:b)},rows};
}
const data=run([[[2,1],[2,2],[9,2],[2,4],[1,9],[5,5]],[[2,2],[3,3],[10,1],[1,10],[1,2],[2,1]],[[1,3],[4,1],[2,8],[6,2],[2,6],[5,5]],[[1,1],[3,3],[4,4],[5,5],[6,6],[7,7]],[[2,2],[4,4],[3,6],[6,3],[4,4],[2,2]],[[2,4],[6,1],[5,2],[3,5],[1,8],[6,2]]],[[[5,5],[10,10]],[[5,9],[9,5]],[[6,5],[8,10]],[[9,8],[9,8]]]);
const out=JSON.stringify(data)+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
