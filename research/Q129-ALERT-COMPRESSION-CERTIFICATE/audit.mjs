import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((x,y)=>x+y,0),ids=[0,1,2,3],H=6,eps=1e-10;
function one(row){
 const {h,r,q,D,initial}=row,loss=[0,1,1,1+D],p0=[1-initial,initial,0,0];
 const act=(B)=>B?[0,1]:[0];
 function step(b,a){
  const z=[b[0]*(1-h),b[0]*h,0,0];const re=a?.85:r;
  for(const s of [1,2,3]){z[0]+=re*b[s];z[Math.min(3,s+1)]+=(1-re)*b[s];}return z;
 }
 const filter=(p,o)=>{const beta=p.map((x,i)=>x*((i>0)===Boolean(o)?q:1-q)),mass=sum(beta);return [mass,mass?beta.map(v=>v/mass):p];};
 function scores(b,B,t,k){
  return act(B).map(a=>{
   const z=step(b,a);let g=sum(z.map((x,i)=>x*loss[i]));
   if(t>1)g+=k?sum([0,1].map(o=>{const [m,u]=filter(z,o);return m*Math.min(...scores(u,B-a,t-1,k-1));})):Math.min(...scores(z,B-a,t-1,0));
   return g;
  });
 }
 const arg=v=>v[1]<v[0]-1e-12?1:0;
 const out=[1,2,3].map(m=>({m,cert:0,unchanged:0,total:0,certMass:0,allMass:0,maxTV:0}));
 let risk=0,action=0;
 function replay(prior,obs,past,B,t,prob){
  for(const o of [0,1]){
   const [m,b]=filter(prior,o);if(!m)continue;
   const hist=obs.concat(o),k=Math.min(2,t-1),v=scores(b,B,t,k),a=arg(v),w=prob*m;
   for(const z of out){
    let c=p0;for(const [j,o] of hist.entries()){if(j>=hist.length-z.m)c=filter(c,o)[1];if(j<past.length)c=step(c,past[j]);}
    const tv=.5*sum(ids.map(i=>Math.abs(b[i]-c[i]))),vals=scores(c,B,t,k),bAct=arg(vals);
    const cert=B===0||tv===0||Math.abs(v[1]-v[0])>2*t*(1+D)*tv+eps;
    A(v.every((x,i)=>Math.abs(x-vals[i])<=t*(1+D)*tv+eps),"TV bound");
    if(cert)A(a===bAct,"certified action");
    z.total++;z.allMass+=w;z.unchanged+=Number(a===bAct);if(cert){z.cert++;z.certMass+=w;}z.maxTV=Math.max(z.maxTV,tv);
   }
   const next=step(b,a);risk+=w*sum(next.map((x,i)=>x*loss[i]));action+=w*a;
   if(t>1)replay(next,hist,[...past,a],B-a,t-1,w);
  }
 }
 replay(p0,[],[],5,H,1);A(Math.abs(risk-row.c[0])<1e-9&&Math.abs(action-row.c[1])<1e-9,"archive anchor");
 return out;
}
function run(a,b){
 A(a.length===72&&b.length===72,"archives");
 const rows=a.map((r,i)=>{A(r.h===b[i].h&&r.D===b[i].D&&Math.abs(r.c[0]-b[i].v[3][0])<1e-9,"Q128 order");return {index:i,data:one(r)};});
 const by=[1,2,3].map((keep,i)=>{
  const q=rows.map(x=>x.data[i]),total=k=>sum(q.map(x=>x[k]));
  return {keep,n:total("total"),unchanged:total("unchanged"),cert:total("cert"),certFraction:total("certMass")/total("allMass"),maxTV:Math.max(...q.map(x=>x.maxTV))};
 });
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const f=["../Q127-CONSECUTIVE-DEGRADATION-LOSS/results.json","../Q128-FINITE-ALERT-MEMORY/results.json"];const a=run(...f.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
