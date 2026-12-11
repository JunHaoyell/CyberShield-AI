import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,x)=>s+x,0);
const modes=[[0,0],[0,1],[1,0],[1,1]];
const W={flat:[[1,1],[1,1],[1,1],[1,1],[1,1]],late:[[.12,.12],[.3,.3],[1,1],[1.5,1.8],[1.9,1.9]],alternate:[[.12,.12],[.3,.3],[1,.7],[1.5,1.8],[1.9,1.4]]};
function model(D,rho,w){
 const p=modes.map(([i,j])=>(i===j?1+rho:1-rho)/4);
 const xlik=(i,j,s)=>s===0?1-D[i][j][0]:D[i][j][s===4?2:s-1];
 const post=x=>{const u=modes.map(([a,b],i)=>p[i]*xlik(0,a,x[0])*xlik(1,b,x[1]));const m=sum(u);return [m,u.map(v=>v/m)];};
 const m=new Map(),lookup=(t,x,k)=>[t,...x,k].join(","),all=[0,1];

 function reward(t,x){
  const [,z]=post(x);
  return Math.max(...all.map(j=>w[t][j]*sum(z.map((v,i)=>v*(1-D[j][modes[i][j]][2])))));
 }
 function buy(t,x,j,V){
  const plus=x.slice(),minus=x.slice();plus[j]=2;minus[j]=4;const mu=post(x)[0],a=post(plus)[0]/mu,b=post(minus)[0]/mu;
  ck(near(a+b,1),"no retroactive labels");
  return a*V(t+1,plus)+b*V(t+1,minus);
 }
 const best=(arr)=>arr.reduce((a,b)=>b[1]>a[1]+1e-12?b:a);

 // Fixed includes the exact service identity, not only the time scheduled. Legal only for still-pending jobs.
 function plans(t,x){
  const opt=[[-1,0]],p0=x[0]===0,p1=x[1]===0;
  for(let a=t;a<5;a++){
   if(p0)opt.push([a,1]);if(p1)opt.push([a,2]);
   if(p0&&p1)for(let b=a+1;b<5;b++){opt.push([a,3,b]);opt.push([a,4,b]);}
  }return opt;
 }
 function fixed(t,x,s){
  if(t===5)return 0;
  const [a,c,b]=s;
  if(t===a){const j=c===1||c===3?0:1;return buy(t,x,j,(u,y)=>fixed(u,y,b===undefined?[-1,0]:[b,j===0?2:1]));}
  return reward(t,x)+fixed(t+1,x,s);
 }
 function rec(t,x,method){
  if(t===5)return 0;const key=lookup(t,x,method);
  if(m.has(key))return m.get(key);const [a,v]=pick(t,x,method);
  const g=v===null?(a<0?reward(t,x)+rec(t+1,x,method):buy(t,x,a,(u,y)=>rec(u,y,method))):v;
  m.set(key,g);return g;
 }
 function pick(t,x,method){
  if(method==="roll"){
   const [p]=best(plans(t,x).map(s=>[s,fixed(t,x,s)]));return [p[0]===t?(p[1]===1||p[1]===3?0:1):-1,null];
  }
  const z=[[-1,reward(t,x)+rec(t+1,x,method)]];
  if(method==="dyn")for(const j of all)if(x[j]===0)z.push([j,buy(t,x,j,(u,y)=>rec(u,y,method))]);
  return best(z);
 }
 let out={dyn:0,roll:0,no:0,fix:0,dynBuy:0,rollBuy:0},countLeaves=0,alpha=0;
 for(const x of [[0,0],[0,1],[1,0],[1,1]]){
  const mass=post(x)[0];alpha+=mass;
  for(const k of ["dyn","roll","no"]){
   const ans=rec(0,x,k);let pm=0,v=0,buys=0;
   for(let i=0;i<modes.length;i++)for(const a of [1,2,4])for(const b of [1,2,4]){
    if(x.some((s,j)=>s!==( [a,b][j]===1?1:0)))continue;
    const y=x.slice(),z=[a,b],wgt=p[i]*D[0][modes[i][0]][a===4?2:a-1]*D[1][modes[i][1]][b===4?2:b-1];let B=0,R=0;
    for(let t=0;t<5;t++){const [j]=pick(t,y,k);if(j<0)R+=reward(t,y);else{ck(y[j]===0,"extension only pending");y[j]=z[j];B++;}}
    pm+=wgt;v+=wgt*R;buys+=wgt*B;countLeaves++;
   }
   ck(near(pm,mass)&&near(v,mass*ans),"forward and backward");
   out[k]+=v;if(k!=="no")out[k+"Buy"]+=buys;
  }
  out.fix+=mass*best(plans(0,x).map(s=>[s,fixed(0,x,s)]))[1];
 }
 ck(near(alpha,1)&&out.dyn>=out.roll-1e-9&&out.roll>=out.fix-1e-9&&out.fix>=out.no-1e-9,"dominance");
 return {...out,vsRoll:out.dyn-out.roll,vsFix:out.dyn-out.fix,vsNo:out.dyn-out.no,countLeaves};
}
function run63(Q,raw){
 const lines=raw.trimEnd().split(/\r?\n/).slice(1);ck(Q.n===108&&lines.length===1620&&near(sum(lines.map(l=>+l.split(",")[2])),5),"Q062 witnesses");
 const rows=[];
 for(const [name,D] of Object.entries(Q.config.fam))for(const rho of [-.6,0,.6,.95])for(const [w,we] of Object.entries(W))rows.push({name,rho,w,...model(D,rho,we)});
 const max=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {rows,n:rows.length,paths:sum(rows.map(x=>x.countLeaves)),maxRoll:max("vsRoll"),maxFix:max("vsFix"),maxNo:max("vsNo"),formal:0,training:0,config:{W,slots:5,horizon:100}};
}

const get=n=>readFileSync(new URL("../Q062-CENSORED-CROSS-SERVICE-FEEDBACK/"+n,import.meta.url),"utf8");console.log(JSON.stringify(run63(JSON.parse(get("summary.json")),get("max-sharing-contexts.csv")),null,2));
