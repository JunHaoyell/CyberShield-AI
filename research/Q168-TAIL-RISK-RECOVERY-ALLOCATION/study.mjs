import {readFileSync,writeFileSync} from "node:fs";
function run(o,arch){
 const ok=(x,m)=>{if(!x)throw Error(m)},R=n=>Array.from({length:n},(_,i)=>i);
 ok(o.rows===729&&arch.length===729,"continuity");
 const P=[[1,2,2,4,6,8],[8,6,4,2,2,1],[2,6,1,8,2,5],[5,3,7,1,4,4],[4,4,4,4,4,4],[1,1,1,7,7,7]], H=[[8,7,6,4,3,2],[2,3,4,6,7,8],[7,3,8,2,5,4],[3,8,2,7,4,5],[4,4,4,4,4,4],[9,8,1,2,3,4]];
 const rows=[], scale=1e6, masks=R(7).map(t=>R(3).map(b=>R(64).filter(x=>(x>>t<<t)===x&&x.toString(2).replaceAll("0","").length<=b)));
 for(const p of P)for(const h of H)for(const repair of [0,1,2]){
  const mx=h.reduce((s,v)=>s+v,0), etas=R(mx+1), L=(t,a)=>!a?h[t]:repair===0?0:repair===1?Math.floor(h[t]/2):Math.max(0,h[t]-3);
  function hist(policy,t=0,b=2){
   const out=etas.map(()=>0);
   function dfs(i,s,k,w){
    if(i===6){ok(3+(2-k)+k===5,"capacity");out[s]+=w;return;}
    const a=policy(i,s,k);ok(a===0||(a===1&&k>0),"repair cap");
    dfs(i+1,s,k-a,w*(10-p[i]));dfs(i+1,s+L(i,a),k-a,w*p[i]);
   } dfs(t,0,b,1);
   ok(out.reduce((s,x)=>s+x,0)===10**(6-t),"probability");return out;
  }
  const stop=(o,v)=>o.reduce((s,x,i)=>s+x*Math.max(0,i-v),0), E=o=>o.reduce((s,w,i)=>s+w*i,0);
  const pre=R(6).map(t=>new Map(masks[t][2].map(a=>[a,hist(i=>a>>i&1,t)])));
  const fixed=masks[0][2].map(a=>({out:pre[0].get(a),mask:a}));
  const trails=etas.map(eta=>{
   const cache=new Map();
   function dp(t,s,b){
    if(t===6)return [Math.max(s-eta,0),0];
    const k=(t*(mx+1)+s)*3+b;if(cache.has(k))return cache.get(k);
    let best=[Infinity,0];for(let a=0;a<=Number(b>0);a++){
     const v=(10-p[t])*dp(t+1,s,b-a)[0]+p[t]*dp(t+1,s+L(t,a),b-a)[0];if(v<best[0])best=[v,a];
    }cache.set(k,best);return best;
   }
   const opt=hist((t,s,b)=>dp(t,s,b)[1]);
   const short=hist((t,s,b)=>{
    let best=Infinity,chosen=0;for(const a of masks[t][b]){
     const v=stop(pre[t].get(a),eta-s);if(v<best){best=v;chosen=a;}
    }return chosen>>t&1;
   });
   ok(stop(opt,eta)===dp(0,0,2)[0]&&stop(opt,eta)<=stop(short,eta)&&stop(short,eta)<=Math.min(...fixed.map(z=>stop(z.out,eta))),"fixed threshold audit");
   return {eta,opt,short};
  });
  for(const a of [8,9]){
   const D=scale*(10-a);
   const risk=o=>Math.min(...etas.map(eta=>D*eta+10*stop(o,eta)));
   const min=l=>l.map(r=>({...r,cv:risk(r.out),mean:E(r.out)/scale})).reduce((x,y)=>x.cv<=y.cv?x:y);
   const exact=min(trails.map(r=>({out:r.opt,eta:r.eta}))), roll=min(trails.map(r=>({out:r.short,eta:r.eta}))), stat=min(fixed);
   const em=Math.min(...fixed.map(r=>E(r.out))), mean=min(fixed.filter(r=>E(r.out)===em));
   ok(exact.cv===Math.min(...trails.map(r=>D*r.eta+10*stop(r.opt,r.eta)))&&exact.cv<=roll.cv&&roll.cv<=stat.cv&&stat.cv<=mean.cv,"CVaR order");
   rows.push({p,h,repair,a,exact,roll,stat,mean,D,dt:5});
  }
 }
 const comp=Object.fromEntries(["roll","stat","mean"].map(k=>[k,{max:Math.max(...rows.map(r=>(r[k].cv-r.exact.cv)/r.D)),at1:rows.filter(r=>r[k].cv-r.exact.cv>=r.D).length,ties:rows.filter(r=>r[k].cv===r.exact.cv).length}]));
 return {rows,summary:{fixtures:rows.length,comp,maxMeanPenalty:Math.max(...rows.map(r=>r.exact.mean-r.mean.mean)),formal:0,training:0}};
}
const read=f=>JSON.parse(readFileSync(new URL("../Q167-CALIBRATION-POSTERIOR-DECISIONS/"+f,import.meta.url),"utf8"));
const o=read("summary.json"),r=read("results.json"),a=run(o,r),b=run(o,r);
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
