import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0);
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function err(n,p){const a=bin(n,p);return sum(a.map((x,j)=>j*2<n?x:j*2===n?x/2:0));}
function run(old){
 A(old.n===108,"Q120 continuity");const rows=[];
 for(const d of [.05,.15,.30])for(const N of [8,32,128])for(const m of [1,2,4,8])for(const flip of [0,.1,.25,.5])for(const W of [8,16,24]){
  const a=.5+d,b=.5-d,L=a*(1-b),R=b*(1-a),u=L+R;
  A(Math.abs((1-a)*(1-b)+u+a*b-1)<1e-10,"aggregate law");
  const p=(1-flip)*(L/u)+flip*(R/u),E=Array.from({length:m+1},(_,j)=>err(j,p));
  const D=bin(N,u),small=bin(m,u),target=sum(D.map((x,j)=>x*E[Math.min(j,m)])),random=sum(small.map((x,j)=>x*E[j]));
  const meanTags=sum(D.map((x,j)=>x*Math.min(j,m))),scale=2*d*W;
  const dual=.5*sum(small.map((x,j)=>x*sum(bin(j,p).map((v,k)=>Math.min(v,bin(j,1-p)[k])))));
  A(Math.abs(dual-random)<1e-9&&target<=random+1e-10&&random<=.5+1e-10,"likelihood ordering");
  if(flip===.5)A(Math.abs(target-.5)<1e-10&&Math.abs(random-.5)<1e-10,"destroyed tags");
  rows.push({d,N,m,flip,W,meanTags,randomInformative:m*u,anonymous:.5,random,target,netVsRandom:scale*(random-target),dataValue:scale*(.5-target),downtime:5});
 }
 const by=[0,.1,.25,.5].map(flip=>{const g=rows.filter(x=>x.flip===flip);return {flip,n:g.length,at1:g.filter(x=>x.netVsRandom>=1).length,max:g.reduce((a,b)=>b.netVsRandom>a.netVsRandom?b:a)};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q120-UNKNOWN-RECOVERY-WEAR/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
