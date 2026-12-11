import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-8;
function model(H,q0,h,e,s,c){
 const E=[e,e,.90],R=[[s,-s],[-s,s],[-c,-c]];
 const pred=q=>h+(1-2*h)*q, py=(a,z,y)=> y===z?E[a]:1-E[a];
 const obs=(a,q,y)=>{const n=q*py(a,1,y),m=(1-q)*py(a,0,y),p=n+m;return [p,pred(n/p)];};
 const r=(a,q)=>R[a][0]*(1-q)+R[a][1]*q;
 const arg=a=>a.reduce((j,v,i)=>v>a[j]+1e-12?i:j,0),choose=q=>q<=.5?0:1;
 const memo=new Map();
 function opt(n,q,type){
  if(n<=0)return [0,0];
  const k=n+":"+type+":"+q;
  if(memo.has(k))return memo.get(k);
  const a=type==="normal"?[0,1]:[0,1,2], v=a.map(j=>r(j,q)+expect(j,q,p=>opt(n-1,p,type==="single"&&j===2?"normal":type)[0]));
  const i=arg(v),res=[v[i],a[i]];memo.set(k,res);return res;
 }
 function expect(a,q,f){const [p,k]=obs(a,q,0),[s,l]=obs(a,q,1);return p*f(k)+s*f(l);}
 let transitions=0;
 const evalPolicy=(fn)=>{
   function visit(t,q,m0,m1){
     if(t===H)return {mass:m0+m1,gain:0,diag:0,min:0,max:0};
     ck(Math.abs(q-m1/(m0+m1))<eps,"independent posterior");
     const a=fn(t,q);ck(a===0||a===1||a===2,"legal");
     const ret={mass:0,gain:m0*R[a][0]+m1*R[a][1],diag:a===2?m0+m1:0,min:Infinity,max:0};
     for(const y of [0,1]){
       const z=m0*py(a,0,y),w=m1*py(a,1,y),u=z*(1-h)+w*h,v=w*(1-h)+z*h;
       const j=visit(t+1,obs(a,q,y)[1],u,v); transitions+=2;
       ret.mass+=j.mass;ret.gain+=j.gain;ret.diag+=j.diag;ret.min=Math.min(ret.min,5+j.min);ret.max=Math.max(ret.max,5+j.max);
     }
     return ret;
   }
   const x=visit(0,q0,1-q0,q0);ck(Math.abs(x.mass-1)<eps&&x.min===5*H&&x.max===5*H,"mass and exact outage");return x;
 };
 const vals={greedy:evalPolicy((_,q)=>choose(q)),
  roll2:evalPolicy((t,q)=>opt(Math.min(2,H-t),q,"all")[1]),
  roll3:evalPolicy((t,q)=>opt(Math.min(3,H-t),q,"all")[1]),
  resetSingle:evalPolicy((t,q)=>opt(H-t,q,"single")[1]),
  exact:evalPolicy((t,q)=>opt(H-t,q,"all")[1])};
 const schedules=[];
 for(let every=2;every<=H;every++)for(let offset=0;offset<every;offset++){
   const v=evalPolicy((t,q)=>t<H-1&&t%every===offset?2:choose(q));schedules.push({every,offset,v});
 }
 const bestPeriodic=schedules.reduce((a,b)=>a.v.gain>=b.v.gain?a:b);
 ck(Math.abs(vals.exact.gain-opt(H,q0,"all")[0])<eps,"Bellman vs forward");
 const strong=Math.max(vals.greedy.gain,vals.roll2.gain,vals.roll3.gain,vals.resetSingle.gain,bestPeriodic.v.gain);
 const gap=vals.exact.gain-strong;
 ck(gap>=-eps,"exact upper bound");
 if(h===.5){
   ck(Math.abs(vals.exact.gain-s*Math.abs(2*q0-1))<eps&&vals.exact.diag<eps,"independent modes");
 }
 return {H,q0,h,e,s,c,vals,bestPeriodic,gap,shortGap:vals.exact.gain-vals.roll3.gain,resetGap:vals.exact.gain-vals.resetSingle.gain,transitions};
}
function run74(q){
 ck(q.n===324&&Math.abs(q.agg[2].maxNew.gapNew-.3673218645415517)<eps,"Q073 recovery");
 const rows=[];
 for(const H of [5,7])for(const p of [.25,.5])for(const h of [0,.05,.15,.30,.50])for(const e of [.5,2/3])for(const s of [1,2])for(const c of [.25,1])rows.push(model(H,p,h,e,s,c));
 const agg=[0,.05,.15,.30,.50].map(h=>{const z=rows.filter(a=>a.h===h),pick=f=>z.reduce((a,b)=>f(a)>=f(b)?a:b);
  return {h,n:z.length,largest:pick(a=>a.gap/a.H),largestShort:pick(a=>a.shortGap/a.H).shortGap,
  screen:z.filter(a=>a.gap>=1-eps).length,per100:z.filter(a=>a.gap/a.H>=1-eps).length};});
 return {n:rows.length,agg,rows,uniqueModelRuns:rows.length,transitions:rows.reduce((s,a)=>s+a.transitions,0),formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q073-INFORMATION-DIRECTED-COMPARATORS/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run74(q),null,2));
