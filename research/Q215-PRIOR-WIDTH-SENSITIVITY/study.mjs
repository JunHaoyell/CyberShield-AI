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
 const [c0,c1]=row.target,C=[c0,c1];
 const all=pre.filter(q=>q.count<=Math.min(...C)).map(q=>tail.map((V,j)=>q.reward+V[Math.max(d,q.last+w)][C[j]-q.count])).filter(q=>q.every(Number.isFinite));
 const front=[];
 for(const q of all.sort((a,b)=>b[0]-a[0]||b[1]-a[1]))if(!front.length||q[1]>front.at(-1)[1])front.push(q);
 if(front.length!==2)throw Error("two-point certificate unavailable");
 const [a,bv]=front,ex=(q,p)=>p*q[0]+(1-p)*q[1], delta=p=>ex(a,p)-ex(bv,p);
 const slope=delta(1)-delta(0),cross=-delta(0)/slope, offset=Math.abs(delta(.5));
 if(slope<=0||!(cross>0&&cross<1))throw Error("crossover");
 function compare(L,H){
  const A=Math.max(0,-delta(L)), B=Math.max(0,delta(H));
  const w=A+B?B/(A+B):1;
  const rand=Math.max(w*A,(1-w)*B),det=Math.min(A,B),gain=det-rand;
  eq(rand,A+B?A*B/(A+B):0);
  let grid=Infinity;
  for(let j=0;j<=10000;j++){const t=j/10000;grid=Math.min(grid,Math.max(t*A,(1-t)*B));}
  if(rand>grid+1e-9||grid-rand>Math.max(A,B)/10000+1e-9)throw Error("alpha lattice bound");
  const detPlan=A<=B?a:bv;
  const benefit=p=>w*ex(a,p)+(1-w)*ex(bv,p)-ex(detPlan,p);
  if(Math.min(benefit(L),benefit(H))>1e-8)throw Error("impossible pointwise dominance");
  for(let j=0;j<=20;j++){
   const t=L+(H-L)*j/20, e=Math.max(ex(a,t),ex(bv,t))-(w*ex(a,t)+(1-w)*ex(bv,t));
   if(e>rand+1e-8)throw Error("regret interior");
   checks++;
  }
  return {L,H,A,B,w,det,rand,gain,benefit:[benefit(L),benefit((L+H)/2),benefit(H)]};
 }
 const original=compare(row.L,row.H);eq(original.gain,row.seen[0].gain);
 const width=(offset+1+Math.sqrt(2*offset+1))/slope;
 eq(compare(.5-width,.5+width).gain,1);
 if(compare(.5-width+1e-6,.5+width-1e-6).gain>=1)throw Error("threshold check");
 const grid=[];
 for(const center of [.35,.5,.65])for(const radius of [.025,.05,.1,.15,.2,.25,.275,.3,.325,.35,.375,.4,.45,.5]){
   const L=Math.max(0,center-radius),H=Math.min(1,center+radius);
   grid.push({center,radius,...compare(L,H)});
 }
 rows.push({phase,peak,decay,d,mode,C,front,cross,width,minSymmetric:[.5-width,.5+width],original,grid});
}
return {rows,summary:{n:rows.length,checks,gridN:rows.reduce((s,x)=>s+x.grid.length,0),
 narrowHits:rows.flatMap(x=>x.grid).filter(y=>y.H-y.L<=.5+1e-9&&y.gain>=1-1e-9).length,
 narrowMax:Math.max(...rows.flatMap(x=>x.grid).filter(y=>y.H-y.L<=.5+1e-9).map(y=>y.gain)),
 symmetricThresholds:rows.map(x=>x.minSymmetric),midpointEffects:rows.map(x=>x.original.benefit)}};
}
const rows=JSON.parse(readFileSync(new URL('../Q214-MATCHED-MINIMAX-REGRET/matched-witnesses.json',import.meta.url),'utf8'));console.log(JSON.stringify(study(rows)));
