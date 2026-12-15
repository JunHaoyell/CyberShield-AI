import {writeFileSync} from "node:fs";
function run(){
 const rows=[];let checked=0,paths=0;
 const eq=(a,b,l)=>{if(a!==b)throw Error(l+` ${a} ${b}`)};
 const H=7,B=2,scale=Array.from({length:H+1},(_,i)=>10**(H-i));
 const shapes=[[2,2,2,2,2,2,2],[1,1,2,3,6,8,9],[9,8,6,3,2,1,1],[8,1,8,1,8,1,8]];
 for(const [profile,heat] of shapes.entries())for(const persist of [5,7,9])for(const base of [1,3,5])for(const delta of [-4,-2,0,2,4])for(const repair of [1,3,5]){
  const p=(s,u)=>Math.max(0,Math.min(10,(s?persist:base)+u*delta));
  const cost=(t,s,u)=>(1+s*heat[t])-u*Math.min(1+s*heat[t],repair);
  const E=(t,s,u,g)=>{const j=p(s,u);return (10-j)*g(t+1,0)+j*g(t+1,1);};
  function dyn(k){
   const mem=new Map();
   function v(t,s,b){
    if(t===H)return [0,0];
    const id=[t,s,b].join();if(mem.has(id))return mem.get(id);
    const g=u=>cost(t,s,u)*scale[t]+E(t,s,u,(x,y)=>v(x,y,b-u)[0]);
    const x=g(0), y=b?g(1):Infinity;
    const ans=y<x?[y,1]:[x,0];mem.set(id,ans);return ans;
   }return v;
  }
  const exact=dyn();
  function lossSchedule(t,s,mask){
   if(t===H)return 0;
   const u=mask&1;
   return cost(t,s,u)*scale[t]+E(t,s,u,(x,y)=>lossSchedule(x,y,mask>>1));
  }
  const count=m=>{let n=0;while(m){n++;m&=m-1;}return n;};
  const continuation=new Map();
  function fixed(t,s,b){
   const id=[t,s,b].join();if(continuation.has(id))return continuation.get(id);
   let v=Infinity;
   for(let mask=0;mask<2**(H-t);mask++)if(count(mask)<=b)v=Math.min(v,lossSchedule(t,s,mask));
   continuation.set(id,v);return v;
  }
  const look=(t,s,b,n,tail)=>{
   if(t===H)return [0,0];
   if(n===0)return [tail(t,s,b),0];
   function g(u){return cost(t,s,u)*scale[t]+E(t,s,u,(x,y)=>look(x,y,b-u,n-1,tail)[0]);}
   const a=g(0),z=b?g(1):Infinity;
   return z<a?[z,1]:[a,0];
  };
  const baseline2=(t,s,b)=>look(t,s,b,2,(i,z)=>lossSchedule(i,z,0))[1];
  const rollout1=(t,s,b)=>look(t,s,b,1,fixed)[1];
  const rollout2=(t,s,b)=>look(t,s,b,2,fixed)[1];
  function evaluate(policy){
   let value=0,wSum=0,dSum=0,amax=0;
   for(let tape=0;tape<2**H;tape++){
    let w=1,s=0,b=B,loss=0;
    for(let t=0;t<H;t++){
     const u=policy(t,s,b);if(u>b)throw Error("capacity");
     const y=(tape>>t)&1, j=p(s,u);
     w*=y?j:10-j;
     loss+=cost(t,s,u);b-=u;s=y;
    }
    // B-b useful operations plus b reserved idle maintenance slots.
    eq(3+(B-b)+b,5,"cap");wSum+=w;value+=w*loss;dSum+=w*(B-b);amax=Math.max(amax,B-b);paths++;
   }
   eq(wSum,scale[0],"probability");
   return [value,dSum/scale[0],amax];
  }
  const e=evaluate((t,s,b)=>exact(t,s,b)[1]);eq(e[0],exact(0,0,B)[0],"Bellman vs on-policy path enumeration");checked++;
  const b=evaluate(baseline2), w=evaluate(rollout1),v=evaluate(rollout2);
  if(Math.min(b[0],w[0],v[0])<e[0])throw Error("approx policy beats optimal");
  rows.push({profile,persist,base,delta,repair,exact:e[0]/scale[0],passive2Gap:(b[0]-e[0])/scale[0],rollout1Gap:(w[0]-e[0])/scale[0],rollout2Gap:(v[0]-e[0])/scale[0],exactActive:e[1],rollout2Active:v[1],rollout2First:rollout2(0,0,B),exactFirst:exact(0,0,B)[1]});
 }
 const maximum=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a);
 return {summary:{fixtures:rows.length,checked,paths,comparators:Object.fromEntries(["passive2Gap","rollout1Gap","rollout2Gap"].map(k=>[k,{max:maximum(k)[k],ge1:rows.filter(r=>r[k]>=1).length}])),worstStrong:maximum("rollout2Gap"),fixed5:true},rows};
}
const out=JSON.stringify(run())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
