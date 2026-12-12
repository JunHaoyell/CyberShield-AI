import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},H=6,ACT=[0,1,2,3],best=a=>a.reduce((x,y)=>y[0]>x[0]+1e-12?y:x);
function solve({p,s,W,shape},k,mode){
 const max=mode==="union"?5:20,dt=i=>[1+(shape>0&&i%2===1?1:0),1+(shape>1&&i%3===0?1:0)];
 const prob=v=>p+s*(v-p),gain=(i,v,a)=>(a&1?1+(i%2===0?v:1-v)*W:0)+(a&2?1+(i%2===0?1-v:v)*W:0);
 const cap=(i,a)=>{const [u,v]=dt(i);return (a&1?u*k:0)+(a&2?v*(4-k):0);};
 const cost=(i,a)=>mode!=="union"?cap(i,a):Math.max(...dt(i).map((v,j)=>a&(1<<j)?v:0));
 const opts=(i,b)=>ACT.filter(a=>(mode!=="floor"||a!==3)&&cost(i,a)<=b);
 const M=new Map();
 function exact(i,b,v){
  if(i===H)return [0,0];const key=[i,b,v].join();if(M.has(key))return M.get(key);
  const q=prob(v),r=best(opts(i,b).map(a=>{const z=b-cost(i,a);return [gain(i,v,a)+(1-q)*exact(i+1,z,0)[0]+q*exact(i+1,z,1)[0],a];}));M.set(key,r);return r;
 }
 function roll(i,b,v,k=0){
  const K=new Map;function f(j,b){
   if(j===H)return 0;const key=j*21+b;if(K.has(key))return K.get(key);
   const q=p+(v-p)*s**(j-i),z=Math.max(...opts(j,b).map(a=>gain(j,q,a)+f(j+1,b-cost(j,a))));K.set(key,z);return z;
  }
  const q=prob(v), continuation=(b)=>k&&i+1<H?(1-q)*rollScore(i+1,b,0)+q*rollScore(i+1,b,1):f(i+1,b);return best(opts(i,b).map(a=>[gain(i,v,a)+continuation(b-cost(i,a)),a]))[1];
 }
 function rollScore(i,b,v){
  const D=new Map;function f(j,b){
   if(j===H)return 0;const key=j*21+b;if(D.has(key))return D.get(key);
   const q=p+(v-p)*s**(j-i),z=Math.max(...opts(j,b).map(a=>gain(j,q,a)+f(j+1,b-cost(j,a))));D.set(key,z);return z;
  }
  return f(i,b);
 }
 function replay(pol){
  const out=[0,0,0,0,0];let maxCap=0,maxWall=0;
  function walk(i,b,v,g,tot,wall,collapse,pr){
   if(i===H){A(b>=0&& (mode!=="floor"||!collapse),"path constraints");[g,tot/4,wall,Number(collapse),1].forEach((z,j)=>out[j]+=pr*z);maxCap=Math.max(maxCap,tot/4);maxWall=Math.max(maxWall,wall);return;}
   const a=pol(i,b,v),c=cost(i,a),t=Math.max(...dt(i).map((v,j)=>a&(1<<j)?v:0)),q=prob(v);
   A(opts(i,b).includes(a),"legal action");
   if(q>0)walk(i+1,b-c,1,g+gain(i,v,a),tot+cap(i,a),wall+t,collapse||a===3,pr*q);
   if(q<1)walk(i+1,b-c,0,g+gain(i,v,a),tot+cap(i,a),wall+t,collapse||a===3,pr*(1-q));
  }
  walk(0,max,0,0,0,0,false,1-p);walk(0,max,1,0,0,0,false,p);
  A(Math.abs(out[4]-1)<1e-10&&(mode==="union"?maxWall<=5:maxCap<=5),"mass and budget");
  return {gain:out[0],capacity:out[1],wall:out[2],pZero:out[3],maxCap,maxWall};
 }
 const e=replay((i,b,v)=>exact(i,b,v)[1]),r=replay(roll);
 A(Math.abs(e.gain-((1-p)*exact(0,max,0)[0]+p*exact(0,max,1)[0]))<1e-9&&e.gain>=r.gain-1e-9,"oracle value");
 const r1=replay((i,b,v)=>roll(i,b,v,1)); A(e.gain>=r1.gain-1e-9,'one-step oracle');return {e,r,r1};
}
function run(old){
 A(old.length===81,"Q124 count");const rows=[];
 for(const [i,x] of old.entries()){
  A(Math.abs(solve(x,2,"union").e.gain-x.a.gain)<1e-9,"Q124 reference replay");
  for(const k of [1,2,3]){
   const a=solve(x,k,"capacity"),b=solve(x,k,"floor");
   A(a.e.gain>=b.e.gain-1e-9,"nested physical rights");
   rows.push({i,k,a,b,gap:a.e.gain-a.r.gain,floorGap:b.e.gain-b.r.gain,rights:a.e.gain-b.e.gain,gap1:a.e.gain-a.r1.gain,floorGap1:b.e.gain-b.r1.gain,matched1:Math.abs(a.e.capacity-a.r1.capacity)<=.2+1e-10,floorMatched1:Math.abs(b.e.capacity-b.r1.capacity)<=.2+1e-10,matched:Math.abs(a.e.capacity-a.r.capacity)<=.2+1e-10,floorMatched:Math.abs(b.e.capacity-b.r.capacity)<=.2+1e-10});
  }
 }
 const max=(a,k)=>Math.max(...a.map(x=>x[k]));
 const a=rows.filter(x=>x.matched),b=rows.filter(x=>x.floorMatched);
 return {rows,summary:{n:rows.length,matched:a.length,floorMatched:b.length,maxGap:max(a,"gap"),maxFloorGap:max(b,"floorGap"),at1:a.filter(x=>x.gap>=1).length,floorAt1:b.filter(x=>x.floorGap>=1).length,maxRights:max(rows,"rights"),oneStepMax:max(rows.filter(x=>x.matched1),"gap1"),oneStepAt1:rows.filter(x=>x.matched1&&x.gap1>=1).length,oneStepFloorMax:max(rows.filter(x=>x.floorMatched1),"floorGap1"),capacityOptEverZero:rows.filter(x=>x.a.e.pZero>1e-10).length,maxCapWall:Math.max(...rows.map(x=>x.a.e.maxWall)),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q124-SHARED-OUTAGE-ACCOUNTING/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
