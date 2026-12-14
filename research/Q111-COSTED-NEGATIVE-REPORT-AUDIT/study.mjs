import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p;});a=b;}return a;}
function minimax(l,z){
 const rows=l.map(([a,b])=>[a*z[0],b*z[1]]).filter(([a,b])=>a+b>0);
 rows.sort((x,y)=>{const a=x[1]/(x[0]+x[1]),b=y[1]/(y[0]+y[1]);return b-a;});
 let x=0,y=z[1];
 for(const [a,b] of rows){
  if(x+a>=y-b-1e-12){
   const u=Math.min(1,Math.max(0,(y-x)/(a+b))),v=x+u*a,w=y-u*b,
    t=b/(a+b),lower=rows.reduce((s,[a,b])=>s+Math.min(t*a,(1-t)*b),0);
   A(Math.abs(v-w)<1e-8&&Math.abs(v-lower)<1e-8,"minimax primal dual agreement");
   return v;
  }
  x+=a;y-=b;
 }
 throw Error("unreachable");
}
function run(old){
 const rows=[];
 for(const x of old.filter(x=>x.n===16&&x.bound[0]<.5&&x.bound[1]>.5)){
  const [a,b]=x.bound,W=x.W,q=x.p*x.s,k=x.p*(x.s*x.s+x.rho*x.s*(1-x.s)),q0=1-2*q+k;
  const u=(a-1+q0)/q0,v=(b-1+q0)/q0;A(u>=-eps&&v<=1+eps&&q0>0,"conditional success");
  const loss=[W*(.5-a),W*(b-.5)],anon=minimax([[1,1]],loss);
  A(Math.abs(anon-x.limit)<1e-8,"archived unlabelled bound");
  for(const n of [1,2,4,8]){
   const U=bin(n,Math.max(0,u)),V=bin(n,Math.min(1,v)),target=minimax(U.map((p,i)=>[p,V[i]]),loss);
   const R=bin(n,q0),D=[];
   for(let j=0;j<=n;j++){const L=bin(j,Math.max(0,u)),H=bin(j,Math.min(1,v));L.forEach((p,i)=>D.push([R[j]*p,R[j]*H[i]]));}
   A(D.every(x=>x.every(v=>v>=0))&&D[0].length===2&&Math.abs(D.reduce((s,x)=>s+x[0],0)-1)<1e-8&&Math.abs(D.reduce((s,x)=>s+x[1],0)-1)<1e-8,"experiment distribution");
   const rand=minimax(D,loss);A(target<=rand+eps&&rand<=anon+eps,"information order");
   for(const fee of [.25,.75])for(const scan of [0,.05]){
    const randomCost=n*fee,targetCost=n*fee+scan*n*(1/q0-1);
    rows.push({p:x.p,s:x.s,rho:x.rho,W,a,b,q0,n,fee,scan,anon,target,rand,randomCost,targetCost,net:anon-target-targetCost,vsRandom:rand-target-(targetCost-randomCost),downtime:5});
   }
  }
 }
 const summaries=[0,.05].map(scan=>{const r=rows.filter(x=>x.scan===scan);return {scan,n:r.length,netAt1:r.filter(x=>x.net>=1).length,vsRandomAt1:r.filter(x=>x.vsRandom>=1).length,maxNet:Math.max(...r.map(x=>x.net)),maxVsRandom:Math.max(...r.map(x=>x.vsRandom))};});
 return {rows,summary:{n:rows.length,pairsAndScales:rows.length/16,summaries,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q110-DUPLICATE-RECOVERY-REPORTS/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
