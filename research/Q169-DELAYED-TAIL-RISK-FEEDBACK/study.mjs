import {readFileSync,writeFileSync} from "node:fs";
function run(input){
 const ok=(x,m)=>{if(!x)throw Error(m)},R=n=>Array.from({length:n},(_,i)=>i), masks=R(7).map(t=>R(3).map(b=>R(64).filter(x=>(x>>t<<t)===x&&x.toString(2).replaceAll("0","").length<=b)));
 ok(input.length===216,"input rows");const rows=[];
 for(let ix=0;ix<input.length;ix+=2){
  const f=input[ix], {p,h,repair}=f, H=h.reduce((s,v)=>s+v,0), values=R(H+1);
  const L=(i,a)=>!a?h[i]:repair===0?0:repair===1?Math.floor(h[i]/2):Math.max(0,h[i]-3);
  const grid=R(64).map(mask=>({mask,w:p.reduce((v,g,i)=>v*(mask>>i&1?g:10-g),1)}));
  function replay(fn){
   const hist=values.map(()=>0);
   for(const {mask,w} of grid){let s=0,b=2,u=0;
    for(let i=0;i<6;i++){
     const a=fn(i,s,b,u);ok(a===0||a===1&&b>0,"repair cap");
     if(i)s+=(mask>>(i-1)&1)*L(i-1,u);
     u=a;b-=a;
    }s+=(mask>>5&1)*L(5,u);ok(3+(2-b)+b===5,"cap accounting");hist[s]+=w;
   }
   ok(hist.reduce((a,b)=>a+b,0)===1e6,"mass");return hist;
  }
  const tail=(hist,t)=>hist.reduce((z,w,i)=>z+w*Math.max(0,i-t),0);
  const fixed=masks[0][2].map(mask=>replay(t=>mask>>t&1));
  const seq=R(6).map(t=>new Map(masks[t][2].map(m=>{
   const o=values.map(()=>0);for(const {mask,w} of grid){let s=0;for(let i=t;i<6;i++)s+=(mask>>i&1)*L(i,m>>i&1);o[s]+=w;}return [m,o];
  })));
  const cand=values.map(eta=>{
   const memo=new Map(), rc=new Map();
   function dp(t,s,b,u){
    if(t===6)return [(10-p[5])*Math.max(0,s-eta)+p[5]*Math.max(0,s+L(5,u)-eta),0];
    const key=[t,s,b,u].join(",");if(memo.has(key))return memo.get(key);
    let best=[Infinity,0];
    for(let a=0;a<=Number(b>0);a++){
     const x=t?(10-p[t-1])*dp(t+1,s,b-a,a)[0]+p[t-1]*dp(t+1,s+L(t-1,u),b-a,a)[0]:dp(1,s,b-a,a)[0];
     if(x<best[0])best=[x,a];
    }memo.set(key,best);return best;
   }
   function roll(t,s,b,u){
    const key=[t,s,b,u].join(",");if(rc.has(key))return rc.get(key);
    let best=Infinity, action=0;
    for(const m of masks[t][b]){
     const hist=seq[t].get(m), base=tail(hist,eta-s);
     const v=t?(10-p[t-1])*base+p[t-1]*tail(hist,eta-s-L(t-1,u)):base;
     if(v<best){best=v;action=m>>t&1;}
    }rc.set(key,action);return action;
   }
   const exact=replay((...args)=>dp(...args)[1]),rolling=replay(roll);
   ok(tail(exact,eta)===dp(0,0,2,0)[0]&&tail(exact,eta)<=tail(rolling,eta)&&tail(rolling,eta)<=Math.min(...fixed.map(h=>tail(h,eta))),"replay and policy improvement");
   return {eta,exact,rolling};
  });
  for(let j=0;j<2;j++){
   const prev=input[ix+j],a=prev.a,D=prev.D,v=(q,eta)=>D*eta+10*tail(q,eta);
   ok(JSON.stringify([p,h,repair])===JSON.stringify([prev.p,prev.h,prev.repair]),"paired archive order");
   const best=q=>q.map(hist=>({hist,cv:Math.min(...values.map(eta=>v(hist,eta)))})).reduce((x,y)=>x.cv<=y.cv?x:y);
   const exact=best(cand.map(r=>r.exact)), rolling=best(cand.map(r=>r.rolling)), blind=best(fixed);
   ok(blind.cv===prev.stat.cv&&prev.exact.cv<=exact.cv&&exact.cv<=rolling.cv&&rolling.cv<=blind.cv,"information order");
   rows.push({p,h,repair,a,D,immediate:prev.exact.cv,exact,rolling,blind:blind.cv,dt:5});
  }
 }
 const metrics=fn=>{const d=rows.map(r=>fn(r)/r.D);return {max:Math.max(...d),at1:d.filter(x=>x>=1).length,ties:d.filter(x=>x===0).length}};
 return {rows,summary:{fixtures:rows.length,delayCost:metrics(r=>r.exact.cv-r.immediate),rollingGap:metrics(r=>r.rolling.cv-r.exact.cv),remainingFeedbackValue:metrics(r=>r.blind-r.exact.cv),training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q168-TAIL-RISK-RECOVERY-ALLOCATION/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
