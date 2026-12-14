import {readFileSync,writeFileSync} from "node:fs";
const H=5, W=[4,4,4,4,4], EPS=1e-9;
const ok=(x,m)=>{if(!x)throw Error(m)}, bit=(m,t)=>(m>>t)&1, masks=Array.from({length:32},(_,i)=>i);
function solve(init,flip,err,lag){
 const arrival=lag.map((l,t)=>t+l), at=(y,z)=>y===z?1-err:err, trans=b=>flip+(1-2*flip)*b;
 const observed=t=>[0,1,2,3,4].filter(j=>arrival[j]<=t), recent=(a,k)=>a.slice(-k);
 function belief(t,Y,list,naive=false){
  let x=init;
  for(let j=0;j<=t;j++){
   for(const k of list){if((naive?arrival[k]:k)!==j)continue;const y=bit(Y,k), p=x*at(y,1),q=(1-x)*at(y,0);x=p/(p+q)}
   if(j<t)x=trans(x);
  }
  return x;
 }
 function independent(t,Y,list){
  const groups=[0,0];
  for(let Z=0;Z<(1<<(t+1));Z++){
   let p=bit(Z,0)?init:1-init;
   for(let j=1;j<=t;j++)p*=bit(Z,j)===bit(Z,j-1)?1-flip:flip;
   for(const j of list)p*=at(bit(Y,j),bit(Z,j));
   groups[bit(Z,t)]+=p;
  }
  return groups[1]/(groups[0]+groups[1]);
 }
 const methods=["exact","latest2","latest3","arrival","calendar"], risk=Object.fromEntries(methods.map(k=>[k,0]));
 let postChecks=0,mass=0;
 const dec=masks.map(Y=>W.map((_,t)=>{
  const l=observed(t), b=belief(t,Y,l);
  ok(Math.abs(b-independent(t,Y,l))<EPS,"hidden path posterior");postChecks++;
  const a=[b,belief(t,Y,recent(l,2)),belief(t,Y,recent(l,3)),belief(t,Y,l,true),belief(t,Y,[])];
  return a.map(x=>Number(x>.5+1e-12));
 }));
 for(const Z of masks){
  let prior=bit(Z,0)?init:1-init;
  for(let j=1;j<H;j++)prior*=bit(Z,j)===bit(Z,j-1)?1-flip:flip;
  for(const Y of masks){
   let p=prior;for(let j=0;j<H;j++)p*=at(bit(Y,j),bit(Z,j));
   mass+=p;
   for(let t=0;t<H;t++)methods.forEach((k,i)=>{if(dec[Y][t][i]!==bit(Z,t))risk[k]+=p*W[t]});
  }
 }
 ok(Math.abs(mass-1)<EPS&&methods.every(k=>risk[k]+EPS>=risk.exact),"total mass/dominance");
 if(lag.every(x=>!x))ok(Math.abs(risk.arrival-risk.exact)<EPS,"no delay");
 if(err===.5)ok(methods.every(k=>Math.abs(risk[k]-risk.exact)<EPS),"uninformative");
 return {init,flip,err,lag,risk,calendarGap:risk.calendar-risk.exact,arrivalGap:risk.arrival-risk.exact,twoGap:risk.latest2-risk.exact,threeGap:risk.latest3-risk.exact,postChecks,clockTicks:100,downtimeTicks:5};
}
function run(o){
 ok(o.distinctFixtures===108,"continuity");const rows=[];
 for(const init of [.3,.5,.7])for(const flip of [.05,.2,.4])for(const err of [.1,.25,.5])for(const lag of [[0,0,0,0,0],[2,0,2,0,0],[3,0,0,1,0],[1,2,0,2,0]])rows.push(solve(init,flip,err,lag));
 const pick=k=>rows.reduce((a,b)=>a[k]>b[k]?a:b);
 return {rows,summary:{n:rows.length,weightedLatentReportPairs:1024*rows.length,posteriorChecks:rows.reduce((a,x)=>a+x.postChecks,0),gaps:Object.fromEntries(["calendarGap","arrivalGap","twoGap","threeGap"].map(k=>[k,{max:pick(k)[k],at1:rows.filter(x=>x[k]>=1).length}])),worstArrival:pick("arrivalGap"),training:0,formal:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q149-AVAILABILITY-SEMANTICS-AUDIT/summary.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
