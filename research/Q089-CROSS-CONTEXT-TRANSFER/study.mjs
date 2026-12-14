import {writeFileSync} from "node:fs";
const A=(v,s)=>{if(!v)throw Error(s)};
const cfg={target:[0,2,6,16],sourcePerContext:[4,16,64],delta:[.12,.25,.38],rho:[0,.25,.5,.75,1],riskScale:[8,16,24],horizon:100,downtime:5,sourceSigns:[1,-1,1],targetSign:-1};
function bin(n,p){
 let a=[1];for(let t=0;t<n;t++){const b=Array(t+2).fill(0);a.forEach((v,i)=>{b[i]+=v*(1-p);b[i+1]+=v*p});a=b;}
 A(Math.abs(a.reduce((s,x)=>s+x,0)-1)<1e-10,"normalization");return a;
}
function post(n,k,g){return Math.tanh((2*k-n)*Math.atanh(2*g));}
function choice(x){return x>1e-12?1:x < -1e-12?0:.5;}
function evaluate(nt,ns,g,rho){
 const p=.5+g,t=[bin(nt,1-p),bin(nt,p)],s=[bin(ns,1-p),bin(ns,p)],e=Array(4).fill(0);
 for(let j=0;j<=ns;j++)for(let k=0;k<=nt;k++){
  const m=post(ns,j,g),l=post(nt,k,g),like=[l,l+m,(l+.5*m),(l+(2*rho-1)*m)];
  const neg=.5*t[0][k]*(rho*s[0][j]+(1-rho)*s[1][j]),pos=.5*t[1][k]*(rho*s[1][j]+(1-rho)*s[0][j]);
  like.forEach((a,i)=>{const x=choice(a);e[i]+=neg*x+pos*(1-x)});
  A(Math.abs(neg-pos)<1e-14|| (pos>neg?choice(like[3])>=.5:choice(like[3])<=.5),"Bayes posterior sign");
 }
 A(e.every(x=>x>=0&&x<=1+1e-10)&&e.slice(0,3).every(x=>x+1e-10>=e[3]),"Bayes risk ordering");
 const exactLocal=t[1].reduce((v,q,k)=>v+q*(1-choice(2*k-nt)),0);
 A(Math.abs(e[0]-exactLocal)<1e-10,"independent local projection");
 if(rho===1)A(Math.abs(e[1]-bin(nt+ns,p).reduce((v,q,k)=>v+q*(1-choice(2*k-nt-ns)),0))<1e-10,"complete pooling reduction");
 if(nt===0){const es=s[1].reduce((v,q,j)=>v+q*(1-choice(2*j-ns)),0);
 A(Math.abs(e[1]-((1-rho)+(2*rho-1)*es))<1e-10,"zero-target analytic");}
 if(rho===.5)A(Math.abs(e[3]-e[0])<1e-10,"unrelated contexts Bayes");
 return e;
}
function study(){
 const rows=[]; for(const nt of cfg.target)for(const n of cfg.sourcePerContext)for(const g of cfg.delta)for(const rho of cfg.rho){
  const e=evaluate(nt,3*n,g,rho);
  for(const W of cfg.riskScale){const [local,pool,partial,known]=e.map(x=>W*g*x);
   rows.push({nt,sourcePerContext:n,g,rho,W,costLocal:5,costPool:5,costPartial:5,costKnown:5,local,pool,partial,known});
  }
 }
 const tests=[0,.25,.5,.75,1].map(rho=>{
   const r=rows.filter(x=>x.rho===rho);const gains=k=>r.map(x=>x.local-x[k]);
   const stat=k=>{const g=gains(k);return {maxGain:Math.max(...g),worstGain:Math.min(...g),practical:g.filter(x=>x>=1).length,harm:g.filter(x=>x<=-1).length}};
   return {rho,n:r.length,pool:stat('pool'),partial:stat('partial'),known:stat('known')};
 });
 const witness=rows.filter(x=>x.nt===2&&x.sourcePerContext===16&&x.g===.25&&x.W===24);
 return {rows,summary:{n:rows.length,tests,witness,training:0,formal:0}};
}
function verify(z){
 const by=new Map(), ps=['local','pool','partial'];
 for(const row of z.rows){
  const key=[row.nt,row.sourcePerContext,row.g,row.W].join('/');
  if(!by.has(key))by.set(key,[]);
  by.get(key).push(row);
  A([row.costLocal,row.costPool,row.costPartial,row.costKnown].every(x=>x===cfg.downtime&&x/cfg.horizon===.05),"matched pathwise cap");
 }
 for(const rows of by.values()){
  const [a,b]=[rows[0],rows.at(-1)];
  for(const row of rows)for(const p of ps) A(Math.abs(row[p]-((1-row.rho)*a[p]+row.rho*b[p]))<1e-10,"fixed decision risk affine");
  A(Math.max(...rows.map(x=>x.pool))+1e-10>=a.local&&Math.max(...rows.map(x=>x.partial))+1e-10>=a.local,"minimax local screen");
 }
 return z;
}

const {summary,rows}=verify(study());
const fmt=x=>JSON.stringify(x,null,2)+"\n";
if(process.argv[2])writeFileSync(process.argv[2],fmt(rows));
process.stdout.write(fmt(summary));
