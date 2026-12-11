import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-8;
const min=(a,f)=>a.reduce((b,c)=>f(b)<=f(c)+1e-12?b:c);
const mix=(a,b,t)=>a.map((u,i)=>(1-t)*u+t*b[i]);
function solve(p0,radius,acc,w,req,kind,bounds){
 const L=bounds?.[0]??Math.max(0,p0-radius),U=bounds?.[1]??Math.min(1,p0+radius),pr=[L,p0,U];
 const demand=[7,9]; // state z means z is the only one at risk
 const loss=(z,k)=>{
   const a=z===0?k:5-k;
   return w[z]*(kind==="gate"?demand[z]*(a>=req[z]?0:1):Math.max(0,demand[z]-req[z]*a));
 };
 const plans=[];
 for(let i=0;i<=5;i++)for(let j=0;j<=5;j++){
   const v=[i,j];ck(v.every(k=>k+5-k===5),"pathwise cap");
   const mode=[0,1].map(z=>acc*loss(z,v[z])+(1-acc)*loss(z,v[1-z]));
   plans.push({plan:v,mode,loss:pr.map(p=>(1-p)*mode[0]+p*mode[1])});
 }
 const worst=x=>Math.max(x[0],x[2]),nom=min(plans,x=>x.loss[1]),det=min(plans,x=>worst(x.loss)),
 fixed=min(plans.filter(x=>x.plan[0]===x.plan[1]),x=>worst(x.loss));
 let mixed={a:det.plan,b:det.plan,t:0,loss:det.loss};
 for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++){
   const a=plans[i],b=plans[j],g=a.loss[0]-a.loss[2],h=b.loss[0]-b.loss[2];
   if(Math.abs(g-h)<1e-12)continue;
   const t=g/(g-h);
   if(t>0&&t<1){
    const loss=mix(a.loss,b.loss,t);
    if(worst(loss)<worst(mixed.loss)-1e-12)mixed={a:a.plan,b:b.plan,t,loss};
   }
 }

 let randomFixed=worst(fixed.loss);
 const fs=plans.filter(x=>x.plan[0]===x.plan[1]);
 for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){
   const a=fs[i].loss,b=fs[j].loss,g=a[0]-a[2],h=b[0]-b[2],t=g/(g-h);
   if(t>0&&t<1)randomFixed=Math.min(randomFixed,worst(mix(a,b,t)));
 }
 ck(randomFixed+eps>=worst(mixed.loss),"signal optionality");
 if(acc===.5)ck(Math.abs(randomFixed-worst(mixed.loss))<eps,"blind randomized exact");
 const strongGap=Math.min(randomFixed,worst(det.loss))-worst(mixed.loss);

 const dual=t=>Math.min(...plans.map(a=>(1-t)*a.loss[0]+t*a.loss[2]));
 let cert={t:0,v:dual(0)};const improve=t=>{const v=dual(t);if(v>cert.v)cert={t,v};};
 improve(1);
 for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++){
   const a=plans[i].loss,b=plans[j].loss,A=a[0]-b[0],B=a[2]-b[2];
   if(Math.abs(A-B)>1e-12){const t=A/(A-B);if(t>0&&t<1)improve(t);}
 }
 ck(Math.abs(cert.v-worst(mixed.loss))<eps&&worst(det.loss)+eps>=worst(mixed.loss),"primal/dual agreement");
 ck(worst(fixed.loss)+eps>=worst(det.loss)&&mixed.loss[1]+eps>=nom.loss[1],"baseline order");
 if(L===U)ck(Math.abs(worst(mixed.loss)-nom.loss[1])<eps,"known model");
 if(acc===.5)ck(worst(fixed.loss)+eps>=worst(mixed.loss),"uninformative boundary");
 return {p0,radius,acc,w,req,kind,L,U,nom,det,fixed,mixed,cert,nomGap:worst(nom.loss)-worst(mixed.loss),
  detGap:worst(det.loss)-worst(mixed.loss),randomFixed,strongGap,centerCost:mixed.loss[1]-nom.loss[1]};
}
function bin(n,p){
 if(p===0||p===1)return Array.from({length:n+1},(_,k)=>+(k===n*p));
 if(p>.5)return bin(n,1-p).reverse();
 const a=[(1-p)**n];
 for(let k=1;k<=n;k++)a.push(a[k-1]*(n-k+1)/k*p/(1-p));
 ck(Math.abs(a.reduce((a,b)=>a+b,0)-1)<1e-7,"binomial normalization");
 return a;
}
function cp(n,k){
 const tail=(p,upper)=>bin(n,p).reduce((s,v,j)=>s+((upper?j>=k:j<=k)?v:0),0);
 const root=upper=>{let a=0,b=1;
  for(let i=0;i<50;i++){let m=(a+b)/2;const high=tail(m,upper)>.025;if(high===upper)b=m;else a=m;}
  const p=(a+b)/2;ck(Math.abs(tail(p,upper)-.025)<eps,"tail inversion");return p;};
 return [k?root(true):0,k===n?1:root(false)];
}
function trueRisk(M,t,p,acc,w,req,kind){
 const riskOne=v=>{
   const pred=(z,k)=>{const a=z===0?k:5-k,D=[7,9][z];
     return w[z]*(kind==="gate"?D*(a>=req[z]?0:1):Math.max(0,D-req[z]*a));};
   const l=[0,1].map(z=>acc*pred(z,v[z])+(1-acc)*pred(z,v[1-z]));
   return (1-p)*l[0]+p*l[1];
 };
 return (1-t)*riskOne(M[0])+t*riskOne(M[1]);
}
function run81(q,old){
 ck(q.n===648&&q.agg[1].strongScreen===0&&old.length===648,"Q080 recovery");
 for(const y of old){const r=solve(y.p0,y.radius,y.acc,y.w,y.req,y.kind);
  ck(Math.abs(r.detGap-y.detGap)<eps&&Math.abs(r.strongGap-y.strongGap)<eps,"Q080 archived replay");}
 const pGrid=[0,.05,.15,.3,.5,.7,.85,.95,1],out=[],cal=[];
 for(const n of [8,32,128]){
   const intervals=Array.from({length:n+1},(_,k)=>cp(n,k));
   for(const p of pGrid){
     const m=bin(n,p),cover=m.reduce((s,w,k)=>s+(p>=intervals[k][0]-eps&&p<=intervals[k][1]+eps?w:0),0);
     ck(cover>=.95-eps,"exact grid coverage");cal.push({n,p,cover});
   }
   for(const a of [.5,.7,.9])for(const w of [[1,1],[1,1.5]])for(const req of [[2,2],[3,3]])for(const kind of ["concave","gate"]){
     const policies=intervals.map((I,k)=>{
       const p0=(k+.5)/(n+1),x=solve(p0,0,a,w,req,kind,I),y=solve(p0,0,.5,w,req,kind,I);
       ck(p0>=I[0]&&p0<=I[1],"interior center");
       return {p0,I,m:x.mixed,det:x.det.plan,nom:x.nom.plan,blind:y.mixed};
     });
     for(const p of pGrid){
       const weights=bin(n,p),vals={rob:0,plug:0,det:0,blind:0};
       policies.forEach((z,k)=>{
         const f=(a,b,t,acc)=>trueRisk([a,b],t,p,acc,w,req,kind),rob=f(z.m.a,z.m.b,z.m.t,a);
         if(p>=z.I[0]-eps&&p<=z.I[1]+eps)ck(rob<=Math.max(z.m.loss[0],z.m.loss[2])+eps,"coverage certificate");
         vals.rob+=weights[k]*rob;vals.det+=weights[k]*f(z.det,z.det,0,a);
         vals.plug+=weights[k]*f(z.nom,z.nom,0,a);vals.blind+=weights[k]*f(z.blind.a,z.blind.b,z.blind.t,.5);
       });
       out.push({n,p,a,w,req,kind,vals,delta:vals.plug-vals.rob,strong:Math.min(vals.plug,vals.det,vals.blind)-vals.rob});
     }
   }
 }
 const agg=[8,32,128].map(n=>{
   const a=out.filter(x=>x.n===n),b=cal.filter(x=>x.n===n),ext=k=>a.reduce((u,v)=>k(u)>=k(v)?u:v);
   return {n,count:a.length,coverageMin:Math.min(...b.map(x=>x.cover)),
    meanDelta:a.reduce((s,x)=>s+x.delta,0)/a.length,best:ext(x=>x.delta),worst:ext(x=>-x.delta),strong:ext(x=>x.strong),
    screens:a.filter(x=>x.strong>=1-eps).length};
 });
 return {n:out.length,agg,cal,out,formal:0,training:0};
}

const read=x=>JSON.parse(readFileSync(new URL("../Q080-PRIOR-AMBIGUITY-MINIMAX/"+x+".json",import.meta.url),"utf8"));console.log(JSON.stringify(run81(read("summary"),["results-concave","results-gate"].flatMap(read)),null,2));
