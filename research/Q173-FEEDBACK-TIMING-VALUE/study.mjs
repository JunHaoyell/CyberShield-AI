import {writeFileSync} from "node:fs";
function run(){
const rows=[];let leaves=0;
const range=n=>[...Array(n).keys()];
const table=[
 [[2,1],[2,2],[9,2],[2,4],[1,9],[5,5]],
 [[2,2],[3,3],[10,1],[1,10],[1,2],[2,1]],
 [[1,3],[4,1],[2,8],[6,2],[2,6],[5,5]],
 [[1,1],[3,3],[4,4],[5,5],[6,6],[7,7]],
 [[2,2],[4,4],[3,6],[6,3],[4,4],[2,2]],
 [[2,4],[6,1],[5,2],[3,5],[1,8],[6,2]]];
const eq=(a,b,label)=>{if(a!==b)throw Error(label+" "+a+" "+b);};
for (const [profile,A] of table.entries())for(const prior of [2,4,5,6,8])for(const quality of [5,6,8,10])for(const bad of [0,1,3]){
 const T=A.length, weight=[10-prior,prior];
 // Action 0/1 protects one of two regions; its protection is unobserved.
 const benefit=(t,a,m)=>a===m?A[t][m]:Math.floor(A[t][m]/(2+bad));
 const observe=(a,m,y)=>{const q=a===0?quality:Math.max(5,quality-bad);return m===y?q:10-q;};
 const score=(t,a,w)=>w[0]*benefit(t,a,0)+w[1]*benefit(t,a,1);
 const after=(a,y,w)=>w.map((v,m)=>v*observe(a,m,y));
 function dp(t,b,w){
  if(b===0)return 0;
  if(T-t<b)return -Infinity;
  let v=dp(t+1,b,w);
  for(const a of [0,1]){
   const immediate=score(t,a,w);
   if(b===1)v=Math.max(v,immediate);
   else v=Math.max(v,immediate*10+dp(t+1,1,after(a,0,w))+dp(t+1,1,after(a,1,w)));
  }return v;
 }
 const full=dp(0,2,weight);let fixed=-Infinity,react=-Infinity,enumerated=-Infinity,simple=-Infinity,fixedFirst,fullPlan;
 for(const initial of range(T-1))for(const a of [0,1]){
  const options=range(T-initial-1).flatMap(i=>[0,1].map(act=>[initial+i+1,act]));
  const v=score(initial,a,weight)*10;
  // Independent oracle: sum over the four hidden-mode / feedback branches.
  for(const [t0,b0] of options)for(const [t1,b1] of options){
   let value=0;
   for(const m of [0,1])for(const y of [0,1]){
    const t=y?t1:t0, b=y?b1:b0;
    if(t<=initial || t>=T)throw Error("incorrect window");
    eq(3+1+1,5,"hard budget");
    value+=weight[m]*observe(a,m,y)*(benefit(initial,a,m)+benefit(t,b,m));leaves++;
   }
   if(value>enumerated){enumerated=value;fullPlan={initial,a,t0,b0,t1,b1};}
   if(t0===t1){react=Math.max(react,value);if(b0===b1&&value>fixed){fixed=value;fixedFirst=[initial,a];}}
  }
  simple=Math.max(simple,v+Math.max(...options.map(([t,b])=>score(t,b,after(a,0,weight))))+Math.max(...options.map(([t,b])=>score(t,b,after(a,1,weight)))));
 }
 eq(full,enumerated,"enumerated policy");eq(full,simple,"suffix rule");
 if(full<react||react<fixed)throw Error("baseline nesting");if(quality===5)eq(full,fixed,"uninformative channel");
 const [first,action]=fixedFirst,w0=after(action,0,weight),w1=after(action,1,weight);
 const suffix=(w)=>Math.max(...range(T-first-1).flatMap(i=>[0,1].map(a=>score(first+i+1,a,w))));
 const greedyThenFlex=10*score(first,action,weight)+suffix(w0)+suffix(w1), noActionLoss=weight.reduce((sum,w,m)=>sum+w*A.reduce((acc,v)=>acc+v[m],0)*10,0);
 rows.push({profile,prior,quality,bad,fixed:fixed/100,react:react/100,full:full/100,noActionLoss:noActionLoss/100,fullPlan,greedyThenFlex:greedyThenFlex/100,reactGap:(full-react)/100,flexGap:(full-greedyThenFlex)/100,fixedGap:(full-fixed)/100});
}
const summary={fixtures:rows.length,leaves,comparators:Object.fromEntries(["fixedGap","reactGap","flexGap"].map(k=>[k,{max:Math.max(...rows.map(x=>x[k])),ge1:rows.filter(x=>x[k]>=1).length,tie:rows.filter(x=>x[k]===0).length}])),exactVsSuffixRule:0};
return {table,summary,rows};
}
const output=JSON.stringify(run())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],output);else process.stdout.write(output);
