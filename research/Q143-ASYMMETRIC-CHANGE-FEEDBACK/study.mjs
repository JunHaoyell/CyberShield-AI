import {readFileSync,writeFileSync} from "node:fs";
const insist=(ok,m)=>{if(!ok)throw new Error(m)}, H=5, eps=1e-9;
function solve({h,g,noise,pen,w}) {
 const s=(a,z)=>.5+(a===z?g:-g), o=(a,z)=>noise[a]+(1-2*noise[a])*s(a,z), tr=b=>b+(1-b)*h;
 const r=(t,b,a)=>w[t]*((1-b)*s(a,0)+b*s(a,1))-a*pen;
 function children(b,a){
   return [0,1].map(y=>{const l0=y?o(a,0):1-o(a,0),l1=y?o(a,1):1-o(a,1),m=(1-b)*l0+b*l1;
    const p=tr(b*l1/m); insist(m>0&&p>=-eps&&p<=1+eps,"posterior");return [m,p]});
 }
 function v(t,b,end,k){
   if(t===end)return [0,0];
   const vals=[0,1].map(a=>r(t,b,a)+(t+1===end?0:k===0?v(t+1,tr(b),end,0)[0]:children(b,a).reduce((u,[m,p])=>u+m*v(t+1,p,end,k-1)[0],0)));
   return vals[1]>vals[0]+1e-12?[vals[1],1]:[vals[0],0];
 }
 const methods={
   calendar:(t,b)=>v(t,1-(1-h)**t,t+1,0)[1],
   greedy:(t,b)=>v(t,b,t+1,0)[1],
   short:(t,b)=>v(t,b,Math.min(H,t+2),1)[1],
   tail:(t,b)=>v(t,b,H,1)[1],
   two:(t,b)=>v(t,b,H,2)[1],
   exact:(t,b)=>v(t,b,H,H-t-1)[1],
 };
 // Independent forward accounting: carry absolute hidden-state weights; no Bayesian child helper.
 function replay(policy) {
   let acc=0, total=0;
   const visit=(t,m0,m1)=>{
    const mass=m0+m1;
    if(t===H){total+=mass;return}
    const a=policy(t,m1/mass);
    insist(a===0||a===1,"nonunit action");
    acc+=m0*(w[t]*s(a,0)-a*pen)+m1*(w[t]*s(a,1)-a*pen);
    for (const y of [0,1]){
      const q0=m0*(y?o(a,0):1-o(a,0)),q1=m1*(y?o(a,1):1-o(a,1));
      visit(t+1,q0*(1-h),q1+q0*h);
    }
   };
   visit(0,1,0);insist(Math.abs(total-1)<eps,"mass");return acc;
 }
 const reward=Object.fromEntries(Object.entries(methods).map(([name,policy])=>[name,replay(policy)]));
 insist(Math.abs(reward.exact-v(0,0,H,4)[0])<eps,"backward vs forward");
 for(const x of Object.values(reward))insist(reward.exact+eps>=x,"dominance");
 if(noise[0]===noise[1])insist(Math.abs(reward.exact-reward.greedy)<eps,"symmetric");
 if(h===0||noise.every(n=>n===.5))insist(Math.abs(reward.exact-reward.calendar)<eps,"null");
 const best=Math.max(reward.greedy,reward.short,reward.tail,reward.two);
 return {risk:Object.fromEntries(Object.entries(reward).map(([k,x])=>[k,w.reduce((a,b)=>a+b,0)-x])),gapGreedy:reward.exact-reward.greedy,gapShort:reward.exact-reward.short,gapTail:reward.exact-reward.tail,gapTwo:reward.exact-reward.two,gapAll:reward.exact-best,downtimeTicks:5,clockTicks:100};
}
function run(old){
 insist(old.n===96&&Math.abs(old.maxOne)<eps,"continuity");
 const rows=[];
 for(const h of [0,.10,.25,.50])for(const g of [.15,.30])for(const noise of [[0,0],[.2,.2],[.5,.5],[0,.5],[.5,0],[.2,.5],[.5,.2]])for(const pen of [0,.5])for(const w of [[4,4,4,4,4],[2,2,3,6,6]]){
  const x={h,g,noise,pen,w};rows.push({...x,...solve(x)});
 }
 const by=rows.filter(x=>x.noise[0]!==x.noise[1]);
 const pick=k=>by.reduce((a,b)=>b[k]>a[k]?b:a);
 return {rows,summary:{total:rows.length,asym:by.length,sym:rows.length-by.length,results:Object.fromEntries(["gapGreedy","gapShort","gapTail","gapTwo","gapAll"].map(k=>[k,{max:pick(k)[k],at1:by.filter(r=>r[k]>=1).length}])),bestJoint:pick("gapAll"),violations:rows.filter(x=>x.downtimeTicks/x.clockTicks>.05).length,training:0,formal:0}};
}

function audit(rows,old){
 const eq=(a,b)=>Math.abs(a-b)<=1e-9, sym=rows.filter(x=>x.noise[0]===x.noise[1]), asym=rows.filter(x=>x.noise[0]!==x.noise[1]);
 if(sym.length!==old.length)throw Error("symmetric size");
 let max=0;
 for(let i=0;i<old.length;i++){const r=sym[i], p=old[i], total=r.w.reduce((a,b)=>a+b,0);
  if(r.h!==p.h||r.g!==p.g||r.noise[0]!==p.noise||r.pen!==p.pen||JSON.stringify(r.w)!==JSON.stringify(p.profile))throw Error("symmetric fixture");
  for(const [a,b] of [["exact","exact"],["greedy","roll"],["calendar","calendar"]]){
    const d=Math.abs(r.risk[a]-(total-p[b])); if(!eq(d,0))throw Error("symmetric cross-round value"); max=Math.max(d,max);
  }
 }
 return {crossRoundFixtures:sym.length,crossRoundRiskChecks:3*sym.length,maxCrossRoundAbsoluteDifference:max,twoVsExactMatches:asym.filter(r=>eq(r.gapTwo,0)).length,greedyStrictlyWorse:asym.filter(r=>r.gapGreedy>1e-9).length,worstGreedy:asym.reduce((a,b)=>a.gapGreedy>b.gapGreedy?a:b),worstTail:asym.reduce((a,b)=>a.gapTail>b.gapTail?a:b)};
}
const read=n=>JSON.parse(readFileSync(new URL("../Q142-PERMANENT-REPAIR-CHANGE/"+n,import.meta.url),"utf8"));
const a=run(read("summary.json")), b=run(read("summary.json")); insist(JSON.stringify(a)===JSON.stringify(b),"repeatability");
const z=audit(a.rows,read("results.json"));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify({summary:a.summary,audit:z},null,2)+"\n");
