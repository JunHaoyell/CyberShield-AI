import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function run(old){
 A(old.length===192,"Q133 archive");
 const rows=[];
 for(const m0 of [.2,.30,.45])for(const m1 of [.2,.30,.45])for(const s0 of [[.60,.70],[.55,.85]])for(const s1 of [[.48,.58],[.26,.81],[.38,.58]])for(const W of [10,20]){
  const f=.12,m=[m0,m1];
  const I=[s0,s1].map(([l,u],i)=>[(m[i]-f)/(u-f),Math.min(1,(m[i]-f)/(l-f))]);
  const [a,b]=I;
  for(let j=0;j<2;j++)for(const p of I[j]){
   const s=f+(m[j]-f)/p, bounds=[s0,s1][j];
   A(s>=bounds[0]-eps&&s<=bounds[1]+eps&&Math.abs(f+p*(s-f)-m[j])<eps,"endpoint witness");
  }
  const L=W*Math.max(0,a[1]-b[0]),R=W*Math.max(0,b[1]-a[0]),cost=x=>Math.max(L*x,R*(1-x));
  const x=L+R?R/(L+R):.5,z=cost(x),raw=m0<m1?1:m0>m1?0:.5;
  const midpoint=a[0]+a[1]<b[0]+b[1]?1:a[0]+a[1]>b[0]+b[1]?0:.5;
  const scan=Math.min(...Array.from({length:1001},(_,i)=>cost(i/1000)));
  A(z<=scan+eps&&scan<=z+Math.max(L,R)/1000+eps,"independent grid check");
  rows.push({m,s0,s1,W,I,x,z,raw:cost(raw),midpoint:cost(midpoint),ambiguity:L>0&&R>0,downtime:5});
 }
 return {rows,summary:{n:rows.length,ambiguity:rows.filter(x=>x.ambiguity).length,boundAt1:rows.filter(x=>x.z>=1-eps).length,maxBound:Math.max(...rows.map(x=>x.z)),robustVsMidAt1:rows.filter(x=>x.midpoint-x.z>=1).length,maxRobustVsMid:Math.max(...rows.map(x=>x.midpoint-x.z)),training:0,formal:0}};
}

const v=run(JSON.parse(readFileSync(new URL("../Q133-ACTION-DEPENDENT-RISK-PROXY/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(v.rows,null,2)+"\n");process.stdout.write(JSON.stringify(v.summary,null,2)+"\n");
