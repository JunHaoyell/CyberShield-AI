import {readFileSync,writeFileSync} from "node:fs";
const ok=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function verts(cs){
 const out=[];for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){
  const [a,b,c]=cs[i],[d,e,f]=cs[j],D=a*e-b*d;
  if(Math.abs(D)<eps)continue;const x=(c*e-b*f)/D,y=(a*f-c*d)/D;
  if(cs.every(([a,b,c])=>a*x+b*y<=c+eps))out.push([x,y]);
 }return out;
}
function independent(cs){
 let l=0,u=1;const lo=[],hi=[];
 function xcut(a,c){if(a>eps)u=Math.min(u,c/a);else if(a< -eps)l=Math.max(l,c/a);else if(c< -eps)u=-Infinity;}
 for(const [a,b,c] of cs){if(b>eps)hi.push([-a/b,c/b]);else if(b< -eps)lo.push([-a/b,c/b]);else xcut(a,c);}
 for(const [a,c] of lo)for(const [b,d] of hi)xcut(a-b,d-c);
 return l<=u+eps;
}
function run(previous){
 ok(previous.rows===2130,"Q113 continuity");const rows=[];
 const box=[[-1,0,0],[0,-1,0],[1,0,1],[0,1,1]];
 for(const f of [.05,.2,.4])for(const t of [.55,.75,.95])for(const p of [.05,.20,.5])for(const w of [[6,6],[6,16],[16,6]])for(const tau of [.15,.25,.35,.45]){
  const e0=([x,y])=>(1-f)*x+f*y,e1=([x,y])=>1-(1-t)*x-t*y;
  const obj=z=>(1-p)*w[0]*e0(z)+p*w[1]*e1(z),best=v=>v.sort((a,b)=>obj(a)-obj(b))[0];
  const local=[[1-f,f,tau],[-(1-t),-t,tau-1]],avg=[[(1-p)*(1-f)-p*(1-t),(1-p)*f-p*t,tau-p]];
  const vv=verts([...box,...local]), pooled=best(verts([...box,...avg]));
  ok(!!vv.length===independent([...box,...local])&&!!pooled===independent([...box,...avg]),"geometry vs eliminated constraints");
  const det=best([[0,0],[0,1],[1,0],[1,1]].filter(z=>Math.max(e0(z),e1(z))<=tau+eps));
  const rnd=best(vv);
  if(rnd)ok(Math.max(e0(rnd),e1(rnd))<=tau+eps&&pooled&&obj(pooled)<=obj(rnd)+eps,"conditional caps");
  if(det)ok(obj(rnd)<=obj(det)+eps,"randomized contains deterministic");
  const over=pooled?Math.max(e0(pooled),e1(pooled))-tau:null,gap=rnd&&det?obj(det)-obj(rnd):null;
  rows.push({f,t,p,w,tau,downtime:5,pooled:pooled??null,pooledLoss:pooled?obj(pooled):null,over,rnd:rnd??null,risk:rnd?obj(rnd):null,det:det??null,detRisk:det?obj(det):null,gap});
 }
 const r=rows.filter(x=>x.rnd),d=r.filter(x=>x.det);
 return {rows,summary:{n:rows.length,feasible:r.length,pooledFeasible:rows.filter(x=>x.pooled).length,deterministic:d.length,randomizationRequired:r.length-d.length,pooledViolations:rows.filter(x=>x.over>eps).length,pooledViolationsAmongFeasible:r.filter(x=>x.over>eps).length,maxOver:Math.max(...rows.map(x=>x.over??0)),gapAt1:d.filter(x=>x.gap>=1).length,maxGap:Math.max(...d.map(x=>x.gap)),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q113-REPORT-IDENTIFIABILITY-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
