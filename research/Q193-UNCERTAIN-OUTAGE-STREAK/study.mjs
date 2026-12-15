import {readFileSync,writeFileSync} from 'node:fs';
function study(src){
 const H=12,bit=(x,i)=>(x>>i)&1;
 const pop=x=>{let k=0;while(x){x&=x-1;k++;}return k;};
 const long=x=>{let r=0,k=0;for(let i=0;i<H;i++){k=bit(x,i)?k+1:0;r=Math.max(r,k);}return r;};
 const weights=src.filter(x=>x.ext===0&&x.blocked===0&&x.spike!==2&&x.width!==4);
 const pairs=[[0,6],[0,24],[4,6],[24,0b100010],[1,25],[3,7],[0b100010001,0b100010011],[0b1100011,0b10101]];
 let checks=0,violations=0,skipped=0;
 const out=[];
 for(const ex of pairs)for(const {w,center,width,spike} of weights)for(const cap of [1,2]){
  const enough=cap0=>ex.every(e=>pop(e)<=5&&long(e)<=cap0);
  if(!enough(cap)){skipped++;continue;}
  function safe(t,k,c,S,C){
   for(let j=0;j<2;j++)if(bit(S,j)){
    let b=k,r=c;
    for(let u=t;u<H;u++){
     const d=bit(ex[j],u);b+=d;r=d?r+1:0;
     if(b>5||r>C)return false;
    }
   }return true;
  }
  function opt(C){
   const memo=new Map();
   function best(t,k,c,S,h){
    if(!h||t===H)return [0,0,0];
    const key=[t,k,c,S,h].join(",");
    if(!memo.has(key)){
     let normal=0,down=0;
     for(let j=0;j<2;j++)if(bit(S,j)){if(bit(ex[j],t))down|=1<<j;else normal|=1<<j;}
     let v=0,a=0;
     if(down)v+=pop(down)/pop(S)*best(t+1,k+1,c+1,down,h-1)[0];
     if(normal){
      const idle=best(t+1,k,0,normal,h-1)[0];
      const work=(k<5&&c<C&&safe(t+1,k+1,c+1,normal,C))?w[t]+best(t+1,k+1,c+1,normal,h-1)[0]:-Infinity;
      a=work>idle+1e-9?1:0;v+=pop(normal)/pop(S)*Math.max(idle,work);
     }
     memo.set(key,[v,a,normal]);
    }return memo.get(key);
   }
   const policy=h=>ex.map((e,j)=>{
    let S=3,k=0,c=0,mask=0,r=0;
    for(let t=0;t<H;t++){
     const d=bit(e,t),a=d?0:best(t,k,c,S,Math.min(h,H-t))[1];let T=0;
     for(let u=0;u<2;u++)if(bit(S,u)&&bit(ex[u],t)===d)T|=1<<u;
     S=T;if(d||a){k++;c++;mask|=1<<t;}else c=0;if(a)r+=w[t];
    }
    if(pop(mask)>5||long(mask)>C)throw Error("bound");
    return {mask,r};
   });
   return {value:best(0,0,0,3,H)[0],policy};
  }
  const combined=opt(cap), x=combined.policy(H), exact=(x[0].r+x[1].r)/2;
  if(exact!==combined.value)throw Error("score");checks++;
  // Independently enumerate full maintenance sets per world; matching prefixes implement nonanticipation.
  let t0=0;while(bit(ex[0],t0)===bit(ex[1],t0)&&t0<H)t0++;
  const pref=(1<<t0)-1;
  const m=ex.map(e=>{
   const best=new Map();for(let k=0;k<1<<H;k++){
    if(k&e||pop(k|e)>5||long(k|e)>cap)continue;
    let v=0;for(let t=0;t<H;t++)if(bit(k,t))v+=w[t];
    const key=k&pref;best.set(key,Math.max(v,best.get(key)??-Infinity));
   }return best;
  });
  let enumerated=-Infinity;
  for(const [k,v] of m[0])if(m[1].has(k))enumerated=Math.max(enumerated,(v+m[1].get(k))/2);
  if(enumerated!==exact)throw Error("nonanticipation check");checks++;
  const roll=[1,2,4,8].map(h=>combined.policy(h).reduce((s,x)=>s+x.r/2,0));
  const loose=opt(5).policy(H),hit=loose.filter(x=>long(x.mask)>cap).length;
  violations+=hit;out.push({ex,center,width,spike,cap,t0,exact,roll,paths:x,totalOnly:loose,hit,gap:exact-Math.max(...roll)});
 }
 return {out,summary:{feasible:out.length,skipped,checks,violations,affected:out.filter(x=>x.hit).length,max:out.reduce((a,b)=>a.gap>=b.gap?a:b),above:out.filter(x=>x.gap>=1).length}};
}
function refine(R){
 const H=12,b=(m,t)=>(m>>t)&1;let count=0,checks=0;
 for(const row of R.out){
  const {ex,cap,exact,center,width,spike}=row;
  const w=Array.from({length:H},(_,i)=>1+(Math.abs(i-center)<=width?spike:0)+((i+center)%3===0?2:0));
  function safe(t,S,k,c){for(const e of S){let K=k,C=c;for(let j=t;j<H;j++){let d=b(e,j);K+=d;C=d?C+1:0;if(K>5||C>cap)return false;}}return true;}
  let v=-Infinity, winner=0;
  for(let mask=0;mask<1<<H;mask++){
   let score=0;
   for(const e of ex){
    let S=ex,k=0,c=0;
    for(let t=0;t<H;t++){
     const d=b(e,t);S=S.filter(x=>b(x,t)===d);
     const a=!d&&b(mask,t)&&k<5&&c<cap&&safe(t+1,S,k+1,c+1);
     if(a)score+=w[t]/2;
     if(a||d){k++;c++;}else c=0;
     if(k>5||c>cap)throw Error("static disobeyed constraint");
    }
   }count++;
   if(score>v){v=score;winner=mask;}
  }
  if(v>exact)throw Error("optimal bound");
  checks++;row.fixed=v;row.fixedMask=winner;row.strongGap=exact-Math.max(v,...row.roll);
 }
 R.refinement={count,checks,max:R.out.reduce((a,b)=>a.strongGap>=b.strongGap?a:b),above:R.out.filter(x=>x.strongGap>=1).length};
 return R;
}
const rows=Array.from({length:6},(_,i)=>JSON.parse(readFileSync(new URL('../Q192-CONTIGUOUS-OUTAGE-FRONTIER/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();
const out=JSON.stringify(refine(study(rows)))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
