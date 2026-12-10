import {readFileSync} from "node:fs";

const ck=(v,s)=>{if(!v)throw Error(s);}, near=(x,y)=>Math.abs(x-y)<1e-9, sum=x=>x.reduce((s,v)=>s+v,0);
const H=100, b=5, g=6.5, ps=[.52,.55,.60,.65,.75], ms=[0,8,32,128,256], ns=[64,256];
function bin(n,p){let a=[1];for(let i=0;i<n;i++)a=Array.from({length:i+2},(_,j)=>(a[j]??0)*(1-p)+(a[j-1]??0)*p);ck(near(sum(a),1),"mass");return a;}
const tail=a=>sum(a.map((x,i)=>2*i===a.length-1?x/2:2*i<a.length-1?x:0));
const joint=(a,b)=>g*(a+b-2*a*b);
function run55(Q){
 ck(Q.n===180&&Q.rows.every(x=>near(x.targetAnchored,x.twoOrientationBayesLowerBound)),"Q054 audit");
 const out=[],checkpoints=[];
 for(const p of ps){
  const critical=1-.5/p;
  for(const eps of [0,.05,.10,.20,.25,.35,critical])for(const m of ms)for(const n of ns){
   const l=(1-eps)*p,h=l+eps,ep=tail(bin(n,p)),a=bin(2*m,l),ea=tail(a),unprotected=joint(ea,ep);
   const overlap=l<=.5+1e-12,robust=overlap?g/2:unprotected;
   const oracle=g*ep,clean=joint(tail(bin(2*m,p)),ep);
   ck(robust>=oracle-1e-9&&robust<=g/2+1e-9&&unprotected>=robust-1e-9,"bounds");
   ck(overlap?(.5>=l-1e-9&&.5<=h+1e-9):ea<=.5+1e-9,"interval");
   if(eps===0){
    const old=Q.rows.find(x=>x.p===p&&x.m===m&&x.n===n);ck(near(old.targetAnchored,robust),"clean replay");
   }
   if(m===8&&n===64){
    const y=bin(n,p),yr=y.slice().reverse(),aa=overlap?bin(2*m,.5):a,ar=aa.slice().reverse();
    let lower=0,rp=0,rn=0;
    for(let i=0;i<aa.length;i++)for(let j=0;j<y.length;j++){
      const u=(aa[i]*y[j]+ar[i]*yr[j])/4,v=(aa[i]*yr[j]+ar[i]*y[j])/4,k=(i-m)*(j-n/2),prob=overlap||k===0?.5:+(k>0);
      lower+=g*Math.min(u,v);rp+=g*aa[i]*y[j]*(1-prob);rn+=g*ar[i]*yr[j]*(1-prob);
    }
    ck(near(lower,robust)&&near(rp,robust)&&near(rn,robust),"certified worst-case pair");
    checkpoints.push({p,eps,lower,rp,rn});
   }
   out.push({p,eps,m,n,anchor:[l,h],overlap,critical,robust,unprotected,oracle,clean,downtime:b,horizon:H});
  }
 }
 const example=out.filter(x=>x.p===.65&&x.m===32&&x.n===256);
 return {out,n:out.length,checkpoints,example,config:{ps,ms,ns,b,H,g},formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q054-TARGET-ANCHOR-MINIMAX/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run55(q),null,2));
