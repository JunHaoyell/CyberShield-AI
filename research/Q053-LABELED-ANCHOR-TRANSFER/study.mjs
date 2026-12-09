import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);}, sum=a=>a.reduce((s,v)=>s+v,0), near=(a,b)=>Math.abs(a-b)<1e-9;
const cases={aligned:[[.35,.65],[.35,.65]],aligned_reverse:[[.65,.35],[.65,.35]],weak:[[.48,.52],[.48,.52]],offset:[[.35,.65],[.48,.78]],erased:[[.35,.65],[.5,.5]],reversed:[[.35,.65],[.65,.35]]};
const grid={anchors:[8,32,128],diagnostics:[16,64,256],priors:[.5,.75]}, scale=6.5;
function bin(n,p){let r=[1];for(let i=0;i<n;i++)r=Array.from({length:i+2},(_,k)=>(r[k]??0)*(1-p)+(r[k-1]??0)*p);ck(near(sum(r),1),"binomial");return r;}
function model(name,m,n,prior){
 const [[s0,s1],[t0,t1]]=cases[name],u=bin(m,s0),v=bin(m,s1),a=bin(n,t0),b=bin(n,t1);
 const cdf=x=>{let s=0;return [0,...x.map(y=>s+=y)];},A=cdf(a),B=cdf(b);
 const error=(p0,p1)=>{
  const bias=Math.log(prior/(1-prior))+n*Math.log((1-p1)/(1-p0)),slope=Math.log(p1*(1-p0)/(p0*(1-p1)));
  const yes=k=>bias+k*slope>1e-11;
  const first=yes(0),last=yes(n);
  if(first===last)return first?[1,0]:[0,1];
  let lo=0,hi=n;
  while(hi-lo>1){const k=(hi+lo)>>1;if(yes(k)===first)lo=k;else hi=k;}
  return first?[A[hi],1-B[hi]]:[1-A[hi],B[hi]];
 };
 const risk=x=>scale*((1-prior)*x[0]+prior*x[1]);
 const zero=error(.5,.5),nom=error(.35,.65),reverse=error(.65,.35),ideal=error(t0,t1),source=error(s0,s1);
 const exact=scale*sum(a.map((x,k)=>Math.min((1-prior)*x,prior*b[k])));
 ck(near(exact,risk(ideal)),"first threshold versus direct Bayes sum");
 let plugin=[0,0],gate=[0,0],sign=[0,0],gateRate=0,badDir=0,selectedWrong=0,mass=0,detect=0;
 for(let i=0;i<=m;i++)for(let j=0;j<=m;j++){
  const w=u[i]*v[j], p0=(i+.5)/(m+1),p1=(j+.5)/(m+1),ok=Math.abs(j-i)/m>Math.sqrt(Math.log(40)/m);
  mass+=w;const pp=error(p0,p1),ss=j===i?zero:j>i?nom:reverse,gg=ok?pp:zero;
  for(let k=0;k<2;k++){plugin[k]+=w*pp[k];gate[k]+=w*gg[k];sign[k]+=w*ss[k];}
  gateRate+=w*+ok;badDir+=w*+((j-i)*(t1-t0)<0);selectedWrong+=w*+(ok&&(j-i)*(t1-t0)<0);detect+=w*+(ok&&(j-i)*(s1-s0)>0);
 }
 ck(near(mass,1),"anchors");
 const out={prior:zero,nominal:nom,true_source:source,known_target:ideal,plugin,sign,gate};
 const loss=Object.fromEntries(Object.entries(out).map(([k,x])=>[k,risk(x)]));
 ck(Object.values(loss).every(x=>x>=exact-1e-9&&x<=scale+1e-9),"expected loss");
 if(name==="erased")ck(near(loss.prior,loss.known_target),"no target information");
 return {name,m,n,prior,loss,errors:out,gateRate,badDir,selectedWrong,detect};
}
function run53(Q){
 ck(Q.rows.length===270&&Q.inversion===10,"Q052 counts");
 const aa=Q.rows.filter(x=>x.p===.5&&x.p0===.35&&x.p1===.65);
 ck(aa.every(x=>near(x.known,x.majority))&&aa.find(x=>x.known<=1).n===16,"Q052 historical 65% threshold");
 const rows=[];
 for(const name of Object.keys(cases))for(const m of grid.anchors)for(const n of grid.diagnostics)for(const p of grid.priors)rows.push(model(name,m,n,p));
 return {rows,n:rows.length,splits:{calibration_mode_labeled_per_mode:grid.anchors,development_mode_unlabeled:grid.diagnostics},cases,grid,scale,examples:rows.filter(x=>x.m===128&&x.n===256&&x.prior===.5),formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q052-CALIBRATION-TRANSFER/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run53(q),null,2));
