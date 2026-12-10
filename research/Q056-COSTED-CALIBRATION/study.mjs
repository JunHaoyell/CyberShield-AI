import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(x,y)=>Math.abs(x-y)<1e-9,sum=x=>x.reduce((s,a)=>s+a,0);
const ws={flat:[1,1,1,1,1],late:[.15,.35,1,1.6,1.9],early:[1.9,1.6,1,.35,.15]};
const pair={wide:[1.55,.12],modest:[1.1,.65],narrow:[.85,.70]};
function e(N,p){
 let a=[1];for(let i=0;i<N;i++)a=Array.from({length:i+2},(_,k)=>(a[k]??0)*(1-p)+(a[k-1]??0)*p);
 ck(near(sum(a),1),"distribution");return sum(a.map((x,k)=>x*(2*k===N?.5:+(2*k<N))));
}
function audit(Q){
 const n=[Q["051"].rows.length,Q["052"].rows.length,Q["053"].n,Q["054"].n,Q["055"].n];
 ck(n.join(",")==="120,270,108,180,350","round counts");
 ck(Q["051"].rows.filter(x=>x.floor>=1).length===Q["051"].above&&Q["052"].inversion===10,"Q051 Q052 conditions");
 ck(near(Q["053"].examples.find(x=>x.name==="reversed").gateRate,.9858290479487906),"Q053 reversal");
 ck(Q["054"].rows.every(x=>near(x.targetAnchored,x.twoOrientationBayesLowerBound))&&Q["055"].checkpoints.every(x=>near(x.lower,x.rp)&&near(x.lower,x.rn)),"Q054 Q055 bounds");
 return n;
}
function run56(Q){
 const counts=audit(Q),out=[];
 for(const p of [.55,.60,.65,.75])for(const eps of [0,.1,.25])for(const n of [64,256])for(const anchors of [2,8,32])for(const [wname,w] of Object.entries(ws))for(const [gap,[hi,lo]] of Object.entries(pair)){
  const d=e(n,p),pAnchor=(1-eps)*p,err=Array.from({length:6},(_,k)=>{
   const a=e(2*k*anchors,Math.max(.5,pAnchor));return a+d-2*a*d;
  });
  const B=err.map(x=>hi-(hi-lo)*x);
  const vals=Array.from({length:32},(_,mask)=>{
   let c=0,rc=0,v=0;for(let j=0;j<5;j++){if(mask>>j&1)c++;else{v+=w[j]*B[c];rc++;}}ck(c+rc===5,"budget and downgrade");return {mask,c,rc,v};
  });
  const no=vals[0].v,best=vals.reduce((a,b)=>b.v>a.v+1e-12?b:a);
  const proxy=err.map((_,i)=>sum(w.slice(i))*B[i]);
  if(wname!=="early")ck(near(Math.max(...proxy),best.v),"exchange bound on ordered nondecreasing weights");
  ck(no<=best.v+1e-9,"no purchase feasible");
  if(pAnchor<=.5)ck(near(no,best.v)&&best.c===0,"nonidentifiable anchors");
  out.push({p,eps,n,anchors,wname,gap,vals,best,no,vsNo:best.v-no,free:sum(w)*B[1]-no,knownOrientation:sum(w)*(hi-(hi-lo)*d),downtime:5});
 }
 const best=out.reduce((a,b)=>b.vsNo>a.vsNo?b:a);
 return {counts,n:out.length,rows:out,best,bought:out.filter(x=>x.best.c>0).length,reaches:out.filter(x=>x.vsNo>=1).length,wname:Object.fromEntries(Object.keys(ws).map(k=>[k,out.filter(x=>x.wname===k&&x.vsNo>=1).length])),checks:{fixedSchedules:out.length*32},formal:0,training:0,config:{ws,pair}};
}

const dirs=[["051","Q051-IDENTIFIABILITY-BOUND/"],["052","Q052-CALIBRATION-TRANSFER/"],["053","Q053-LABELED-ANCHOR-TRANSFER/"],["054","Q054-TARGET-ANCHOR-MINIMAX/"],["055","Q055-TARGET-ANCHOR-CONTAMINATION/"]];
const Q=Object.fromEntries(dirs.map(([i,k])=>[i,JSON.parse(readFileSync(new URL("../"+k+"summary.json",import.meta.url),"utf8"))]));const r=run56(Q);if(!process.argv.includes("--all"))r.rows=r.rows.map(({vals,...x})=>x);console.log(JSON.stringify(r,null,2));
