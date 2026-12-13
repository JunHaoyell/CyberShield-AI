import {readFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9;
function count(H,delays){
 const k=delays.length+1,rows=Array(H+1).fill(0);
 for(let z=0;z<k**H;z++){
  let ends=delays.map(()=>-1),used=0,ok=true,y=z;
  for(let i=0;i<H;i++){const a=y%k;y=Math.floor(y/k);if(!a)continue;
   const j=a-1,finished=i+delays[j];
   if(i<=ends[j]||finished>=H){ok=false;break;}ends[j]=finished;used++;
  }
  if(ok)rows[used]++;
 }
 return {H,delays,rows,maxStarts:rows.findLastIndex(x=>x>0),fivePossible:rows[5]>0,morePossible:rows.slice(6).some(x=>x>0)};
}
function run(a,b){
 A(a.length===72&&b.length===72,"archives");
 const single=[0,1,2].map(d=>count(7,[d])),pair=[[1,1],[1,2],[2,2]].map(d=>count(8,d));
 for(const x of single)A(x.maxStarts===Math.floor(x.H/(x.delays[0]+1)),"single queue capacity bound");
 for(const x of a)A(x.a.every(v=>v[1]<=Math.min(5,single[x.delay].maxStarts)+1e-9),"Q130 feasible occupancy");
 for(const x of b){
  const r=pair.find(y=>y.delays.join()===x.d.join());A(r&&x.exact[1]<=Math.min(5,r.maxStarts)+1e-9,"Q131 occupancy");
  A(x.binding===(x.unbounded>x.exact[0]+1e-9)&&(!x.binding||r.morePossible),"relaxation test");
  A(x.bas.every((y,i)=>near(x.exact[0]-y[0],x.gap[i])),"Q131 risk");
 }
 return {single,pair,summary:{archives:a.length+b.length,binding:b.filter(x=>x.binding).length,matchedMax:Math.max(...b.filter(x=>x.matched[1]).map(x=>x.gap[1])),admissionSchedulesScanned:3*2**7+3*3**8,single,pair,training:0,formal:0}};
}

const files=["../Q130-DELAYED-REPAIR-DEADLINES/results.json","../Q131-SHARED-DELAYED-REPAIRS/results.json"];process.stdout.write(JSON.stringify(run(...files.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8")))).summary,null,2)+"\n");
