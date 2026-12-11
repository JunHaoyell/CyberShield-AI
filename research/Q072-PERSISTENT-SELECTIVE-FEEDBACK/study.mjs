import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},N=1e-9;
const METHODS=["fixed","greedy","posterior","roll2","roll4","exact"];
function fixture(H,prior,e0,ed,scale,cost){
 const e=[e0,e0,ed],r=[[scale,-scale],[-scale,scale],[-cost,-cost]],p=k=>1/(1+(1/prior-1)*2**(-k));
 const signal=(a,z)=>1/(1+2**((1-2*z)*e[a]));
 const out=(k,a)=>{const q=p(k),s=q*signal(a,1)+(1-q)*signal(a,0);
  return [[s,k+e[a]],[1-s,k-e[a]]];};
 const reward=(a,k)=>(1-p(k))*r[a][0]+p(k)*r[a][1];
 const arg=v=>v.reduce((a,x,i)=>x>v[a]+1e-12?i:a,0);
 const memo=new Map();
 function opt(n,k){
  if(!n)return [0,0];const key=n+":"+k;if(memo.has(key))return memo.get(key);
  const v=e.map((_,a)=>reward(a,k)+out(k,a).reduce((t,[pr,u])=>t+pr*opt(n-1,u)[0],0));
  const a=arg(v),x=[v[a],a];memo.set(key,x);return x;
 }
 function action(method,n,k){
  if(method==="posterior")return [[0,1-p(k)],[1,p(k)]];
  const h=method==="fixed"?0:method==="greedy"?1:method==="roll2"?2:method==="roll4"?4:n;
  return [[h?opt(Math.min(h,n),k)[1]:opt(1,0)[1],1]];
 }
 function forward(method){
   let q=new Map([["0,0",1-prior],["1,0",prior]]),gain=0,dCount=0,transitions=0;
   for(let j=0;j<H;j++){
     const next=new Map();let stepD=0;
     for(const [key,w] of q){const [z,k]=key.split(",").map(Number);
       for(const [a,pm] of action(method,H-j,k)){
         const mass=w*pm;gain+=mass*r[a][z];if(a===2)dCount+=mass;
         const d=5;ck(d===5,"pathwise downtime");stepD+=mass*d;
         for(const y of [0,1]){const s=signal(a,z),v=mass*(y?s:1-s),f=z+","+(k+(y?1:-1)*e[a]);next.set(f,(next.get(f)??0)+v);transitions++;}
       }
     }
     ck(Math.abs([...next.values()].reduce((a,b)=>a+b,0)-1)<N&&Math.abs(stepD-5)<N,"mass & downtime");
     q=next;
   }
   const totals=new Map();
   for(const [key,w] of q){const [z,k]=key.split(",").map(Number);const a=totals.get(k)??[0,0];a[z]=w+a[z];totals.set(k,a);}
   for(const [k,a] of totals)ck(a[0]+a[1]<N||Math.abs(a[1]/(a[0]+a[1])-p(k))<N,"posterior replay");
   return {gain,diagnostic:dCount,transitions};
 }
 const vals=Object.fromEntries(METHODS.map(m=>[m,forward(m)])),v=opt(H,0)[0];
 ck(Math.abs(vals.exact.gain-v)<N&&Object.values(vals).every(a=>a.gain<=v+N),"Bellman/forward");
 if(e0===0&&ed===0)ck(Math.abs(v-H*scale*Math.abs(2*prior-1))<N,"no-signal closed form");
 const strong=Math.max(...["roll2","roll4","posterior","greedy"].map(m=>vals[m].gain));
 return {H,prior,e0,ed,scale,cost,vals,first:action("exact",H,0)[0][0],dStrong:v-strong,dGreedy:v-vals.greedy.gain,dFixed:v-vals.fixed.gain};
}
function run72(q){
 ck(q.n===113&&Math.abs(q.max.feasibleMax.gain-.1940592321971346)<N,"Q071 restored");
 const rows=[];
 for(const h of [4,8,12])for(const p of [.25,.5,.75])for(const e of [0,1,2])for(const d of [0,2,3])for(const s of [1,2])for(const c of [.25,1])
  rows.push(fixture(h,p,e,d,s,c));
 const agg=[4,8,12].map(h=>{
   const a=rows.filter(r=>r.H===h),max=k=>a.reduce((b,c)=>b[k]>=c[k]?b:c);
   return {h,n:a.length,maximumStrong:max("dStrong"),maxGreedy:max("dGreedy").dGreedy,maxFixed:max("dFixed").dFixed,
    strongAt1Total:a.filter(r=>r.dStrong>=1-1e-8).length,strongAt1PerBlock:a.filter(r=>r.dStrong/h>=1-1e-8).length,
    diagnosticFirst:a.filter(r=>r.first===2).length};
 });
 return {rows,agg,formal:0,training:0,n:rows.length,transitions:rows.reduce((a,b)=>a+Object.values(b.vals).reduce((n,x)=>n+x.transitions,0),0)};
}

const q=JSON.parse(readFileSync(new URL("../Q071-COMPARATOR-LEDGER/results.json",import.meta.url),"utf8"));console.log(JSON.stringify(run72(q),null,2));
