import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(a,b)=>Math.abs(a-b)<1e-8,C=5;
function branches(t,b,D,w,c,allow){
 const [L,p]=D,G=w[t],out=[{a:"idle",z:[[1,0,0]]}];
 if(b>=1)out.push({a:"short",z:[[1,1,.55*G]]});
 if(b>=L)out.push({a:"complete",z:[[p,1,1.65*G],[1-p,L,1.65*G]]});
 if(allow&&b>=1+c)out.push({a:"cancel",z:[[p,1,1.65*G],[1-p,1+c,0]]});
 ck(out.every(o=>o.z.every(x=>x[1]<=b)&&near(o.z.reduce((s,x)=>s+x[0],0),1)),"legal maximum reservation");
 return out;
}
function hull(rows){
 const sorted=[...rows].sort((x,y)=>x.d-y.d),b=[],a=[];
 for(const v of sorted){if(a.length&&v.d-a.at(-1).d<1e-10){if(v.g>a.at(-1).g)a[a.length-1]=v;}else a.push(v);}
 for(const v of a){
  while(b.length>1){const p=b.at(-2),q=b.at(-1);
   if((q.g-p.g)*(v.d-q.d)>(v.g-q.g)*(q.d-p.d)+1e-10)break;b.pop();
  }b.push(v);
 }return b;
}
function at(h,t){
 if(t<h[0].d-1e-9||t>h.at(-1).d+1e-9)return null;
 for(let i=0;i<h.length;i++){
  if(near(h[i].d,t))return {g:h[i].g,a:h[i],b:h[i],w:0};
  if(h[i].d>t){const a=h[i-1],b=h[i],w=(t-a.d)/(b.d-a.d);return {g:(1-w)*a.g+w*b.g,a,b,w};}
 }return null;
}
function study(D,w,c){
 const T=w.length;
 function full(t,b,allow){
  if(t===T)return [{d:0,g:0,max:0,tag:""}];
  return branches(t,b,D,w,c,allow).flatMap(({a,z})=>{
   let r=[{d:0,g:0,max:0,tag:a}];
   for(const [p,d,g] of z)r=r.flatMap(x=>full(t+1,b-d,allow).map(y=>({d:x.d+p*(d+y.d),g:x.g+p*(g+y.g),max:Math.max(x.max,d+y.max),tag:x.tag+"{"+y.tag+"}"})));
   return r;
  });
 }
 const all=full(0,5,true),fixed=full(0,5,false),A=hull(all),F=hull(fixed);
 ck(all.every(x=>x.max<=5&&x.d<=5+1e-9)&&fixed.every(x=>x.max<=5),"all reachable paths");
 const candidates=[0,.10,.25,.5,1,1.5,2,4,8,16,32];
 for(const H of [A,F])for(let i=1;i<H.length;i++){const s=(H[i].g-H[i-1].g)/(H[i].d-H[i-1].d);if(s>=0)candidates.push(s,s-1e-7,s+1e-7);}
 function replay(l,kind){
  function evalT(t,b,k){
   if(t===T)return {g:0,d:0,max:0,tag:""};
   const S=branches(t,b,D,w,c,true),f=(a,k)=>a.z.reduce((s,[p,d,g])=>{const v=k==="none"?{g:0,d:0}:evalT(t+1,b-d,k);return s+p*(g+v.g-l*(d+v.d));},0);
   const key=k==="greedy"?"none":"greedy";
   const v=S.reduce((a,b)=>f(b,key)>f(a,key)+1e-10?b:a);
   const out={l,g:0,d:0,max:0,tag:v.a};
   for(const [p,d,g] of v.z){const y=evalT(t+1,b-d,k);out.g+=p*(g+y.g);out.d+=p*(d+y.d);out.max=Math.max(out.max,d+y.max);out.tag+="{"+y.tag+"}";}
   ck(out.max<=b,"public checkpoint replay");
   return out;
  }return evalT(0,C,kind);
 }
 const roll=hull(candidates.filter(x=>x>=0).map(x=>replay(x,"roll"))),greedy=hull(candidates.filter(x=>x>=0).map(x=>replay(x,"greedy")));
 const compare=[1,2,3,4,4.5].map(t=>{
  const a=at(A,t),b=at(F,t),r=at(roll,t),g=at(greedy,t);ck(!a||!b||a.g+1e-8>=b.g,"action-set bound");ck(!a||!r||a.g+1e-8>=r.g,"fair exact bound");return {t,exact:a,locked:b,roll:r,greedy:g};
 });
 return {w,D,c,n:all.length,lockedN:fixed.length,compare,A,F,roll,greedy};
}
function run69(Q){
 ck(Q.policies===8160&&near(Q.worstExpect.expect.v,.685),"Q068 recovery");
 const out=[];
 for(const [L,p] of [[4,.8],[4,.55],[5,.68],[5,.35]])for(const w of [[1,1,1],[.5,1,2],[2,1,.5],[1,2,1]])for(const c of [0,1])out.push(study([L,p],w,c));
 const delta=k=>out.flatMap(x=>x.compare.filter(y=>y.exact&&y[k]).map(y=>({gap:y.exact.g-y[k].g,D:x.D,w:x.w,c:x.c,t:y.t})));
 const roll=delta("roll"),locked=delta("locked"),m=x=>x.reduce((a,b)=>a.gap>=b.gap?a:b);
 return {out,n:out.length,trees:out.reduce((s,x)=>s+x.n+x.lockedN,0),rollN:roll.length,lockedN:locked.length,maxRoll:m(roll),maxLocked:m(locked),rollScreens:roll.filter(x=>x.gap>=1).length,formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q068-DOWNTIME-CONSTRAINT-SEMANTICS/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run69(q),null,2));
