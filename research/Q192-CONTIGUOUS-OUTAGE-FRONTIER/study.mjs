import {writeFileSync} from 'node:fs';
function study(){
 const N=12, pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;};
 const run=x=>{let a=0,b=0;for(let t=0;t<N;t++){a=x&(1<<t)?a+1:0;b=Math.max(a,b);}return b;};
 const bit=(x,i)=>Boolean(x&(1<<i));
 const outage=[0,1,3,7,15,0b100010001,0b10101,0b1100011];
 const out=[];let checks=0,evaluated=0;
 function eq(a,b){if(a!==b)throw Error(`${a} != ${b}`);checks++;}
 for(const ext of outage)for(const blocked of [0,0b101001010101,0b111111110000])
 for(const center of [2,5,8,10])for(const width of [1,2,4])for(const spike of [2,5,9]){
  const w=Array.from({length:N},(_,i)=>1+(Math.abs(i-center)<=width?spike:0)+((i+center)%3===0?2:0));
  const hist=Array.from({length:6},()=>({count:0,best:null}));
  let groupCount=0;
  for(let mask=0;mask<1<<N;mask++){
   if(pop(mask)!==5||(mask&ext)!==ext||(mask&blocked&~ext))continue;
   let score=0;for(let i=0;i<N;i++)if(bit(mask&~ext,i))score+=w[i];
   const h=hist[run(mask)];h.count++;groupCount++;evaluated++;
   if(h.best==null||score>h.best)h.best=score;
  }
  function dp(cap){
   const M=new Map();
   function rec(t,k,c){
    if(t===N)return k===5?[1,0]:[0,null];
    if(k>5)return [0,null];
    const key=[t,k,c].join(",");
    if(!M.has(key)){
     const allowed=bit(ext,t)?[1]:bit(blocked,t)?[0]:[0,1];
     let n=0,best=null;
     for(const a of allowed){
      if(a&&c===cap)continue;
      const [count,r]=rec(t+1,k+a,a?c+1:0);n+=count;
      if(count){const v=r+(a&&!bit(ext,t)?w[t]:0);if(best==null||v>best)best=v;}
     }
     M.set(key,[n,best]);
    }return M.get(key);
   }return rec(0,0,0);
  }
  const limits=[];
  for(let cap=1;cap<=5;cap++){
   const [count,best]=dp(cap), app=hist.slice(0,cap+1), eligible=app.filter(x=>x.best!==null);
   eq(count,app.reduce((s,x)=>s+x.count,0));
   eq(best,eligible.length?Math.max(...eligible.map(x=>x.best)):null);
   limits.push({cap,count,best,risk:best===null?null:w.reduce((s,x)=>s+x,0)-best});
  }
  eq(limits[4].count,groupCount);
  out.push({ext,blocked,center,width,spike,w,limits,downtimeIfFeasible:.05});
 }
 return {out,summary:{count:out.length,evaluated,checks,cap:[1,2,3,4,5].map((c,i)=>{
  const a=out.filter(x=>x.limits[i].count>0), extInfeasible=out.filter(x=>x.limits[4].count>0&&run(x.ext)>c).length;
  const gaps=a.map(x=>x.limits[i].risk-x.limits[4].risk);
  return {cap:c,feasible:a.length,extInfeasible,max:gaps.length?Math.max(...gaps):null,nonzero:gaps.filter(x=>x>0).length, scheduleCount:a.reduce((s,x)=>s+x.limits[i].count,0)};
 })}};
}
const out=JSON.stringify(study())+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
