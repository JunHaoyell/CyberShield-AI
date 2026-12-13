import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0);
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function conv(a,b){const c=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>c[i+j]+=x*y));return c;}
function cutoff(a){
 let s=0,i=a.length;while(i&&s+a[i-1]<=.05+1e-12)s+=a[--i];return {i,size:s};
}
function run(old){
 A(old.archive===564,"Q136 continuity");
 const rows=[];
 for(const n of [10,16,24])for(const m of [1,7,31])for(const q of [.50,.65,.90]){
  const pos=bin(m,q),neg=bin(m,1-q),cl=pos.map((x,i)=>(x+neg[i])/2),alt=pos.map((x,i)=>.70*x+.30*neg[i]);
  let a=[1],b=[1];for(let i=0;i<n;i++){a=conv(a,cl);b=conv(b,alt);}
  const naive=cutoff(bin(n*m,.5)),cluster=cutoff(a),vote=cutoff(bin(n,.5));
  const pVote=sum(alt.slice((m+1)/2)),typeI=sum(a.slice(naive.i)),power=sum(b.slice(naive.i)),clusterPower=sum(b.slice(cluster.i)),votePower=sum(bin(n,pVote).slice(vote.i));
  const mu=n*m/2,v=sum(a.map((p,i)=>p*(i-mu)**2)),expected=n*m/4*(1+(m-1)*(2*q-1)**2);
  A(Math.abs(sum(a)-1)<1e-9&&Math.abs(v-expected)<1e-8&&cluster.size<=.05+1e-12&&vote.size<=.05+1e-12,"mass variance and corrected size");
  if(q===.5||m===1)A(Math.abs(typeI-naive.size)<1e-9,"independence");
  rows.push({n,m,q,icc:(2*q-1)**2,expected,typeI,power,clusterSize:cluster.size,clusterPower,voteSize:vote.size,votePower,nominal:naive.size,downtime:5});
 }
 return {rows,summary:{n:rows.length,maxNaive:rows.reduce((a,b)=>a.typeI>b.typeI?a:b),inflated:rows.filter(x=>x.typeI>.05+1e-10).length,example:rows.find(x=>x.n===24&&x.m===31&&x.q===.9),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q136-PROXY-CALIBRATION-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
