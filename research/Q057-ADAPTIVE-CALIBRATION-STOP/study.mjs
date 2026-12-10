import {readFileSync} from "node:fs";

const ck=(v,s)=>{if(!v)throw Error(s);},near=(a,b)=>Math.abs(a-b)<1e-8,sum=a=>a.reduce((s,v)=>s+v,0);
function bin(n,p){let a=[1];for(let i=0;i<n;i++)a=Array.from({length:i+2},(_,k)=>(a[k]??0)*(1-p)+(a[k-1]??0)*p);return a;}
const belief=(k,p)=>1/(1+Math.exp(-k*Math.log(p/(1-p))));
function model(c,W,hi,lo){
 const {p,eps,n,anchors}=c,pa=Math.max(.5,(1-eps)*p),m=2*anchors,al=bin(m,pa),bl=al.slice().reverse(),cal=new Map(),future=new Map(),ds=bin(n,p),dr=ds.slice().reverse();
 function transition(k){
  if(!cal.has(k)){const q=belief(k,pa);cal.set(k,al.map((a,i)=>[k+2*i-m,q*a+(1-q)*bl[i]]));ck(near(sum(cal.get(k).map(x=>x[1])),1),"transition");}return cal.get(k);
 }
 function abs(k,l){
  const key=k+":"+l;if(!future.has(key))future.set(key,l?sum(transition(k).map(([j,w])=>w*abs(j,l-1))):Math.abs(2*belief(k,pa)-1));return future.get(key);
 }
 const totals={exact:0,roll:0,fixedCond:0,fixed0:0,exactBuys:0,rollBuys:0,rx:0,re:0};const sched=Array(32).fill(0);
 const nxt=(t,k,z,V)=>sum(transition(k).map(([j,w])=>w*V(t+1,j,z)));
 for(let i=0;i<=n;i++){
  const weight=(ds[i]+dr[i])/2;if(!weight)continue;
  const A=(hi+lo)/2,B=(hi-lo)/2*Math.abs((ds[i]-dr[i])/(ds[i]+dr[i]));
  const rec=(t,k)=>W[t]*(A+B*abs(k,0));
  const fixed=(t,k,mask)=>{let j=0,s=0;for(let u=t;u<5;u++){if(mask>>(u-t)&1)j++;else s+=W[u]*(A+B*abs(k,j));}return s;};
  const best=(t,k)=>{let mask=0,v=fixed(t,k,0);for(let j=1;j<2**(5-t);j++){const u=fixed(t,k,j);if(u>v+1e-12){v=u;mask=j;}}return [mask,v];};
  const E=new Map(),R=new Map();
  const eChoose=(t,k)=>{const keep=rec(t,k)+V(t+1,k),buy=nxt(t,k,0,(_,j)=>V(t+1,j));return buy>keep+1e-12?[1,buy]:[0,keep];};
  function V(t,k){if(t===5)return 0;const key=t+":"+k;if(!E.has(key))E.set(key,eChoose(t,k)[1]);return E.get(key);}
  function replay(opt){
   let cur=new Map([[0,1]]),reward=0,bought=0;
   for(let t=0;t<5;t++){
    const next=new Map(),push=(k,v)=>next.set(k,(next.get(k)??0)+v);
    for(const [k,mass] of cur){
     const buy=opt?eChoose(t,k)[0]:best(t,k)[0]&1;
     if(buy){bought+=mass;for(const [j,w] of transition(k))push(j,mass*w);}
     else{reward+=mass*rec(t,k);push(k,mass);}
    }
    ck(near(sum([...next.values()]),1),"all paths consume the slot");cur=next;
   }return [reward,bought];
  }
  const [ex,eb]=replay(true),[ro,rb]=replay(false),fc=best(0,0)[1];
  ck(near(ex,V(0,0))&&ex+1e-8>=ro&&ro+1e-8>=fc,"dominance and forward replay");
  totals.exact+=weight*ex;totals.roll+=weight*ro;totals.fixedCond+=weight*fc;totals.exactBuys+=weight*eb;totals.rollBuys+=weight*rb;
  for(let j=0;j<32;j++)sched[j]+=weight*fixed(0,0,j);totals.rx+=weight;
 }
 totals.fixed0=Math.max(...sched);
 ck(near(totals.rx,1)&&near(totals.fixed0,c.best.v)&&near(sched[0],c.no),"Q056 re-run all fixed schedules");
 return {...totals,sched,vsRoll:totals.exact-totals.roll,vsFixedCond:totals.exact-totals.fixedCond,vsFixed:totals.exact-totals.fixed0,datum:c};
}
function run57(Q){
 ck(Q.n===648&&Q.reaches===54,"Q056 scope");
 const inputs=Q.rows.filter(x=>x.n===64&&x.anchors!==32&&x.gap==="wide"&&x.wname!=="early"&&x.eps!==.25);
 ck(inputs.length===32,"fixed diagnostic grid");
 const out=inputs.map(c=>model(c,Q.config.ws[c.wname],...Q.config.pair[c.gap]));
 return {out,n:out.length,maxRoll:out.reduce((a,b)=>a.vsRoll>=b.vsRoll?a:b),maxFixed:out.reduce((a,b)=>a.vsFixed>=b.vsFixed?a:b),fixedReplays:32*out.length,formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q056-COSTED-CALIBRATION/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run57(q),null,2));
