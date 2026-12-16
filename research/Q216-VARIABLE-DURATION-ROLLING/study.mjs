function study(){
let checks=0;const rows=[];
function eq(a,b){if(a!==b)throw Error(JSON.stringify([a,b]));checks++;}
function solve(J,T,W,K,cooldown){
 const cells=new Map();
 function step(i,k,u,v){
   if(k===0)return 0;
   if(i===J.length)return -Infinity;
   const {t,d,g}=J[i];if(u<t-W+1)u=-1000;if(v<t-W+1)v=-1000;
   const key=[i,k,u,v].join(':');if(cells.has(key))return cells.get(key);
   // Nonoverlap and conservative start-spacing are enforced during the jump.
   let best=step(i+1,k,u,v),go;
   let z=[u,v].filter(x=>x>=0);
   for(let j=0;j<d;j++)z.push(t+j);
   if(k>=d&&!z.some((x,j)=>j>=2&&x-z[j-2]<W)){
    let s=i+1;const after=t+Math.max(d,cooldown?W:0);
    while(s<J.length&&J[s].t<after)s++;
    const x=step(s,k-d,z.at(-2)??-1000,z.at(-1)??-1000);
    go={s,z,x:g+x};
    if(go.x>best)best=go.x;
   }
   cells.set(key,best);return best;
 }
 const val=step(0,K,-1000,-1000);
 if(!Number.isFinite(val))return {v:null,path:[],states:cells.size};
 const path=[];let i=0,k=K,u=-1000,v=-1000;
 while(i<J.length&&k){
   const {t,d,g}=J[i];if(u<t-W+1)u=-1000;if(v<t-W+1)v=-1000;
   let z=[u,v].filter(x=>x>=0);for(let j=0;j<d;j++)z.push(t+j);
   let s=i+1;const after=t+Math.max(d,cooldown?W:0);
   while(s<J.length&&J[s].t<after)s++;
   if(k>=d&&!z.some((x,j)=>j>=2&&x-z[j-2]<W)&&g+step(s,k-d,z.at(-2)??-1000,z.at(-1)??-1000)===step(i,k,u,v)){
     path.push(J[i]);i=s;k-=d;u=z.at(-2)??-1000;v=z.at(-1)??-1000;
   } else i++;
 }
 const ticks=path.flatMap(x=>Array.from({length:x.d},(_,j)=>x.t+j));
 eq(ticks.length,K);eq(new Set(ticks).size,K);
 eq(ticks.every(x=>x>=0&&x<T),true);
 eq(ticks.every((x,i)=>i<2||x-ticks[i-2]>=W),true);
 for(let t=0;t+W<=T;t++)eq(ticks.filter(x=>x>=t&&x<t+W).length<=2,true);
 eq(path.reduce((s,x)=>s+x.g,0),val);
 if(cooldown)eq(path.every((x,i)=>!i||x.t-path[i-1].t>=W),true);
 return {v:val,path,states:cells.size};
}
function brute(J,T,W,K,cooldown){
 let best=null;for(let m=0;m<1<<J.length;m++){
  const j=J.filter((_,i)=>m&(1<<i)),x=j.flatMap(y=>Array.from({length:y.d},(_,i)=>y.t+i));
  if(x.length!==K||new Set(x).size!==K||cooldown&&j.some((y,i)=>i&&y.t-j[i-1].t<W))continue;
  if(Array.from({length:T-W+1},(_,i)=>x.filter(y=>y>=i&&y<i+W).length).some(k=>k>2))continue;
  const v=j.reduce((s,x)=>s+x.g,0);best=best===null?v:Math.max(best,v);
 }return best;
}
for(let s=0;s<36;s++){
 const T=13,W=5,J=Array.from({length:T-1},(_,t)=>({t,d:1+(t+s)%2,g:(t*t+s*7+t*s)%19})).filter(x=>(x.t*7+s)%9<6);
 for(let k=0;k<=5;k++)for(const c of [false,true])eq(solve(J,T,W,k,c).v,brute(J,T,W,k,c));
}
for(const phase of [0,1,4])for(const period of [3,5,7])for(const peak of [0,8,18])for(const mix of ["short","mixed","long"]){
 const T=100,W=20,J=Array.from({length:T-1},(_,t)=>({t,d:mix==="short"?1:mix==="long"?2:1+((t+phase)%4<2?1:0),
  g:(13*t+3*phase)%17+Math.max(0,peak-2*Math.min((t+phase)%20,20-(t+phase)%20))})).filter(x=>(x.t+phase)%period<2);
 const full=[],gate=[];
 for(let k=0;k<=5;k++){full.push(solve(J,T,W,k,false));gate.push(solve(J,T,W,k,true));
  if(gate[k].v!==null&&(full[k].v===null||gate[k].v>full[k].v))throw Error("subset");}
 const max=full.reduce((a,x,i)=>x.v!==null&&x.v>full[a].v?i:a,0);
 const gap=gate[max].v===null?null:full[max].v-gate[max].v;
 const pairs=full.map((x,i)=>x.v===null||gate[i].v===null?null:x.v-gate[i].v);
 rows.push({phase,period,peak,mix,J,full,gate,max,gap,pairs});
}
const best=rows.filter(x=>x.gap!==null).reduce((a,b)=>a.gap>=b.gap?a:b);
return {rows,summary:{n:rows.length,checks,bruteCases:360,unmatched:rows.filter(x=>x.gap===null).length,
 over:rows.filter(x=>x.gap!==null&&x.gap>=1).length,best:{phase:best.phase,period:best.period,peak:best.peak,mix:best.mix,k:best.max,gap:best.gap,exact:best.full[best.max],conservative:best.gate[best.max]},
 twoJobCompatibilityCounterexample:{ticks:[0,1,2],W:5,eachPairValid:true,jointValid:false}}};
}
console.log(JSON.stringify(study()));
