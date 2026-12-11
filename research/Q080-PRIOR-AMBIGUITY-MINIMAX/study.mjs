import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-8;
const min=(a,f)=>a.reduce((b,c)=>f(b)<=f(c)+1e-12?b:c);
const mix=(a,b,t)=>a.map((u,i)=>(1-t)*u+t*b[i]);
function solve(p0,radius,acc,w,req,kind){
 const L=Math.max(0,p0-radius),U=Math.min(1,p0+radius),pr=[L,p0,U];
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
 if(radius===0)ck(Math.abs(worst(mixed.loss)-nom.loss[1])<eps,"known model");
 if(acc===.5)ck(worst(fixed.loss)+eps>=worst(mixed.loss),"uninformative boundary");
 return {p0,radius,acc,w,req,kind,L,U,nom,det,fixed,mixed,cert,nomGap:worst(nom.loss)-worst(mixed.loss),
  detGap:worst(det.loss)-worst(mixed.loss),randomFixed,strongGap,centerCost:mixed.loss[1]-nom.loss[1]};
}
function run80(q){
 ck(q.rawN===192&&q.weakN===1&&q.strongN===0,"Q079 recovery");
 const rows=[];
 for(const p0 of [.20,.5,.8])for(const radius of [0,.10,.25,.40])for(const acc of [.5,.7,.9])
 for(const w of [[1,1],[1,1.5],[1.5,1]])for(const req of [[2,2],[3,3],[3,4]])for(const kind of ["concave","gate"])
 rows.push(solve(p0,radius,acc,w,req,kind));
 const agg=["concave","gate"].map(kind=>{const a=rows.filter(x=>x.kind===kind),top=k=>a.reduce((u,v)=>u[k]>=v[k]?u:v);
  return {kind,n:a.length,nomTop:top("nomGap"),detTop:top("detGap"),
   strongTop:top("strongGap"),strongScreen:a.filter(x=>x.strongGap>=1-eps).length,nomScreen:a.filter(x=>x.nomGap>=1-eps).length,detScreen:a.filter(x=>x.detGap>=1-eps).length,
   conservativeScreen:a.filter(x=>x.detGap>=1-eps&&x.centerCost<=.25+eps).length};});
 return {n:rows.length,agg,rows,formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q079-COMPARATOR-SCOPE-AUDIT/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run80(q),null,2));
