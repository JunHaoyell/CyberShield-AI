import {readFileSync} from 'node:fs';
function study(input){
 let checks=0;const rows=[];
 function eq(a,b){if(Math.abs(a-b)>1e-8)throw Error(JSON.stringify([a,b]));checks++;}
 function trial(r, masks, d,w,b,pr,verify=false){
  const n=r.length,tab=()=>Array.from({length:n+w+1},()=>Array(b+1).fill(0));
  const tail=masks.map(mask=>{const v=tab();for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)
   v[i][k]=Math.max(v[i+1][k],mask[i]?r[i]+v[i+w][k-1]:-Infinity);return v;});
  const mix=(i,k)=>pr*tail[0][i][k]+(1-pr)*tail[1][i][k],p=tab();
  const get=(i,k)=>i>=d?mix(i,k):p[i][k];
  for(let i=d-1;i>=0;i--)for(let k=1;k<=b;k++)p[i][k]=Math.max(get(i+1,k),masks[0][i]?r[i]+get(i+w,k-1):-Infinity);
  const traced=(j,t)=>{
   const out=[];for(let i=0,k=b;i<n&&k;){
    const take=i>=d?(r[i]+tail[j][i+w][k-1]>tail[j][i+1][k]+1e-10):
       t===null?r[i]+get(i+w,k-1)>get(i+1,k)+1e-10:typeof t==='function'?t(i,k):r[i]>=t;
    if(masks[j][i]&&take){out.push(i);i+=w;k--;}else i++;
   }
   eq(out.every((x,i)=>masks[j][x]&&(!i||x-out[i-1]>=w))&&out.length<=b?1:0,1);
   return {out,gain:out.reduce((s,i)=>s+r[i],0)};
  };
  const trace=[traced(0,null),traced(1,null)],weighted=x=>pr*x[0].gain+(1-pr)*x[1].gain;
  eq(weighted(trace),get(0,b));
  eq(JSON.stringify(trace[0].out.filter(i=>i<d))===JSON.stringify(trace[1].out.filter(i=>i<d))?1:0,1);
  const alternatives=[];
  const audit=(a,b)=>{const traces=[a,b];alternatives.push({traces,counts:traces.map(v=>v.out.length),value:weighted(traces)});return weighted(traces);};
  const rules=[0,4,8,12,16,100].map(t=>audit(traced(0,t),traced(1,t)));
  const proxyRules=["mean","intersection","union","branch0","branch1"].map(kind=>{
   const q=tab(),weights=r.map((x,i)=>{
    if(i<d)return masks[0][i]?x:-Infinity;
    const a=masks[0][i],c=masks[1][i];
    return kind==="mean"?x*(pr*a+(1-pr)*c):kind==="intersection"?a&&c?x:-Infinity:
      kind==="union"?a||c?x:-Infinity:kind==="branch0"?a?x:-Infinity:c?x:-Infinity;
   });
   for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)q[i][k]=Math.max(q[i+1][k],weights[i]+q[i+w][k-1]);
   const policy=(i,k)=>weights[i]+q[i+w][k-1]>q[i+1][k]+1e-10;
   return audit(traced(0,policy),traced(1,policy));
  });
  const early=m=>{let k=0;for(let i=0;i<n&&k<b;){if(m[i]){k++;i+=w;}else i++;}return k;};
  const caps=masks.map(early);
  if(verify){
   function subs(offset,allowed,limit){
    const o=[];function rec(i,path){o.push(path);if(path.length<limit)for(let j=i;j<n;j++)if(allowed(j))rec(j+w,[...path,j]);}rec(offset,[]);return o;
   }
   const val=s=>s.reduce((a,i)=>a+r[i],0);
   let exact=0;const pref=subs(0,i=>i<d&&masks[0][i],b);
   for(const x of pref){
    const s=Math.max(d,(x.at(-1)??-w)+w);
    const u=masks.map(m=>Math.max(...subs(s,i=>m[i],b-x.length).map(val)));
    exact=Math.max(exact,val(x)+pr*u[0]+(1-pr)*u[1]);
   }
   eq(exact,get(0,b));
   for(let j=0;j<2;j++)eq(caps[j],Math.max(...subs(0,i=>masks[j][i],b).map(s=>s.length)));
  }
  // Independent decomposition: count by terminal prefix and exact suffix cardinalities.
  const E=masks.map(mask=>{
   const z=Array.from({length:n+w+1},()=>[0,...Array(b).fill(-Infinity)]);
   for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)z[i][k]=Math.max(z[i+1][k],mask[i]?r[i]+z[i+w][k-1]:-Infinity);
   return z;
  });
  const pref=[{last:-w,count:0,value:0}];
  for(let i=0;i<d;i++)if(masks[0][i])for(let k=1;k<=b;k++){
   let best=-Infinity;
   for(const q of pref)if(q.count===k-1&&q.last+w<=i)best=Math.max(best,q.value+r[i]);
   if(Number.isFinite(best))pref.push({last:i,count:k,value:best});
  }
  const grid=Array.from({length:b+1},()=>Array(b+1).fill(-Infinity));
  for(const q of pref){
   const start=Math.max(d,q.last+w);
   for(let c=q.count;c<=b;c++)for(let e=q.count;e<=b;e++)
    grid[c][e]=Math.max(grid[c][e],q.value+pr*E[0][start][c-q.count]+(1-pr)*E[1][start][e-q.count]);
  }
  eq(Math.max(...grid.flat()),get(0,b));
  for(const q of alternatives)if(grid[q.counts[0]][q.counts[1]]<q.value-1e-8)throw Error("infeasible comparator");
  const tied=alternatives.filter(x=>x.value===Math.max(...rules,...proxyRules));
  const counts=trace.map(x=>x.out.length);
  eq(grid[counts[0]][counts[1]],get(0,b));
  const pair=tied.find(x=>x.counts.every((n,i)=>n===counts[i]))??null;
  const matched=tied.map(q=>({counts:q.counts,gain:q.value,optimal:grid[q.counts[0]][q.counts[1]]}));
  const oracle=mix(0,b),causal=get(0,b),gap=oracle-causal,strong=causal-Math.max(...rules,...proxyRules);
  if(gap<-1e-8||strong<-1e-8)throw Error("bounds");
  return {oracle,causal,gap,strong,rules,proxyRules,trace,caps,counts,matched,tied,matchedSameVector:Boolean(pair),frontier:grid.map(x=>x.map(y=>Number.isFinite(y)?y:null))};
 }
 for(let g=0;g<32;g++){
  const r=Array.from({length:12},(_,i)=>(i*9+g*i+g*g)%17),d=1+g%10;
  const masks=[0,1].map(j=>r.map((_,i)=>(i*13+g*7+(i<d?0:j*17))%11>=4));
  trial(r,masks,d,3,3,.5,true);
 }
 for(const s of input){
  const {phase,peak,decay,d,mode}=s,n=100;
  const r=Array.from({length:n},(_,i)=>{const y=(i+phase)%20;return (i*13+phase*11+17*(Math.floor(i/20)%2))%11+Math.max(0,peak-decay*Math.min(y,20-y));});
  const masks=mode.split("/").map(name=>r.map((_,i)=>i<d?(i*17+phase)%19<10:
    name==="all"||name==="sparse"&&(i*17+phase)%19<6||
    name==="edge"&&(Math.floor(i/20)%2===0?i%20>=17:i%20<=2)));
  const now=trial(r,masks,d,20,5,.5);
  eq(now.causal,s.causal);eq(now.strong,s.strong);eq(now.oracle,s.oracle);
  rows.push({phase,peak,decay,d,mode,...now});
 }
 return {rows,summary:{n:rows.length,checks,small:32,maxInfo:rows.reduce((a,b)=>a.gap>=b.gap?a:b),
 maxSameInfo:rows.reduce((a,b)=>a.strong>=b.strong?a:b),
  matchedTieCount:rows.filter(x=>x.matchedSameVector).length,
  maxMatched:Math.max(...rows.flatMap(x=>x.matched.map(y=>y.optimal-y.gain))),
  failMatched:rows.filter(x=>x.matched.some(y=>y.optimal-y.gain>=1-1e-9)).length,
 infoAtLeastOne:rows.filter(x=>x.gap>=1-1e-9).length,strongAtLeastOne:rows.filter(x=>x.strong>=1-1e-9).length,
 bothFeasible:rows.filter(x=>Math.min(...x.caps)===5).length}};
}

const rows=JSON.parse(readFileSync(new URL('../Q211-CAUSAL-ROLLING-CALENDAR/results.json',import.meta.url),'utf8'));console.log(JSON.stringify(study(rows)));
