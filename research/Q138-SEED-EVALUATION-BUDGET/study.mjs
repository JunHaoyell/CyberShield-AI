import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0);
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function conv(a,b){const c=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>c[i+j]+=x*y));return c;}
function cutoff(a){
 let s=0,i=a.length;while(i&&s+a[i-1]<=.05+1e-12)s+=a[--i];return {i,size:s};
}
function power(n,m,q,a){
 const X=bin(m,q),Y=bin(m,1-q),nu=X.map((z,i)=>(z+Y[i])/2),al=X.map((z,i)=>a*z+(1-a)*Y[i]);let c=[1],v=[1];
 for(let i=0;i<n;i++){c=conv(c,nu);v=conv(v,al);}
 const c0=cutoff(c),s0=cutoff(bin(n,.5)),voteAlt=bin(n,sum(al.slice((m+1)/2)));
 A(Math.abs(sum(c)-1)<1e-9&&Math.abs(sum(v)-1)<1e-9&&s0.size<=.050000000001&&c0.size<=.050000000001,"mass and size");
 return {clusterSize:c0.size,cluster:sum(v.slice(c0.i)),voteSize:s0.size,vote:sum(voteAlt.slice(s0.i))};
}
function run(old){
 for(const x of old){const y=power(x.n,x.m,x.q,.70);A(Math.abs(y.cluster-x.clusterPower)<1e-9&&Math.abs(y.vote-x.votePower)<1e-9,"Q137 replay");}
 const r=[];
 for(const B of [512,1024])for(const setup of [8,32,64])for(const q of [.6,.75,.9])for(const alt of [.60,.70]){
  const rho=(2*q-1)**2,ideal=Math.sqrt(setup*(1-rho)/rho);
  for(const m of [1,3,7,15,31]){
   const n=Math.floor(B/(setup+m));if(n<10)continue;
   r.push({B,setup,q,alt,n,m,cost:n*(setup+m),ideal,...power(n,m,q,alt)});
  }
 }
 const groups=[...new Set(r.map(x=>[x.B,x.setup,x.q,x.alt].join()))].map(k=>r.filter(x=>[x.B,x.setup,x.q,x.alt].join()===k));
 const choices=groups.map(g=>g.reduce((a,b)=>b.vote>a.vote?b:a));
 return {rows:r,summary:{n:r.length,groups:groups.length,oneBest:choices.filter(x=>x.m===1).length,manyBest:choices.filter(x=>x.m>1).length,caseLow:choices.find(x=>x.B===1024&&x.setup===32&&x.q===.6&&x.alt===.7),caseHigh:choices.find(x=>x.B===1024&&x.setup===32&&x.q===.9&&x.alt===.7),maxVoteSize:Math.max(...r.map(x=>x.voteSize)),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q137-SEED-CLUSTER-INFERENCE/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
