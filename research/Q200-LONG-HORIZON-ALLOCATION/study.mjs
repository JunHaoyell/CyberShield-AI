import {writeFileSync} from 'node:fs';
function run(){
 const T=100,B=5,out=[];let checks=0,monotone=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(`${a} ${b}`);checks++;};
 for(const persist of [.5,.75,.95])for(const high of [.08,.2,.4])for(const low of [.01,.04,.08])
 for(const spread of [1,3,6])for(const start of [0,1]){
  const tr=[[persist,1-persist],[1-persist,persist]], chance=[low,high], values=[0,1,spread+1];
  const D=[chance.map(p=>[.55-p/2,.45-p/2,p]),chance.map(p=>[.55-p/2,.45-p/2,p])][0];
  const V=Array.from({length:T+1},()=>Array.from({length:B+1},()=>[0,0]));
  const U=Array.from({length:T+1},()=>Array.from({length:B+1},()=>[0,0]));
  for(let h=1;h<=T;h++)for(let k=1;k<=Math.min(B,h);k++)for(let z=0;z<2;z++){
   const expected=n=>tr[z].reduce((q,p,j)=>q+p*V[h-1][n][j],0);
   const accept=expected(k-1),pass=k<h?expected(k):null;
   U[h][k][z]=pass===null?null:pass-accept;
   V[h][k][z]=values.reduce((s,x,i)=>s+D[z][i]*(pass===null?x+accept:Math.max(pass,x+accept)),0);
  }
  function score(policy){
   let mass=new Map([[start*6+B,1]]),gain=0,forced=0;
   for(let h=T;h>0;h--){
    const next=new Map();
    for(const [s,m] of mass){
     const z=Math.floor(s/6),k=s%6;
     for(let o=0;o<3;o++){
      const prob=m*D[z][o],a=k&&(k===h||policy(h,k,z,values[o]))?1:0;
      if(a){gain+=prob*values[o];if(k===h)forced+=prob;}
      for(let j=0;j<2;j++){const key=j*6+k-a;next.set(key,(next.get(key)??0)+prob*tr[z][j]);}
     }
    }mass=next;
   }
   eq([...mass.values()].reduce((s,x)=>s+x,0),1);
   if([...mass.keys()].some(k=>k%6!==0))throw Error("budget");
   return {gain,forced};
  }
  let base=score((h,k,z,x)=>x>=U[h][k][z]-1e-12);eq(base.gain,V[T][B][start]);
  const comp=[2,5,10,20].map(step=>score((h,k,z,x)=>{
   const H=Math.max(k+1,Math.min(T,Math.ceil(h/step)*step));
   return x>=U[H][k][z]-1e-12;
  }));
  const staticValues=[];
  for(const a of values)for(const b of values) staticValues.push(score((h,k,z,x)=>x>=(z===0?a:b)).gain);
  for(let h=2;h<=T;h++)for(let k=2;k<=Math.min(h-1,B);k++)for(let z=0;z<2;z++){
   if(U[h][k][z]>U[h][k-1][z]+1e-8)throw Error("marginal nonmonotonic");
   monotone++;
  }
  const staticBest=Math.max(...staticValues),gap=base.gain-Math.max(staticBest,...comp.slice(1).map(x=>x.gain));
  if(gap< -1e-8)throw Error("comparator higher");
  out.push({persist,high,low,spread,start,exact:base.gain,forced:base.forced,
   comp,staticValues,staticBest,gap,staticGap:base.gain-staticBest,downtime:.05});
 }
 const peak=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,monotone,maxStrong:peak("gap"),maxStatic:peak("staticGap"),
  hits:out.filter(x=>x.gap>=1-1e-9).length,staticHits:out.filter(x=>x.staticGap>=1-1e-9).length}};
}
const out=JSON.stringify(run())+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
