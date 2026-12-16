import {readFileSync} from 'node:fs';
function run(input){
let tests=0;const eq=(a,b)=>{tests++;if(Math.abs(a-b)>1e-8)throw Error([a,b]);};
const T=100,W=20,B=5,rows=[];
for(const {phase,period,peak,J:jobs} of input){
 const J=Array(T);for(const j of jobs)J[j.t]=j;
 const prune=(t,h)=>h.filter(x=>x>=t-W+1);
 const safe=(t,k,h,d)=>k>=d&&t+d<=T&&h.concat(d===2?[t,t+1]:[t]).every((x,i,a)=>i<2||x-a[i-2]>=W);
 function solve(q,kind){const m=new Map();
 function f(t,k,h,s,l,last){if(t>=T||k===0)return [0,false]; h=prune(t,h);
 const key=[t,k,h.join('.'),...(kind==='bayes'?[s,l]:[])].join(':');
 if(m.has(key))return m.get(key);
 const skip=f(t+1,k,h,s,l,last)[0],j=J[t];let take=-Infinity;
 if(j&&safe(t,k,h,j.d)){
 let p=j.d===1?1:q(s,l,last);
 take=j.g+p*f(t+1,k-1,h.concat(t).slice(-2),s+(j.d===2),l,1)[0];
 if(j.d===2)take+=(1-p)*f(t+2,k-2,[t,t+1],s,l+1,2)[0];
 }
 const out=take>skip+1e-12?[take,true]:[skip,false];m.set(key,out);return out;
 }
 return {compute:f,choose:(...a)=>f(...a)[1]};
 }
 const proxyP=[.05,.15,.25,.35,.45,.5,.55,.65,.75,.85,.95];
 const proxy=new Map(proxyP.map(p=>[p,solve(()=>p,'fixed').choose]));
 for(const [low,high] of [[.5,.5],[.35,.65],[.2,.8],[.05,.95]])for(const prior of [.25,.5,.75]){
 const predict=(s,l)=>{const a=prior*high**s*(1-high)**l,b=(1-prior)*low**s*(1-low)**l;return (a*high+b*low)/(a+b);};
 const marginal=predict(0,0); if(!proxy.has(marginal))proxy.set(marginal,solve(()=>marginal,'fixed').choose);
 const exact=solve(predict,'bayes');
 function evaluate(choose,keep=false){let v=0,w=0,mass=0,n=0;const paths=[];
 for(const [p,weight] of [[low,1-prior],[high,prior]]){
 function walk(t,k,h,s,l,last,g,pth,actions){
  while(t<T&&!choose(t,k,h,s,l,last))t++;
  if(t===T){eq(Number(h.length<=B),1);
   for(let i=0;i<=T-W;i++)eq(Number(h.filter(z=>z>=i&&z<i+W).length<=2),1);
   v+=pth*g; w+=pth*h.length; mass+=pth;n++;
   if(keep)paths.push({modeShortProbability:p,probability:pth,reward:g,downtime:h,starts:actions});
   return;}
  const j=J[t];if(!j)throw Error('no job');
  walk(t+1,k-1,h.concat(t),s+(j.d===2),l,j.d===2?1:last,g+j.g,pth*(j.d===2?p:1),actions.concat(t));
  if(j.d===2)walk(t+2,k-2,h.concat(t,t+1),s,l+1,2,g+j.g,pth*(1-p),actions.concat(t));
 }
 walk(0,B,[],0,0,0,0,weight,[]);
 }
 eq(mass,1);return {value:v,down:w,n,...(keep?{paths}:{})};
 }
 const bayes=evaluate(exact.choose,true);eq(bayes.value,exact.compute(0,B,[],0,0,0)[0]);
 const marginalPolicy=evaluate(proxy.get(marginal));
 const plug=evaluate((t,k,h,s,l,last)=>{
  const p=predict(s,l),best=proxyP.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a); return proxy.get(best)(t,k,h,s,l,last);
 });
 const comparators=[{name:'marginal',...marginalPolicy},{name:'adaptive-plug-in',...plug},...proxyP.map(p=>({name:'fixed-'+p,...evaluate(proxy.get(p))}))];
 for(const x of comparators)eq(Number(x.value<=bayes.value+1e-8),1);
 if(low===high)eq(bayes.value,marginalPolicy.value);
 const best=arr=>arr.reduce((a,b)=>!a||b.value>a.value?b:a,null);
 const strong=best(comparators),matched=best(comparators.filter(x=>Math.abs(x.down-bayes.down)<=.2+1e-9));
 rows.push({phase,period,peak,low,high,prior,bayes,comparators,strong,matched,gap:bayes.value-strong.value,matchedGap:matched?bayes.value-matched.value:null});
 }
}
const slim=({bayes,comparators,...r})=>({...r,bayes:{value:bayes.value,down:bayes.down}});
const max=k=>slim(rows.filter(x=>x[k]!==null).reduce((a,b)=>a[k]>=b[k]?a:b));
return {summary:{total:rows.length,controls:rows.filter(x=>x.low===x.high).length,tests,matched:rows.filter(x=>x.matched).length,over:rows.filter(x=>x.matchedGap!==null&&x.matchedGap>=1-1e-9).length,max:max('gap'),maxMatched:max('matchedGap')},rows};
}
console.log(JSON.stringify(run(JSON.parse(readFileSync(new URL('./input.json',import.meta.url),'utf8')))));

