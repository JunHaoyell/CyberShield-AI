import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},N=1e-9;
const METHODS=["fixed","greedy","posterior","roll2","roll4","exact","ids"];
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

 const ent=q=>q<=0||q>=1?0:-q*Math.log(q)-(1-q)*Math.log1p(-q);
 function idsAction(k){
  const d=e.map((_,a)=>scale-reward(a,k)), I=e.map((_,a)=>e[a]===0?0:Math.max(0,ent(p(k))-out(k,a).reduce((s,[pr,x])=>s+pr*ent(p(x)),0)));
  const ratio=(i,j,u)=>{
   const v=(1-u)*d[i]+u*d[j],m=(1-u)*I[i]+u*I[j];
   return m>0?v*v/m:v===0?0:Infinity;
  };
  let best=[0,0,0,Infinity];
  for(let i=0;i<3;i++)for(let j=i;j<3;j++){
    const A=d[i],B=d[j]-A,D=I[i],C=I[j]-D;
    const u=B*C!==0?(A*C-2*B*D)/(B*C):-1;
    for(const v of [0,1,...(u>0&&u<1?[u]:[])]){
      const z=ratio(i,j,v);if(z<best[3])best=[i,j,v,z];
    }
  }
  if(!Number.isFinite(best[3]))return [[opt(1,k)[1],1]];
  for(let i=0;i<3;i++)for(let j=i;j<3;j++)for(let u=0;u<=10;u++){
    const z=ratio(i,j,u/10);
    ck(best[3]<=z+1e-9*Math.max(1,z),"IDS grid: "+[k,i,j,u,best[3],z]);
  }
  return [[best[0],1-best[2]],[best[1],best[2]]].filter(([,p])=>p>0);
 }
 const thenMemo=new Map();
 function thenStop(n,k,locked){
   if(!n)return 0;const key=[n,k,locked].join(",");if(thenMemo.has(key))return thenMemo.get(key);
   const future=(a,L)=>reward(a,k)+out(k,a).reduce((s,[pr,x])=>s+pr*thenStop(n-1,x,L),0);
   const stop=Math.max(future(0,true),future(1,true));
   const v=locked?stop:Math.max(stop,future(2,false));
   thenMemo.set(key,v);return v;
 }

 function action(method,n,k){
  if(method==='ids')return idsAction(k);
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
 const stop=thenStop(H,0,false);
 ck(v+N>=stop&&stop+N>=vals.greedy.gain,"restricted stopping bounds");
 return {H,prior,e0,ed,scale,cost,vals,stop,first:action("exact",H,0)[0][0],dStrong:v-strong,dGreedy:v-vals.greedy.gain,dFixed:v-vals.fixed.gain};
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

function run73(old){
 ck(old.length===324,"Q072 fixture count");
 const rows=old.map(y=>{
  const x=fixture(y.H,y.prior,y.e0,y.ed,y.scale,y.cost);
  for(const m of Object.keys(y.vals)) ck(Math.abs(y.vals[m].gain-x.vals[m].gain)<1e-9,"Q072 replay");
  const exact=x.vals.exact.gain,ids=x.vals.ids.gain;
  return {...x,gapId:exact-ids,gapStop:exact-x.stop,idsDelta:ids-(exact-x.dStrong),gapNew:exact-Math.max(exact-x.dStrong,ids,x.stop)};
 });
 const agg=[4,8,12].map(H=>{
   const x=rows.filter(y=>y.H===H),max=k=>x.reduce((a,b)=>a[k]>=b[k]?a:b);
   return {H,count:x.length,screen:x.filter(y=>y.gapNew>=1-1e-9).length,perWindow:x.filter(y=>y.gapNew/H>=1-1e-9).length,
    idsHelps:x.filter(y=>y.idsDelta>1e-9).length,stopExact:x.filter(y=>y.gapStop<1e-9).length,maxOld:max("dStrong").dStrong,
    maxNew:max("gapNew"),maxIdGain:max("idsDelta").idsDelta};
 });
 return {rows,agg,formal:0,training:0,n:rows.length};
}

const q=JSON.parse(readFileSync(new URL("../Q072-PERSISTENT-SELECTIVE-FEEDBACK/results.json",import.meta.url),"utf8")); console.log(JSON.stringify(run73(q),null,2));
