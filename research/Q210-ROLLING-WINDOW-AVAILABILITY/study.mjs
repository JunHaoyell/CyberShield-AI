function study(){
 const N=100,W=20,B=5,rows=[];let checks=0;
 function eq(a,b){if(a!==b)throw Error([a,b]);checks++;}
 function solve(r,ok,n,w,b,mode){
  const V=Array.from({length:n+w+1},()=>Array(b+1).fill(-Infinity));
  for(let i=0;i<V.length;i++)V[i][0]=0;
  const next=i=>mode==="sliding"?i+w:mode==="anchored"?(Math.floor(i/w)+1)*w:i+1;
  for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)V[i][k]=Math.max(V[i+1][k],ok[i]?r[i]+V[next(i)][k-1]:-Infinity);
  let out=[];if(Number.isFinite(V[0][b])){
   for(let i=0,k=b;k&&i<n;){if(ok[i]&&r[i]+V[next(i)][k-1]===V[i][k]){out.push(i);i=next(i);k--;}else i++;}
   eq(out.length,b);eq(out.reduce((s,i)=>s+r[i],0),V[0][b]);
   eq(out.every(i=>ok[i]),true);
   if(mode==="sliding")eq(Array.from({length:n},(_,i)=>out.filter(t=>t>=i&&t<i+w).length).every(x=>x<=1),true);
   if(mode==="anchored")eq(out.every((i,j)=>!j||Math.floor((i)/w)>Math.floor(out[j-1]/w)),true);
  }
  return {value:Number.isFinite(V[0][b])?V[0][b]:null,out};
 }
 let small=0;
 for(let g=0;g<32;g++){
  const n=12,w=4,b=3,ok=Array.from({length:n},(_,i)=>(7*i+5*g)%11>=2), r=ok.map((_,i)=>(g*17+i*13+i*i)%37);
  for(const mode of ["total","anchored","sliding"]){
   let v=null;
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){
    if(!ok[i]||!ok[j]||!ok[k])continue;
    if(mode==="sliding"&&(j-i<w||k-j<w))continue;
    if(mode==="anchored"&&(Math.floor(i/w)===Math.floor(j/w)||Math.floor(j/w)===Math.floor(k/w)))continue;
    const x=r[i]+r[j]+r[k];v=v===null?x:Math.max(v,x);
   }eq(solve(r,ok,n,w,b,mode).value,v);small++;
  }
 }
 for(const phase of [0,1,3,7])for(const peak of [0,4,10,20])for(const decay of [1,3,6])for(const calendar of ["all","sparse","alternating-edge"]){
  const r=Array.from({length:N},(_,i)=>{
   const d=((i+phase)%W),cross=Math.min(d,W-d);
   return (i*13+phase*11+17*(Math.floor(i/W)%2))%11+Math.max(0,peak-decay*cross);
  });
  const ok=r.map((_,i)=>calendar==="all"||calendar==="sparse"&&((i*17+phase)%19)<6||
    calendar==="alternating-edge"&&(Math.floor(i/W)%2===0?(i%W)>=17:(i%W)<=2));
  const total=solve(r,ok,N,W,B,"total"), anchored=solve(r,ok,N,W,B,"anchored"), rolling=solve(r,ok,N,W,B,"sliding");
  if(rolling.value!==null&&rolling.value>total.value)throw Error("total inclusion");
  if(rolling.value!==null&&(anchored.value===null||rolling.value>anchored.value))throw Error("aligned inclusion");
  const maxWindow=anchored.value===null?null:Math.max(...Array.from({length:N-W+1},(_,i)=>anchored.out.filter(t=>t>=i&&t<i+W).length));
  const caps=Array.from({length:B},(_,j)=>solve(r,ok,N,W,j,"sliding")).concat(rolling);
  const atMost=caps.reduce((a,b)=>b.value!==null&&b.value>a.value?b:a);
  const capacity=caps.filter(x=>x.value!==null).length-1;
  let greedy=[];for(let i=0;i<N;i++)if(ok[i]&&(!greedy.length||i-greedy.at(-1)>=W))greedy.push(i);
  eq(Math.min(B,greedy.length),capacity);
  rows.push({atMost,capacity,phase,peak,decay,calendar,total,anchored,rolling,maxWindow,
     riskPenalty:rolling.value===null||anchored.value===null?null:anchored.value-rolling.value});
 }
 const feasible=rows.filter(x=>x.riskPenalty!==null);
 return {rows,summary:{n:rows.length,small,checks,
    anchoredFeasible:rows.filter(x=>x.anchored.value!==null).length,rollingFeasible:feasible.length,capacityHistogram:Array.from({length:B+1},(_,i)=>rows.filter(x=>x.capacity===i).length),
    anchoredViolations:rows.filter(x=>x.maxWindow>1).length,
    maxPenalty:feasible.reduce((a,b)=>a.riskPenalty>=b.riskPenalty?a:b),
    byCalendar:["all","sparse","alternating-edge"].map(calendar=>{const q=rows.filter(x=>x.calendar===calendar);return {calendar,rolling:q.filter(x=>x.rolling.value!==null).length,anchored:q.filter(x=>x.anchored.value!==null).length,violating:q.filter(x=>x.maxWindow>1).length};})}};
}
console.log(JSON.stringify(study()));
