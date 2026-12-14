import {readFileSync,writeFileSync} from "node:fs";
const models=[-1,-.5,0,.5,1],cfg={nt:[0,2,6],ns:[12,48],delta:[.25,.38],count:[4,16,64],h:[.25,.45],W:[16,24],charge:1,cap:5,horizon:100};
const assert=(a,b)=>{if(!a)throw Error(b)};
function mass(n,p){let arr=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);for(let j=0;j<=i;j++){b[j]+=arr[j]*(1-p);b[j+1]+=arr[j]*p;}arr=b;}
assert(Math.abs(arr.reduce((a,v)=>a+v,0)-1)<1e-11,"mass");return arr;}
const choice=x=>x>1e-12?1:x< -1e-12?0:.5;
const signPost=(n,k,d)=>Math.tanh((2*k-n)*Math.atanh(2*d));
function evalRule(nt,ns,d,c,m){
 const p=.5+d,t=[mass(nt,1-p),mass(nt,p)],s=[mass(ns,1-p),mass(ns,p)],a=(1+c)/2;let val=0,direct=0;
 for(let j=0;j<=ns;j++)for(let k=0;k<=nt;k++){
  const pos=.5*t[1][k]*(a*s[1][j]+(1-a)*s[0][j]),neg=.5*t[0][k]*(a*s[0][j]+(1-a)*s[1][j]);
  const b=choice(signPost(nt,k,d)+m*signPost(ns,j,d));
  val+=neg*b+pos*(1-b);direct+=Math.min(pos,neg);
 }
 if(m===c)assert(Math.abs(val-direct)<1e-10,"oracle direct marginal");
 return val;
}
function amounts(n,h){
 const pd=models.map(c=>.5+2*h*h*c),g=pd.map(p=>mass(n,p));
 const post=[],mle=[];
 for(let k=0;k<=n;k++){
  const u=g.map(a=>a[k]),z=u.reduce((a,v)=>a+v,0),top=Math.max(...u),ties=u.map((v,i)=>Math.abs(v/top-1)<1e-12?models[i]:null).filter(v=>v!==null);
  post.push(u.reduce((a,v,i)=>a+v*models[i],0)/z);
  mle.push(ties.reduce((a,v)=>a+v,0)/ties.length);
  assert(Math.abs(pd[0]+pd[4]-1)<1e-12,"code symmetry");
 }
 return {g,post,mle};
}
function study(old){
 const rows=[];
 for(const nt of cfg.nt)for(const ns of cfg.ns)for(const d of cfg.delta)for(const count of cfg.count)for(const h of cfg.h){
  const a=amounts(count,h);
  assert(a.post.every((v,k)=>Math.abs(v+a.post[count-k])<1e-10),"posterior symmetry");
  for(const [i,c] of models.entries()){
   const L=evalRule(nt,ns,d,c,0),P=evalRule(nt,ns,d,c,.5),O=evalRule(nt,ns,d,c,c);
   const prev=old.find(r=>r.nt===nt&&r.sourcePerContext*3===ns&&r.g===d&&r.rho===(1+c)/2&&r.W===24);
   assert(prev&&[L,P,O].every((x,j)=>Math.abs(x*d*24-prev[['local','partial','known'][j]])<1e-10),"Q089 anchored replay");
   let B=0,M=0;
   for(let k=0;k<=count;k++){B+=a.g[i][k]*evalRule(nt,ns,d,c,a.post[k]);M+=a.g[i][k]*evalRule(nt,ns,d,c,a.mle[k]);}
   assert(Math.min(L,P,B,M)+1e-10>=O,"oracle lower bound");
   if(c===0)assert(B+1e-10>=L&&M+1e-10>=L,"no stochastically useful transfer under independence");
   for(const W of cfg.W){
    const [local,partial,oracle,bayes,plug]=[L,P,O,B,M].map(x=>x*W*d);
    rows.push({nt,ns,d,count,h,c,W,downtime:5,offlineCharge:cfg.charge,local,partial,oracle,bayes,plug,netLocal:local-bayes-cfg.charge,netPartial:partial-bayes-cfg.charge,sameData:plug-bayes});
   }
  }
 }
 const summarize=r=>({n:r.length,netLocalPractical:r.filter(x=>x.netLocal>=1).length,netPartialPractical:r.filter(x=>x.netPartial>=1).length,maxNetLocal:Math.max(...r.map(x=>x.netLocal)),maxNetPartial:Math.max(...r.map(x=>x.netPartial)),maxBayesVsPlug:Math.max(...r.map(x=>x.sameData)),minBayesVsPlug:Math.min(...r.map(x=>x.sameData)),worstNetLocal:Math.min(...r.map(x=>x.netLocal)),practicalVsBoth:r.filter(x=>Math.min(x.netLocal,x.netPartial)>=1).length});
 return {rows,summary:{overall:summarize(rows),byC:models.map(c=>({c,...summarize(rows.filter(x=>x.c===c))})),byH:cfg.h.map(h=>({h,...summarize(rows.filter(x=>x.h===h))})),witness:rows.reduce((a,b)=>a.netLocal>b.netLocal?a:b),training:0,formal:0}};
}
function audit(rows){
 const groups=new Map();for(const x of rows){const k=[x.nt,x.ns,x.d,x.count,x.h,x.W].join();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const a=[...groups.values()].map(v=>({uniformNet:v.reduce((s,x)=>s+x.netLocal,0)/v.length,worst:Math.min(...v.map(x=>x.netLocal))}));
 const f=x=>Math.min(x.netLocal,x.netPartial,x.sameData);
 return {practicalAll:rows.filter(x=>f(x)>=1).length,maxMinAll:Math.max(...rows.map(f)),uniformN:a.length,uniformAt1:a.filter(x=>x.uniformNet>=1).length,maxUniform:Math.max(...a.map(x=>x.uniformNet)),worstUniform:Math.min(...a.map(x=>x.uniformNet)),minRobust:Math.min(...a.map(x=>x.worst)),maxRobust:Math.max(...a.map(x=>x.worst))};
}

const {rows,summary}=study(JSON.parse(readFileSync(new URL("../Q089-CROSS-CONTEXT-TRANSFER/results.json",import.meta.url),"utf8")));
summary.grouped=audit(rows);
if(process.argv[2])writeFileSync(process.argv[2],rows.map(x=>JSON.stringify(x)).join("\n")+"\n");
process.stdout.write(JSON.stringify(summary,null,2)+"\n");
