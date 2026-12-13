import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},T=5,sum=x=>x.reduce((a,b)=>a+b,0);
function calc(h,g,noise,pen,profile){
 const s=(j,m)=>.5+(j===m?g:-g),o=(j,m)=>noise+(1-2*noise)*s(j,m),trans=b=>b+(1-b)*h;
 const value=(t,b,j)=>profile[t]*((1-b)*s(j,0)+b*s(j,1))-(j===1?pen:0);
 function post(b,j){
  const a=o(j,0),c=o(j,1),m=(1-b)*a+b*c;
  return [[m,trans(b*c/m)],[1-m,trans(b*(1-c)/(1-m))]];
 }
 function v(t,b,k){
  if(t===T)return [0,0];
  const a=[0,1].map(j=>value(t,b,j)+(t+1===T?0:k?sum(post(b,j).map(([p,x])=>p*v(t+1,x,k-1)[0])):v(t+1,trans(b),0)[0]));
  return a[1]>a[0]+1e-12?[a[1],1]:[a[0],0];
 }
 function replay(mode){
  function walk(t,b,m){
   if(t===T)return 0;
   const q=mode==="calendar"?1-(1-h)**t:b;
   const k=mode==="exact"?T-t-1:mode==="one"?1:0,j=v(t,q,Math.min(k,T-t-1))[1],ps=post(b,j),p=o(j,m);
   const next=z=>m?walk(t+1,z,1):(1-h)*walk(t+1,z,0)+h*walk(t+1,z,1);
   return profile[t]*s(j,m)-(j===1?pen:0)+p*next(ps[0][1])+(1-p)*next(ps[1][1]);
  }
  return walk(0,0,0);
 }
 const [exact,one,roll,calendar]=["exact","one","roll","calendar"].map(replay);
 A(Math.abs(exact-v(0,0,4)[0])<1e-9&&exact+1e-9>=Math.max(one,roll,calendar),"physical replay");
 if(noise===.5||h===0)A(Math.abs(calendar-exact)<1e-9,"uninformative or no switch");
 return {exact,one,roll,calendar,oneGap:exact-one,calendarGap:exact-calendar,downtime:5};
}
function run(old){
 A(old.archive===192,"Q141 continuity");const rows=[];
 for(const h of [0,.1,.25,.5])for(const g of [.15,.30])for(const noise of [0,.2,.5])for(const pen of [0,.5])for(const profile of [[4,4,4,4,4],[2,2,3,6,6]])rows.push({h,g,noise,pen,profile,...calc(h,g,noise,pen,profile)});
 return {rows,summary:{n:rows.length,oneAt1:rows.filter(x=>x.oneGap>=1).length,calendarAt1:rows.filter(x=>x.calendarGap>=1).length,maxOne:Math.max(...rows.map(x=>x.oneGap)),maxCal:Math.max(...rows.map(x=>x.calendarGap)),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q141-BACKLOG-FIXTURE-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
