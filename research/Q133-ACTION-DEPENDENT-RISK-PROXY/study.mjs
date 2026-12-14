import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},H=6;
function solve(h,heal,speed,drop,w,B){
 const q=a=>a?.86*(1-drop):.86,f=.12;
 function trans(b,a){return (1-b)*h+b*(1-(a?speed:heal));}
 function obs(x,a){
  const p=x*q(a)+(1-x)*f;
  return [[p,x*q(a)/p],[1-p,x*(1-q(a))/(1-p)]];
 }
 function score(kind,x,a){
  const p=x*q(a)+(1-x)*f;
  return kind==="latent"?x:kind==="proxy"?p:(p-f)/(q(a)-f);
 }
 const legal=(t,b)=>[0,1].filter(a=>a<=b&&b-a<=H-t-1);
 function plan(kind,t,b,prior){
  if(t===H)return [0,0];let best=Infinity,a0=0;
  for(const a of legal(t,b)){
   const x=trans(prior,a),z=w[t]*score(kind,x,a)+obs(x,a).reduce((v,[m,n])=>v+m*plan(kind,t+1,b-a,n)[0],0);
   if(z<best-1e-12){best=z;a0=a;}
  }
  return [best,a0];
 }
 function replay(kind,t,b,prior){
  if(t===H){A(b===0,"hard exact budget");return [0,0,0];}
  const a=plan(kind,t,b,prior)[1],x=trans(prior,a);
  const z=[w[t]*score("latent",x,a),w[t]*score("proxy",x,a),a];
  for(const [m,n] of obs(x,a))replay(kind,t+1,b-a,n).forEach((x,i)=>z[i]+=m*x);
  return z;
 }
 const prior=.4,opt=replay("latent",0,B,prior),bad=replay("proxy",0,B,prior),fix=replay("correct",0,B,prior);
 A([opt,bad,fix].every(x=>Math.abs(x[2]-B)<1e-9)&&Math.abs(fix[0]-opt[0])<1e-9&&Math.abs(plan("proxy",0,B,prior)[0]-bad[1])<1e-9,"same physical budget, expected correction");
 A(bad[0]+1e-9>=opt[0]&&bad[1]<=opt[1]+1e-9,"comparators");
 if(!drop)A(Math.abs(bad[0]-opt[0])<1e-9,"common channel affine");
 return {opt,bad,fix,bias:bad[0]-opt[0],apparent:opt[1]-bad[1]};
}
function run(q){
 A(q.archives===144,"Q132 historical checkpoint");const rows=[];
 for(const h of [.10,.30])for(const heal of [.15,.4])for(const recover of [0,.15,.40])for(const drop of [0,.25,.60,.80])for(const w of [[1,1,1,1,1,1],[1,4,1,4,1,1]])for(const B of [2,4])
  rows.push({h,heal,recover,drop,w,B,...solve(h,heal,heal+recover,drop,w,B)});
 const by=[0,.25,.60,.80].map(drop=>{const r=rows.filter(x=>x.drop===drop);return {drop,n:r.length,count:r.filter(x=>x.bias>=1).length,largest:r.reduce((a,b)=>a.bias>b.bias?a:b)};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q132-DELAY-FEASIBILITY-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
