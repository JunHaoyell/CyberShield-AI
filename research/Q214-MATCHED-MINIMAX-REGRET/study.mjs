import {readFileSync} from 'node:fs';
function study(input){
const rows=[];let checks=0;
const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error([a,b]);checks++;};
for(const row of input){
 const {phase,peak,decay,d,mode,L,H}=row,n=100,w=20,b=5;
 const r=Array.from({length:n},(_,i)=>{const y=(i+phase)%w;return (i*13+phase*11+17*(Math.floor(i/w)%2))%11+Math.max(0,peak-decay*Math.min(y,w-y));});
 const masks=mode.split("/").map(name=>r.map((_,i)=>i<d?(i*17+phase)%19<10:
    name==="all"||name==="sparse"&&(i*17+phase)%19<6||name==="edge"&&(Math.floor(i/w)%2===0?i%w>=17:i%w<=2)));
 const tail=masks.map(mask=>{const v=Array.from({length:n+w+1},()=>[0,...Array(b).fill(-Infinity)]);
   for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)v[i][k]=Math.max(v[i+1][k],mask[i]?r[i]+v[i+w][k-1]:-Infinity);return v;});
 const pre=[{last:-w,count:0,reward:0,path:[]}];
 for(let i=0;i<d;i++)if(masks[0][i])for(let k=1;k<=b;k++){
   let best=null;for(const q of pre)if(q.count===k-1&&q.last+w<=i&&(!best||q.reward>best.reward))best=q;
   if(best)pre.push({last:i,count:k,reward:best.reward+r[i],path:[...best.path,i]});
 }
 const target=row.det.paths.map(x=>x.length);
 const seen=[];
 for(let c0=0;c0<=b;c0++)for(let c1=0;c1<=b;c1++){
  const C=[c0,c1],all=pre.filter(q=>q.count<=Math.min(...C)).map(q=>({...q,v:tail.map((V,j)=>q.reward+V[Math.max(d,q.last+w)][C[j]-q.count])})).filter(q=>q.v.every(Number.isFinite));
  if(!all.length)continue;
  const frontier=[];
  for(const q of [...all].sort((a,b)=>b.v[0]-a.v[0]||b.v[1]-a.v[1]))if(!frontier.length||q.v[1]>frontier.at(-1).v[1])frontier.push(q);
  const ex=(q,p)=>p*q.v[0]+(1-p)*q.v[1],best=p=>Math.max(...frontier.map(q=>ex(q,p)));
  const best0=best(L),best1=best(H);
  const P=frontier.map(q=>({...q,g:[best0-ex(q,L),best1-ex(q,H)]}));
  let det=P.reduce((a,b)=>Math.max(...a.g)<=Math.max(...b.g)?a:b);
  let opt=Math.max(...det.g),coef=1,support=[det],dual=0;
  const D=x=>Math.min(...P.map(q=>x*q.g[0]+(1-x)*q.g[1]));
  dual=Math.max(D(0),D(1));
  for(const a of P)for(const b of P){
   const A=a.g[0]-a.g[1],B=b.g[0]-b.g[1];
   if(Math.abs(A-B)<1e-12)continue;
   const x=(b.g[1]-a.g[1])/(A-B);
   if(x>=0&&x<=1)dual=Math.max(dual,D(x));
   const t=-B/(A-B);
   if(t<0||t>1)continue;
   const o=Math.max(...a.g.map((x,i)=>t*x+(1-t)*b.g[i]));
   if(o<opt-1e-12){opt=o;coef=t;support=[a,b];}
  }
  eq(dual,opt);
  function trace(q,j){
   const V=tail[j],ans=[...q.path];
   for(let i=Math.max(d,q.last+w),k=C[j]-q.count;i<n&&k;){
    if(masks[j][i]&&r[i]+V[i+w][k-1]===V[i][k]){ans.push(i);i+=w;k--;}else i++;
   }
   eq(ans.length,C[j]);eq(ans.reduce((s,i)=>s+r[i],0),q.v[j]);
   eq(ans.every((i,l)=>masks[j][i]&&(!l||i-ans[l-1]>=w))?1:0,1);return ans;
  }
  const compact=q=>({v:q.v,g:q.g,path:[trace(q,0),trace(q,1)]});
  const hit=C.every((x,i)=>x===target[i]);
  const gain=Math.max(...det.g)-opt;
  seen.push({C,frontier:frontier.length,ref:[best0,best1],det:compact(det),support:support.map(compact),randWorst:opt,dual,gain,coef,hit});
  if(hit){
   const q=all.find(x=>JSON.stringify(x.path)===JSON.stringify(row.det.path));
   if(!q)throw Error("archived control absent");
   eq(q.v[0],row.det.v[0]);eq(q.v[1],row.det.v[1]);
  }
 }
 const same=seen.find(x=>x.hit);if(!same)throw Error("archived count pair infeasible");
 rows.push({phase,peak,decay,d,mode,L,H,priorGain:row.improve,target,seen});
}
const flat=rows.flatMap(x=>x.seen.map(y=>({...y,phase:x.phase,peak:x.peak,decay:x.decay,d:x.d,mode:x.mode,L:x.L,H:x.H,priorGain:x.priorGain})));
const max=list=>list.reduce((a,b)=>a.gain>=b.gain?a:b),hits=flat.filter(x=>x.hit);
return {rows,summary:{n:rows.length,feasible:flat.length,checks,targetPairs:hits.length,maxTarget:max(hits),maxAll:max(flat),
 countTarget:hits.filter(x=>x.gain>=1-1e-9).length,countAll:flat.filter(x=>x.gain>=1-1e-9).length}};
}
const rows=Array.from({length:8},(_,i)=>JSON.parse(readFileSync(new URL('../Q213-PRIOR-ROBUST-CALENDAR/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();console.log(JSON.stringify(study(rows)));
