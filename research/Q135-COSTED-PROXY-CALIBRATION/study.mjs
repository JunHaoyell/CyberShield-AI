import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0);
function bin(n,p){let a=[1];for(let t=0;t<n;t++){const b=Array(t+2).fill(0);a.forEach((x,i)=>{b[i]+=(1-p)*x;b[i+1]+=p*x});a=b;}return a;}
function minimax(p,q,L,R){
 const rows=p.map((v,i)=>[v*L,q[i]*R]).filter(x=>x[0]+x[1]>0);
 rows.sort((a,b)=>b[1]/(b[0]+b[1])-a[1]/(a[0]+a[1]));
 let x=0,y=R;
 for(const [a,b] of rows){
  if(x+a>=y-b-1e-12){
   const f=Math.max(0,Math.min(1,(y-x)/(a+b))),z=x+f*a,t=b/(a+b);
   A(Math.abs(z-(y-f*b))<1e-9&&Math.abs(z-sum(rows.map(([a,b])=>Math.min(t*a,(1-t)*b))))<1e-9,"minimax dual");
   return z;
  }
  x+=a;y-=b;
 }throw Error("no intersection");
}
function run(old){
 const rows=[];
 for(const [id,x] of old.entries())if(x.ambiguity){
  const [[a,b],[c,d]]=x.I,[m0,m1]=x.m,f=.12,L=x.W*(b-c),R=x.W*(d-a);
  const p=[f+(m0-f)/b,f+(m1-f)/c],q=[f+(m0-f)/a,f+(m1-f)/d];
  A(Math.abs(minimax([1],[1],L,R)-x.z)<1e-9,"Q134 no-label baseline");
  for(const n of [4,8,16]){
   const vals=[];
   for(let j=0;j<=n;j++){
    const a=bin(j,p[0]).flatMap(x=>bin(n-j,p[1]).map(y=>x*y)),b=bin(j,q[0]).flatMap(x=>bin(n-j,q[1]).map(y=>x*y));
    A(Math.abs(sum(a)-1)<1e-9&&Math.abs(sum(b)-1)<1e-9,"count mass");
    vals.push(minimax(a,b,L,R));
   }
   const val=Math.min(...vals),balanced=vals[n/2],single=Math.min(vals[0],vals[n]);
   A(val<=Math.min(balanced,single)+1e-10&&balanced<=x.z+1e-9,"risk inclusions");
   for(const fee of [.05,.25])rows.push({id,n,fee,prior:x.z,balanced,single,best:val,bestArm0:vals.indexOf(val),net:x.z-val-n*fee,vsStrong:Math.min(balanced,single)-val,downtime:5});
  }
 }
 return {rows,summary:{n:rows.length,by:[.05,.25].map(fee=>{const a=rows.filter(x=>x.fee===fee);return {fee,n:a.length,netAt1:a.filter(x=>x.net>=1).length,at1VsStrong:a.filter(x=>x.vsStrong>=1).length,maxVsStrong:Math.max(...a.map(x=>x.vsStrong)),maxNet:Math.max(...a.map(x=>x.net))};}),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q134-UNCALIBRATED-PROXY-BOUNDS/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
