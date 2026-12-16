import {readFileSync,writeFileSync} from 'node:fs';
function study(input){
 const out=[]; let checks=0;const eq=(x,y)=>{if(Math.abs(x-y)>1e-9)throw Error(`${x} != ${y}`);checks++;};
 const pri=["abd","adb","bad","bda","dab","dba"];
 for(const row of input.filter(x=>x.delay===1)) {
  const {n,bc,dc,g,w,p,q}=row;
  const L=(j,b,d)=>w*(j<n)+g*(n-j)+bc*(1-b)+dc*(1-d);
  // Encode observable progress: completed certified stages, completed independent tasks, pending report.
  const id=(j,b,d,h)=>(((j*2+b)*2+d)*2+h);
  const init=id(0,0,0,0), kernels=new Map();
  const alphabet=["a","b","d","x"];
  for(let j=0;j<=n;j++)for(let b=0;b<2;b++)for(let d=0;d<2;d++)for(let h=0;h<(j<n?2:1);h++){
   const moves={};
   for(const a of alphabet){
    if(a==="a"&&(h||j===n)||a==="b"&&b||a==="d"&&d)continue;
    const independent=a==="b"?[[b,d,1-q],[1,d,q]]:a==="d"?[[b,d,1-q],[b,1,q]]:[[b,d,1]];
    moves[a]=independent.flatMap(([B,D,m])=>h?
      [[id(j,B,D,0),L(j,B,D),m*(1-p)],[id(j+1,B,D,0),L(j+1,B,D),m*p]]:
      a==="a"?[[id(j,B,D,1),(1-p)*L(j,B,D)+p*L(j+1,B,D),m]]:
      [[id(j,B,D,0),L(j,B,D),m]]);
   } kernels.set(id(j,b,d,h),moves);
  }
  let ops=0;
  function forward(policy){
   let mass=new Map([[init,1]]),score=0,terms=0;
   for(let t=5;t>0;t--){
    const newM=new Map();
    for(const [s,m] of mass){
     const moves=kernels.get(s),a=policy(s,t);
     for(const [z,ell,pr] of moves[a]){
      if(!pr)continue;terms++;const v=m*pr;score+=v*ell;newM.set(z,(newM.get(z)??0)+v);
     }
    }
    eq([...newM.values()].reduce((a,b)=>a+b,0),1);mass=newM;
   }return [score,terms];
  }
  function best(s,t){
   if(!t)return [0,"x"];
   const key=s*6+t;
   if(!memo.has(key)){
    let res=[Infinity,"x"];
    for(const [a,k] of Object.entries(kernels.get(s))){
     let v=0;for(const [z,ell,pr] of k){if(!pr)continue;ops++;v+=pr*(ell+best(z,t-1)[0]);}
     if(v<res[0]-1e-12)res=[v,a];
    }memo.set(key,res);
   }return memo.get(key);
  }
  const memo=new Map(),E=best(init,5)[0],exactOps=ops;eq(E,row.E);eq(forward((s,t)=>best(s,t)[1])[0],E);
  ops=0;memo.clear();
  const [roll,rollEval]=forward((s,t)=>best(s,Math.min(t,4))[1]);const rollOps=ops+rollEval;eq(roll,row.R[3]);
  const scores=pri.map(p=>forward(s=>[...p,"x"].find(a=>a in kernels.get(s))));
  scores.forEach(([x],i)=>eq(row.P[i],x));
  const first=[bc>=dc?0:1,bc>=dc?2:4,bc>=dc?3:5];
  const v=score=>Math.max(0,score-E);
  const p3=Math.min(...first.map(i=>scores[i][0])), k3=first.reduce((sum,i)=>sum+scores[i][1],0);
  const p6=Math.min(...scores.map(x=>x[0])),k6=scores.reduce((sum,x)=>sum+x[1],0);
  out.push({n,bc,dc,g,w,p,q,exact:E,exactOps,rollOps,p3ops:k3,p6ops:k6,planWithRoll4Ops:k6+rollOps,
     three:v(p3),six:v(p6),sixPlusRoll:v(Math.min(p6,roll)),roll:v(roll),downtime:.05,scores});
 }
 const metrics={};
 for(const k of ["three","six","sixPlusRoll","roll"]){const a=out.map(x=>x[k]);metrics[k]={max:Math.max(...a),mean:a.reduce((z,x)=>z+x,0)/a.length,above:a.filter(x=>x>=1-1e-9).length};}
 const work={};for(const k of ["exactOps","rollOps","p3ops","p6ops","planWithRoll4Ops"])work[k]=out.reduce((a,x)=>a+x[k],0);
 return {summary:{n:out.length,metrics,work,checks},out};
}
const rows=Array.from({length:18},(_,i)=>JSON.parse(readFileSync(new URL('../Q185-DELAYED-RESTORATION-CERTIFICATE/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();
const out=JSON.stringify(study(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
