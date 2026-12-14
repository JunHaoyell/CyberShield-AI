import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0);
const windows=[[0,8,17,24,30,37,65,86],[0,4,8,14,43,48,53,84]],rg=[.25,.50,.75],stay=[0,.4,.8];
function study(prev){
 A(prev.n===432,"Q104 continuity");
 const rows=[];
 for(const times of windows)for(const p of rg)for(const s of stay)for(const spread of [2,5,9])for(const order of [[1,2,1,2,1,2,1,2],[2,2,1,1,2,1,2,1]])for(const local of [1,2]){
  const E=(v)=>p+s*(v-p),gain=(i,v)=>order[i]+spread*v;
  const legal=(i,m,cap)=>{
   let c=0,rec=0;for(let j=0;j<i;j++)if(m&(1<<j)){c++;if(times[i]-times[j]<20)rec++;}
   return c<5&&rec<cap;
  };
  function exact(cap){
   const M=new Map;
   function f(i,m,v){
    if(i===8)return [0,0];const key=(i*256+m)*2+v;
    if(M.has(key))return M.get(key);
    const a=next(i,m,v,0),b=legal(i,m,cap)?next(i,m,v,1):-Infinity;
    const x=b>a+1e-12?[b,1]:[a,0];M.set(key,x);return x;
   }
   function next(i,m,v,a){const n=m|(a<<i),z=E(v);return a*gain(i,v)+z*f(i+1,n,1)[0]+(1-z)*f(i+1,n,0)[0];}
   return {value:(1-p)*f(0,0,0)[0]+p*f(0,0,1)[0],policy:(i,m,v)=>f(i,m,v)[1]};
  }
  function mean(i,m,v){
   if(!legal(i,m,local))return 0;const M=new Map;
   function rest(j,h){
    if(j===8)return 0;
    const key=j*256+h;if(M.has(key))return M.get(key);
    const a=rest(j+1,h),b=legal(j,h,local)?gain(j,p+(v-p)*s**(j-i))+rest(j+1,h|(1<<j)):-Infinity;
    const x=Math.max(a,b);M.set(key,x);return x;
   }
   return Number(gain(i,v)+rest(i+1,m|(1<<i))>rest(i+1,m)+1e-12);
  }
  const pol=[exact(local),{policy:mean},{policy:(i,m)=>Number(legal(i,m,local))},exact(8)];
  const results=pol.map(()=>({gain:0,spent:0,viol:0}));let mass=0;
  for(let x=0;x<256;x++){
   const v=Array.from({length:8},(_,i)=>(x>>i)&1);
   const prob=v.reduce((z,j,i)=>{const pi=i?E(v[i-1]):p;return z*(j?pi:1-pi);},1);mass+=prob;
   pol.forEach(({policy},k)=>{
    let m=0,g=0,c=0,bad=false;
    v.forEach((j,i)=>{if(policy(i,m,j)){if(!legal(i,m,local))bad=true;A(legal(i,m,8),"5 percent cap");m|=1<<i;c++;g+=gain(i,j);}});
    if(k<3)A(!bad,"sliding local cap");
    results[k].gain+=prob*g;results[k].spent+=prob*c;results[k].viol+=prob*Number(bad);
   });
  }
  A(Math.abs(mass-1)<1e-10&&Math.abs(results[0].gain-pol[0].value)<1e-9&&Math.abs(results[3].gain-pol[3].value)<1e-9,"forward replay and normalization");
  const [ex,rolling,first,total]=results;A(ex.gain+1e-9>=rolling.gain&&ex.gain+1e-9>=first.gain,"optimal order");
  rows.push({times,p,s,spread,order,local,ex,rolling,first,total,rollGap:ex.gain-rolling.gain,firstGap:ex.gain-first.gain,availabilityCost:total.gain-ex.gain,matched:Math.abs(ex.spent-rolling.spent)<=.20+1e-10});
 }
 const max=(x,k)=>x.reduce((a,b)=>b[k]>a[k]?b:a);
 const m=rows.filter(x=>x.matched);
 return {rows,summary:{n:rows.length,matched:m.length,matchAt1:m.filter(x=>x.rollGap>=1).length,at1:rows.filter(x=>x.rollGap>=1).length,maxRoll:max(rows,"rollGap"),maxMatched:max(m,"rollGap"),maxCost:max(rows,"availabilityCost"),violModels:rows.filter(x=>x.total.viol>1e-9).length,training:0,formal:0}};
}

const a=study(JSON.parse(readFileSync(new URL("../Q104-PLANNING-TIMING/summary.json",import.meta.url),"utf8")));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
