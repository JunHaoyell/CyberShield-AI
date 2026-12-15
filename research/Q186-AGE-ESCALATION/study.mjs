import {writeFileSync} from 'node:fs';
function study(){
 const H=5, weights=[[1,1,1,1,1],[1,1,3,3,1],[3,1,1,1,3],[1,3,1,3,1]];
 let tests=0;const rows=[];
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);tests++;};
 for(const p of [.45,.7,.95])for(const q of [.45,.7,.95])for(const shape of [1,2,3])
 for(const ratio of [.6,1,1.6])for(const demand of [0,1,2,3])for(const start of [[0,0],[2,0],[0,2]]){
  const W=weights[demand],L=(s,t)=>4*(W[t]*(s[0]/6)**shape+ratio*W[H-1-t]*(s[1]/6)**shape);
  const model=(s,a,ok)=>[0,1].map(i=>i===a&&ok?0:s[i]+1);
  const prob=[p,q], memo=new Map();
  function choose(s,t,h){
   if(!h)return [0,0];
   const key=[...s,t,h].join(",");
   if(!memo.has(key)){
    const v=[0,1].map(a=>[false,true].reduce((z,ok)=>{
     const u=model(s,a,ok);return z+(ok?prob[a]:1-prob[a])*(L(u,t)+choose(u,t+1,h-1)[0]);
    },0));
    memo.set(key,v[0]<=v[1]+1e-12?[v[0],0]:[v[1],1]);
   }
   return memo.get(key);
  }
  function evalPolicy(policy){
   let probSum=0,value=0;
   for(let path=0;path<2**H;path++){
    let s=start, mass=1,c=0;
    for(let t=0;t<H;t++){
     const a=policy(s,t),ok=Boolean(path&(1<<t));
     if(a!==0&&a!==1)throw Error("illegal");
     mass*=ok?prob[a]:1-prob[a];s=model(s,a,ok);c+=L(s,t);
    }
    probSum+=mass;value+=mass*c;
   }
   eq(probSum,1);return value;
  }
  const optimal=evalPolicy((s,t)=>choose(s,t,H-t)[1]);eq(optimal,choose(start,0,H)[0]);
  const rolling=[1,2,3,4].map(h=>evalPolicy((s,t)=>choose(s,t,Math.min(H-t,h))[1]));
  const open=Array.from({length:32},(_,i)=>evalPolicy((s,t)=>(i>>t)&1));
  const index=(s,t,span)=>[0,1].map(a=>{
   const x=model(s,a,false),y=model(s,a,true);let v=0;
   for(let k=t;k<H&&k<t+span;k++)v+=prob[a]*(L(x.map(u=>u+k-t),k)-L(y.map(u=>u+k-t),k));
   return v;
  });
  const indexes=[2,3,5].map(span=>evalPolicy((s,t)=>{const v=index(s,t,span);return v[0]>=v[1]-1e-12?0:1;}));
  const strong=Math.min(...open,...indexes,...rolling.slice(0,3));
  if(strong<optimal-1e-9||rolling[3]<optimal-1e-9)throw Error("optimal bound");
  rows.push({p,q,shape,ratio,demand,start,optimal,rolling,open,indexes,strong,gap:strong-optimal,gap4:rolling[3]-optimal,gapGreedy:rolling[0]-optimal,downtime:.05});
 }
 const max=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
 const profile=x=>Object.fromEntries(Object.entries(x).filter(([k])=>k!=="open"));
 return {rows,summary:{count:rows.length,tests,maxStrong:profile(max("gap")),maxGreedy:profile(max("gapGreedy")),max4:profile(max("gap4")),hits:rows.filter(x=>x.gap>=1-1e-9).length}};
}
const data=JSON.stringify(study())+'\n';if(process.argv[2])writeFileSync(process.argv[2],data);else console.log(data);
