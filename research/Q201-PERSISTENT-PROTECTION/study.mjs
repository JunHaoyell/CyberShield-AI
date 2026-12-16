import {readFileSync,writeFileSync} from 'node:fs';
function run(source){
 const B=5,T=100,out=[];let checks=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(`${a} ${b}`);checks++;};
 for(const original of source.filter(r=>r.start===0&&r.high!==.2)){
  const {persist,high,low,spread,start}=original;
  for(const dur of [0,2,5])for(const eff of dur?[.5,1]:[0]){
   const tr=[[persist,1-persist],[1-persist,persist]], D=[low,high].map(p=>[.55-p/2,.45-p/2,p]), X=[0,1,spread+1];
   const code=(z,k,c)=>(z*6+k)*(dur+1)+c, idx=code(1,B,dur)+1;
   const V=Array.from({length:101},()=>new Float64Array(idx));
   const U=Array.from({length:101},()=>new Float64Array(idx));
   for(let t=1;t<=T;t++)for(let k=0;k<=Math.min(B,t);k++)for(let c=0;c<=dur;c++)for(let z=0;z<2;z++){
    const e=(b,g)=>tr[z].reduce((v,p,j)=>v+p*V[t-1][code(j,b,g)],0), keep=e(k,Math.max(0,c-1));
    const idle=c?eff:0, w=k?e(k-1,dur):0;
    const ix=code(z,k,c);
    U[t][ix]=k?t===k?-Infinity:keep-w:Infinity;
    V[t][ix]=X.reduce((s,x,i)=>s+D[z][i]*(k===0?idle*x+keep:t===k?x+w:Math.max(idle*x+keep,x+w)),0);
   }
   function score(pol){
    let m=new Float64Array(idx);m[code(start,B,0)]=1;let want=0,refresh=0;
    for(let h=T;h>0;h--){
     const next=new Float64Array(idx);
     for(let k=0;k<=Math.min(h,B);k++)for(let c=0;c<=dur;c++)for(let z=0;z<2;z++){
      const cur=m[code(z,k,c)];if(!cur)continue;
      for(let o=0;o<3;o++){
       const a=Boolean(k&&(k===h||pol(h,k,c,z,X[o]))),w=cur*D[z][o];
       want+=w*X[o]*(a?1:c?eff:0);
       if(a&&c)refresh+=w;
       for(let j=0;j<2;j++)next[code(j,k-Number(a),a?dur:Math.max(0,c-1))]+=w*tr[z][j];
      }
     }m=next;
    }
    eq(m.reduce((s,x)=>s+x,0),1);for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let c=0;c<=dur;c++)if(m[code(z,k,c)]>1e-10)throw Error("budget");
    return {want,refresh};
   }
   const time=(step)=>score((h,k,c,z,x)=>{
    const e=Math.max(k+1,Math.min(T,Math.ceil(h/step)*step));
    return x*(c?1-eff:1)>=U[e][code(z,k,c)]-1e-12;
   });
   const E=time(1);eq(E.want,V[T][code(start,B,0)]);
   if(!dur)eq(E.want,original.exact);
   const coarse=[5,10,20].map(time);
   const fixed=[];
   for(const a of X)for(const b of X)for(const active of [0,1,dur]){
    fixed.push(score((h,k,c,z,x)=>c<=active&&x>=(z?b:a)).want);
   }
   const staticBest=Math.max(...fixed), gap=E.want-Math.max(staticBest,...coarse.map(x=>x.want));
   if(gap< -1e-8)throw Error("bound");
   out.push({persist,high,low,spread,start,dur,eff,exact:E.want,refresh:E.refresh,coarse,staticBest,
     staticGap:E.want-staticBest,gap,downtime:.05});
  }
 }
 const category=[0,2,5].map(d=>{const a=out.filter(x=>x.dur===d);return {d,n:a.length,max:a.reduce((u,v)=>u.gap>=v.gap?u:v),
  staticHits:a.filter(x=>x.staticGap>=1-1e-9).length,anyHits:a.filter(x=>x.gap>=1-1e-9).length,maxRefresh:Math.max(...a.map(x=>x.refresh))};});
 return {out,summary:{n:out.length,checks,category}};
}
const rows=JSON.parse(readFileSync(new URL('../Q200-LONG-HORIZON-ALLOCATION/results.json',import.meta.url),'utf8'));const out=JSON.stringify(run(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
