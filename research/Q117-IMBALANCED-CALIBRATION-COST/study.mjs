import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},eps=1e-10;
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p;});a=b;}return a;}
function upper(n,k,a=.025){
 if(k===n)return 1;
 let l=0,u=1;for(let i=0;i<52;i++){const p=(l+u)/2,c=bin(n,p).slice(0,k+1).reduce((s,x)=>s+x,0);if(c>a)l=p;else u=p;}return u;
}
function solve(f,t,tau){
 if(t<=f)return null;
 const z=(1-2*tau)/(t-f),lo=Math.max(0,1-tau-t*z),hi=Math.min(1-z,tau-f*z);
 return lo<=hi+eps?[lo,lo+z]:null;
}
function comply(f,t,tau,p){
 const [x,y]=p;return (1-f)*x+f*y<=tau+eps&&1-(1-t)*x-t*y<=tau+eps;
}
const sum=a=>a.reduce((x,y)=>x+y,0);
function run(prev){
 const B=new Map,U=n=>{if(!B.has(n))B.set(n,Array.from({length:n+1},(_,k)=>upper(n,k,.025)));return B.get(n);},rows=[];
 for(const x of prev.filter(x=>[16,32].includes(x.n))){
  const {f,t,tau,actual}=x,budget=x.n*2,cache=new Map;
  function assess(n,m){
   const id=n+"|"+m;if(cache.has(id))return cache.get(id);
   const l=U(n),u=U(m),a=bin(n,f),b=bin(m,t),out=[0,0];
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const v=solve(l[i],1-u[m-j],tau);
    if(v){const mass=a[i]*b[j];out[0]+=mass;if(!comply(f,t,tau,v))out[1]+=mass;}
   }
   A(out[1]<=.05+1e-9,"joint safety");cache.set(id,out);return out;
  }
  A(assess(x.n,x.n).every((v,i)=>Math.abs(v-x.cp[i])<1e-9),"Q116 equal replay");
  for(const p of [.05,.2,.5]){
   const mass=bin(budget,p),natural=[0,0],atLeast8=sum(mass.slice(8));
   for(let m=0;m<=budget;m++){const u=assess(budget-m,m);for(let j=0;j<2;j++)natural[j]+=mass[m]*u[j];}
   for(const price of [1,2,4]){
    const n=Math.floor(budget/(1+price)),m=Math.floor((budget/2)/price),even=assess(n,n),half=assess(budget-m*price,m);
    let best={alloc:[n,n],power:even[0],error:even[1]},full=0;
    for(let j=0;j<=Math.floor(budget/price);j++){const i=budget-j*price,[power,error]=assess(i,j);full=Math.max(full,power);if(power>best.power+1e-12)best={alloc:[i,j],power,error};}
    A(best.power+1e-9>=Math.max(even[0],half[0])&&best.alloc[0]+price*best.alloc[1]<=budget,"candidate allocation envelope");
    rows.push({budget,f,t,tau,actual,p,price,natural,even,half,best,full,atLeast8,downtime:5});
   }
  }
 }
 const stat=[32,64].flatMap(B=>[.05,.2,.5].flatMap(p=>[1,2,4].map(price=>{
  const a=rows.filter(x=>x.budget===B&&x.p===p&&x.price===price&&x.actual),k=a.length;
  return {B,p,price,n:k,natural:sum(a.map(x=>x.natural[0]))/k,even:sum(a.map(x=>x.even[0]))/k,half:sum(a.map(x=>x.half[0]))/k,best:sum(a.map(x=>x.best.power))/k,atLeast8:a[0].atLeast8};
 })));
 return {rows,summary:{n:rows.length,stat,fullNotBest:rows.filter(x=>x.full<x.even[0]-1e-9).length,maxBad:Math.max(...rows.flatMap(x=>[x.natural[1],x.even[1],x.half[1],x.best.error])),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q116-SPLIT-CONDITIONAL-TEST/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
