import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);}, near=(x,y)=>Math.abs(x-y)<1e-10;
const sum=a=>a.reduce((s,x)=>s+x,0);
const ns=[0,1,2,4,8,16,32,64,128,256],channels=[[.5,.5],[.48,.52],[.45,.55],[.40,.60],[.35,.65],[.25,.75],[.53,.57],[.43,.47],[.65,.35]];
const priors=[.25,.5,.75],lossScale=6.5,target=1;
function bin(n,p){
 let a=[1];for(let i=1;i<=n;i++)a=Array.from({length:i+1},(_,j)=>(a[j]??0)*(1-p)+(a[j-1]??0)*p);return a;
}
const C=(n,k)=>{let v=1;for(let j=1;j<=k;j++)v*= (n-j+1)/j;return v;};
function audit(Q){
 ck(Q.rows.length===120&&Q.rows.filter(x=>x.floor>=1).length===Q.above,"Q051 data");
 ck(Q.rows.every(x=>x.loss>=x.floor-1e-9&&x.paths===32&&(!x.d?near(x.loss,x.floor):true)),"Q051 historical bound");
 return {rows:Q.rows.length,above:Q.above};
}
function go(n,p,p0,p1){
 const a=bin(n,p0),b=bin(n,p1),na=bin(n,.35),nb=bin(n,.65);
 const M=k=>2*k===n?.5:+(2*k>n);
 const cmp=(a,b)=>Math.abs(a-b)<=1e-13*(a+b)?.5:+(b>a);
 const loss=df=>lossScale*sum(a.map((u,k)=>{const f=df(k);return (1-p)*u*f+p*b[k]*(1-f);}));
 const known=lossScale*sum(a.map((u,k)=>Math.min((1-p)*u,p*b[k]))),dec={
  prior:loss(k=>cmp(1-p,p)),
  majority:loss(M),
  nominal:loss(k=>cmp((1-p)*na[k],p*nb[k]))
 };
 ck(near(sum(a),1)&&near(sum(b),1)&&Object.values(dec).every(v=>known<=v+1e-9),"probability and Bayes bound");
 const err=[sum(a.map((u,k)=>u*M(k))),sum(b.map((u,k)=>u*(1-M(k))))];
 const closed=[p0,p1].every((x,i)=>{const arr=i?b:a;return arr.every((y,k)=>near(y,C(n,k)*x**k*(1-x)**(n-k)));});
 ck(closed,"direct binomial reference");
 if(p0===p1)ck(near(known,dec.prior),"no information");
 if(p===.5&&p1>=p0&&near(p0+p1,1))ck(near(known,dec.majority),"symmetric equal priors");
 return {n,p,p0,p1,known,...dec,err};
}
function run52(Q){
 const history=audit(Q),rows=[];
 for(const [p0,p1] of channels)for(const p of priors)for(const n of ns)rows.push(go(n,p,p0,p1));
 const thresholds=channels.map(([p0,p1])=>{
  const d=rows.filter(x=>x.p===.5&&x.p0===p0&&x.p1===p1);const a=(k)=>d.find(x=>x[k]<=target)?.n??null;
  return {p0,p1,known:a("known"),majority:a("majority"),nominal:a("nominal"),final:d.at(-1)};
 });
 let inversion=0;for(const n of ns){
  const [s,t]=[rows.find(x=>x.n===n&&x.p===.5&&x.p0===.35&&x.p1===.65),rows.find(x=>x.n===n&&x.p===.5&&x.p0===.65&&x.p1===.35)];
  ck(near(s.majority+t.majority,lossScale)&&near(s.nominal+t.nominal,lossScale),"unknown orientation");
  inversion++;
 }
 return {history,rows,thresholds,inversion,formal:0,training:0,config:{ns,channels,priors,lossScale,target,slots:5,downtimePerSlot:1,horizon:100}};
}

const q=JSON.parse(readFileSync(new URL("../Q051-IDENTIFIABILITY-BOUND/summary.json",import.meta.url),"utf8")); console.log(JSON.stringify(run52(q),null,2));
