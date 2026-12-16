import {readFileSync,writeFileSync} from 'node:fs';
function run(R){
 const H=12,b=(m,t)=>(m>>t)&1;
 const pc=m=>{let n=0;while(m){m&=m-1;n++;}return n;};
 const streak=m=>{let a=0,k=0;for(let i=0;i<H;i++){k=b(m,i)?k+1:0;a=Math.max(a,k);}return a;};
 let staticSchedules=0,pairChecks=0,checks=0;
 const rows=[];
 const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`);checks++;};
 for(const row of R){
  const {ex,cap,center,width,spike,t0,exact,strongGap}=row;
  const w=Array.from({length:H},(_,i)=>1+(Math.abs(i-center)<=width?spike:0)+((i+center)%3===0?2:0));
  const benefit=m=>w.reduce((s,v,t)=>s+(b(m,t)?v:0),0);
  const F=(1<<t0)-1;
  const sets=ex.map(e=>{
   const a=[];for(let m=0;m<1<<H;m++)if(!(m&e)&&pc(m|e)<=5&&streak(m|e)<=cap)a.push({m,pre:m&F,c:pc(m|e),v:benefit(m)});
   return a;
  });
  const compact=sets.map(a=>{const u=new Map();for(const x of a){
   if(!u.has(x.pre))u.set(x.pre,new Map());
   const m=u.get(x.pre);if(!m.has(x.c)||x.v>m.get(x.c).v)m.set(x.c,x);
  }return u;});
  const frontier=Array(11).fill(null);
  for(const [pre,left] of compact[0])if(compact[1].has(pre))for(const a of left.values())for(const b0 of compact[1].get(pre).values()){
   const i=a.c+b0.c,v=(a.v+b0.v)/2;
   if(!frontier[i]||v>frontier[i].v)frontier[i]={v,a,b:b0};
  }
  eq(Math.max(...frontier.filter(Boolean).map(x=>x.v)),exact);
  const originalSum=row.paths.reduce((s,x)=>s+pc(x.mask),0);
  eq(frontier[originalSum].v,exact);
  if(strongGap>=1-1e-9){
   const independent=Array(11).fill(null);
   for(const a of sets[0])for(const b of sets[1]){
    pairChecks++;if(a.pre!==b.pre)continue;
    const k=a.c+b.c,val=(a.v+b.v)/2;
    if(independent[k]===null||val>independent[k])independent[k]=val;
   }
   independent.forEach((v,k)=>eq(v,frontier[k]?.v??null));
  }
  function safe(t,S,k,c){for(const e of S){let K=k,C=c;for(let j=t;j<H;j++){let d=b(e,j);K+=d;C=d?C+1:0;if(K>5||C>cap)return false;}}return true;}
  const staticF=Array(11).fill(null);
  for(let mask=0;mask<1<<H;mask++){
   let v=0,sum=0;
   for(const e of ex){
    let S=ex,k=0,c=0;
    for(let t=0;t<H;t++){
     const d=b(e,t);S=S.filter(x=>b(x,t)===d);
     const a=!d&&b(mask,t)&&k<5&&c<cap&&safe(t+1,S,k+1,c+1);
     if(a)v+=w[t]/2;
     if(a||d){k++;c++;}else c=0;
     if(k>5||c>cap)throw Error("constraint");
    }
    sum+=k;
   }
   staticSchedules++;
   if(!staticF[sum]||v>staticF[sum].v)staticF[sum]={v,mask};
  }
  eq(Math.max(...staticF.filter(Boolean).map(x=>x.v)),row.fixed);
  const gap=staticF[originalSum]?exact-staticF[originalSum].v:null;
  const parts=frontier.filter(Boolean).length;
  rows.push({ex,cap,center,width,spike,t0,exact,originalSum,originalStrongGap:strongGap,gap,frontier,staticF,parts});
 }
 const critical=rows.filter(x=>x.originalStrongGap>=1-1e-9);
 return {rows,summary:{count:rows.length,staticSchedules,pairChecks,checks,atlas:rows.reduce((s,x)=>s+x.parts,0),critical:critical.map(({frontier,staticF,...x})=>x),
  noMatch:rows.filter(x=>x.gap===null).length,maxMatched:Math.max(...rows.filter(x=>x.gap!==null).map(x=>x.gap)),matchedAtLeast:rows.filter(x=>x.gap!==null&&x.gap>=1-1e-9).length}};
}
const rows=JSON.parse(readFileSync(new URL('../Q193-UNCERTAIN-OUTAGE-STREAK/results.json',import.meta.url),'utf8'));const out=JSON.stringify(run(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
