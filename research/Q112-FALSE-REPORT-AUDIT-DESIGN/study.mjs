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
function obs(p,u,v){return [1-2*p*u+p*v,2*p*(u-v),p*v];}
function products(parts){
 let p=[[1,1]];for(const a of parts)p=p.flatMap(([x,y])=>a.map(([a,b])=>[x*a,y*b]));return p;
}
function run(old,past){
 const P=new Map(past.filter(x=>x.fee===.25&&x.scan===0).map(x=>[[x.p,x.s,x.rho,x.W,x.n].join(),x])), rows=[];
 for(const x of old.filter(x=>x.n===16&&x.bound[0]<.5&&x.bound[1]>.5)){
  const [lo,hi]=x.bound,L=[x.W*(.5-lo),x.W*(hi-.5)],raw=obs(x.p,x.s,x.s*x.s+x.rho*x.s*(1-x.s));
  for(const e of [0,.05,.20,.40])for(const g of [[0,1,0],[0,0,1]]){
   if(!e&&g[2])continue;
   const p=raw.map((x,j)=>(1-e)*x+e*g[j]);
   const pp=[lo,hi].map(v=>raw.map((x,j)=>((1-e)*(j===0?v-1+x:x)+e*v*g[j])/p[j]));
   A(pp.every(a=>a.every(x=>x>=-1e-10&&x<=1+1e-10)),"true label conditional");
   const group=p.map((x,j)=>{const [u,v]=pp.map(a=>Math.min(1,Math.max(0,a[j])));return [[u,v],[1-u,1-v]];});
   const random=group.flatMap((v,j)=>v.map(a=>a.map(x=>x*p[j])));
   for(const n of [1,2,4]){
    const R=minimax(products(Array(n).fill(random)),L);
    if(!e){const z=P.get([x.p,x.s,x.rho,x.W,n].join());A(z&&Math.abs(R-z.rand)<1e-9&&Math.abs(minimax(products(Array(n).fill(group[0])),L)-z.target)<1e-9,"Q111 random/target replay");}
    for(const scan of [0,.05]){
     let best=null,negative=null;
     for(let a=0;a<=n;a++)for(let b=0;b<=n-a;b++){
      const seq=[a,b,n-a-b],fee=scan*seq.reduce((v,k,j)=>v+k*(1/p[j]-1),0);
      const m=minimax(products(seq.flatMap((k,j)=>Array(k).fill(group[j]))),L)+fee;
      const z={seq,m};if(!best||m<best.m-1e-10)best=z;if(a===n)negative=z;
     }
     rows.push({p0:x.p,s:x.s,rho:x.rho,W:x.W,e,falseReport:g[1]?"discordant":"double-positive",n,scan,random:R,negative:negative.m,best,bestGain:R-best.m,nonnegativeStratum:best.seq[1]+best.seq[2]>0,downtime:5});
    }
   }
  }
 }
 const grouped=[0,.05,.20,.40].flatMap(e=>[0,.05].map(scan=>{
  const a=rows.filter(x=>x.e===e&&x.scan===scan);
  return {e,scan,n:a.length,at1:a.filter(x=>x.bestGain>=1).length,max:Math.max(...a.map(x=>x.bestGain)),otherStratum:a.filter(x=>x.nonnegativeStratum).length};
 }));
 return {rows,summary:{n:rows.length,grouped,training:0,formal:0}};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));const a=run(read("../Q110-DUPLICATE-RECOVERY-REPORTS/results.json"),read("../Q111-COSTED-NEGATIVE-REPORT-AUDIT/results.json"));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
