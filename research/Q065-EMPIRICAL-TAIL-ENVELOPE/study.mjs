import {readFileSync} from "node:fs";

const rng=s=>()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
const lookup=(P,u)=>{for(let i=0;i<P.length;i++){u-=P[i];if(u<0)return i;}return P.length-1;};
function env(a,ep){
 let prev=0,cdf=0;return a.map((x,i)=>{cdf+=x;const v=i===a.length-1?1:Math.max(0,cdf-ep);const r=v-prev;prev=v;return r;});
}
function covers(t,q,ep){let x=0,y=0;for(let i=0;i<5;i++){x+=t[i];y+=q[i];if(x+ep+1e-9<y)return false;}return true;}
function score(a,w,K){
 const t=K.map(x=>({x:w[0]*Math.max(0,x.i-a)+w[1]*Math.max(0,x.j-(5-a)),p:x.p})).sort((a,b)=>b.x-a.x);
 let left=.1,v=0;for(const a of t){const z=Math.min(left,a.p);left-=z;v+=z*a.x;}return [sum(t.map(x=>x.x*x.p)),v/.1];
}
function run65(Q){
 ck(Q.n===375&&Q.screen===23&&Q.screenVsMean===29,"Q064 summary");
 const P=Q.config.D,tries=40,ns=[32,128,512],A=[0,1,2,3,4,5],ws=[[1,1],[1,1.7],[1.1,2.5]];
 const rows=[],groups=[],seeds=new Set();
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)for(const [k,w] of ws.entries())for(const cm of [0,1])for(const [l,n] of ns.entries()){
  const ep=Math.sqrt(Math.log(80)/(2*n)),g=[];
  const TC=A.map(a=>score(a,w,cop(P[i],P[j],"positive"))),TI=A.map(a=>score(a,w,cop(P[i],P[j],"independent")));
  const choose=(f)=>A.reduce((a,b)=>f(b)<f(a)-1e-10?b:a,0),opt=choose(a=>TC[a][1]);
  for(let s=0;s<tries;s++){
   const seed=65000000+(((((i*5+j)*3+k)*2+cm)*3+l)*tries+s);ck(!seeds.has(seed),"unique");seeds.add(seed);
   const U=rng(seed),m=[[...Array(6)].fill(0),[...Array(6)].fill(0)],pair=[];
   for(let a=0;a<n;a++){const x=U(),y=U(),u=lookup(P[i],x),v=lookup(P[j],cm?x:y);m[0][u]++;m[1][v]++;pair.push({i:u,j:v,p:1/n});}
   const [a,b]=m.map(e=>e.map(v=>v/n)),C=cop(a,b,"positive"),X=cop(env(a,ep),env(b,ep),"positive");
   const scoreAll=K=>A.map(a=>score(a,w,K)),E=scoreAll(pair),Y=scoreAll(C),Z=scoreAll(X);
   const pm=choose(a=>E[a][0]),joint=choose(a=>E[a][1]),em=choose(a=>Y[a][1]),rob=choose(a=>Z[a][1]);
   const hit=+(covers(P[i],a,ep)&&covers(P[j],b,ep));
   if(hit)ck(Z.every((q,j)=>q[1]+1e-9>=TC[j][1]),"simultaneous bound on all allocations");
   const delta=TC[em][1]-TC[rob][1],price=TI[rob][1]-TI[em][1],mean=TC[rob][0]-TC[em][0];
   const r={seed,m,pm,joint,em,rob,delta,price,mean,hit,regret:[pm,joint,em,rob].map(k=>TC[k][1]-TC[opt][1]),width:Z[rob][1]-TC[rob][1]};
   rows.push({i,j,k,cm,n,...r});g.push(r);
  }
  const mean=f=>sum(g.map(f))/tries;
  groups.push({i,j,k,cm,n,ep,coverage:mean(x=>x.hit),delta:mean(x=>x.delta),price:mean(x=>x.price),mean:mean(x=>x.mean),width:mean(x=>x.width),regret:[0,1,2,3].map(k=>mean(x=>x.regret[k]))});
 }
 const avg=(a,f)=>sum(a.map(f))/a.length;
 const agg=ns.map(n=>{const a=groups.filter(x=>x.n===n);return {n,coverage:avg(a,x=>x.coverage),delta:avg(a,x=>x.delta),mean:avg(a,x=>x.mean),indPrice:avg(a,x=>x.price),width:avg(a,x=>x.width),regret:[0,1,2,3].map(k=>avg(a,x=>x.regret[k])),strong:a.filter(x=>x.delta>=1&&x.mean<=.25).length};});
 return {rows,groups,agg,total:rows.length,config:{tries,ns,ws,slots:5,H:100,alpha:.9},formal:0,training:0};
}

const get=n=>readFileSync(new URL("../Q064-DEPENDENCE-TAIL-RISK/"+n,import.meta.url),"utf8");const base=get("study.mjs").replace(/^import[^\n]+\n/,"").split("\nconst q=")[0];const extra=readFileSync(new URL(import.meta.url),"utf8").split("\nconst get=")[0].replace(/^import[^\n]+\n/,"");const f=new Function("Q",base+extra+"\nreturn run65(Q);");const r=f(JSON.parse(get("summary.json")));if(!process.argv.includes("--raw"))delete r.rows;console.log(JSON.stringify(r,null,2));
