import {writeFileSync} from 'node:fs';
function study(){
 const out=[];let checks=0;
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const actions=["a","b","d","x"];
 for(const n of [2,3])for(const bc of [.2,.6,1])for(const dc of [.2,.8])for(const w of [1.2,2.4,3.6])for(const p of [4,5,6])for(const sign of [-1,1])for(const spread of [0,2]){
  const q=6, g=.2;
  const prob=[[p-spread,q-sign*spread],[p+spread,q+sign*spread]];
  const s0=[0,0,0,0,1,1],memo=new Map();
  const loss=(j,b,d)=>w*(j<n)+g*(n-j)+bc*(1-b)+dc*(1-d);
  const allows=([j,b,d,k],a)=>a==="a"?j<n&&!k:a==="b"?!b:a==="d"?!d:true;
  const eq=(a,b)=>{if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);checks++;};
  function branches(s,a,model){
   const [j,b,d,k,m0,m1]=s,P=model?[[p,q],[p,q]]:prob;
   let z=[];
   for(const old of k?[0,1]:[0])for(const now of a==="b"||a==="d"?[0,1]:[0]){
    const likelihood=i=>(k?(old?P[i][0]:10-P[i][0]):10)*(a==="b"||a==="d"?(now?P[i][1]:10-P[i][1]):10);
    const x=m0*likelihood(0),y=m1*likelihood(1), mass=x+y, den=gcd(x,y);
    if(!mass)continue;
    const J=j+old,B=a==="b"?now:b,D=a==="d"?now:d;
    const pendingChance=a==="a"?(x*P[0][0]+y*P[1][0])/(10*mass):0;
    z.push({s:[J,B,D,Number(a==="a"),x/den,y/den],p:mass/(100*(m0+m1)),old,now,
            value:(1-pendingChance)*loss(J,B,D)+pendingChance*(a==="a"?loss(J+1,B,D):0)});
   } return z;
  }
  function best(s,h,model){
   if(!h)return [0,"x"];
   const key=[...s,h,model].join(",");
   if(!memo.has(key)){
    let r=[Infinity,"x"];
    for(const a of actions.filter(a=>allows(s,a))){
     const v=branches(s,a,model).reduce((sum,x)=>sum+x.p*(x.value+best(x.s,h-1,model)[0]),0);
     if(v<r[0]-1e-12)r=[v,a];
    }memo.set(key,r);
   }return memo.get(key);
  }
  function score(policy){
   // Independent path recursion fixes the hidden class before any action and draws
   // physical outcomes at attempt time. Posterior only sees certified outcomes.
   let mass=0;
   function rec(s,t,i,u,weight){
    if(!weight)return 0;
    if(!t){mass+=weight;return 0;}
    const [j,b,d,k,m0,m1]=s,a=policy(s,t),P=prob[i];
    if(!allows(s,a))throw Error("ineligible");
    const f=(x,bit)=>bit?x:10-x;
    let v=0;for(const bit of a==="x"?[0]:[0,1]){
     const r=(a==="x"?10:f(a==="a"?P[0]:P[1],bit))/10;
     const old=k?u:0,now=a==="b"||a==="d"?bit:0, B=a==="b"?bit:b,D=a==="d"?bit:d, fresh=a==="a"?bit:0;
     const M=[m0,m1].map((prior,l)=>prior*(k?f(prob[l][0],old):10)*(a==="b"||a==="d"?f(prob[l][1],now):10));
     const denom=gcd(...M);if(!denom)throw Error("zero posterior");
     const ns=[j+old,B,D,Number(a==="a"),M[0]/denom,M[1]/denom];
     v+=weight*r*loss(j+old+fresh,B,D)+rec(ns,t-1,i,fresh,weight*r);
    }return v;
   }
   const v=rec(s0,5,0,0,.5)+rec(s0,5,1,0,.5);eq(mass,1);return v;
  }
  const oracle=score((s,h)=>best(s,h,0)[1]);eq(oracle,best(s0,5,0)[0]);
  const short=[1,2,3,4].map(k=>score((s,h)=>best(s,Math.min(k,h),0)[1]));
  const avg=score((s,h)=>best([...s.slice(0,4),1,1],h,1)[1]);
  if(!spread)eq(avg,oracle);
  const G=Math.min(avg,...short.slice(0,3))-oracle;
  if(G< -1e-9||short[3]<oracle-1e-9)throw Error("optimal bound");
  out.push({n,bc,dc,w,p,q,g,sign,spread,oracle,short,avg,gap:G,gapAvg:avg-oracle,gap4:short[3]-oracle,downtime:.05});
 }
 const pick=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,maxGap:pick("gap"),maxAvg:pick("gapAvg"),max4:pick("gap4"),hits:out.filter(r=>r.gap>=1-1e-9).length,hitsAvg:out.filter(r=>r.gapAvg>=1-1e-9).length}};
}
const out=JSON.stringify(study())+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
