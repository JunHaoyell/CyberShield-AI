import {readFileSync} from "node:fs";

const ck=(v,s)=>{if(!v)throw Error(s);},near=(a,b)=>Math.abs(a-b)<1e-9,sum=x=>x.reduce((s,v)=>s+v,0);
const D=[[.14,.22,.28,.18,.12,.06],[.60,.12,.07,.06,.06,.09],[.08,.09,.13,.17,.23,.30],[.68,.06,.05,.05,.06,.10],[.20,.09,.18,.08,.15,.30]];
const wts=[[1,1],[1,1.7],[1.7,1],[.8,1.2],[1.1,2.5]],levels=[.8,.9,.95];
function cop(a,b,kind){
 const intervals=d=>{let t=0;return d.map(p=>{const q=t;t+=p;return [q,t];});};
 const A=intervals(a),B=intervals(b);
 return A.flatMap(([l,h],i)=>B.map(([u,v],j)=>{
  if(kind==="negative")[u,v]=[1-v,1-u];
  return {i,j,p:kind==="independent"?a[i]*b[j]:Math.max(0,Math.min(h,v)-Math.max(l,u))};
 }));
}
function loss(a,w,k,alpha){
 const P=k.map(({i,j,p})=>({x:w[0]*Math.max(0,i-a)+w[1]*Math.max(0,j-(5-a)),p})).sort((a,b)=>b.x-a.x);
 let rem=1-alpha,tail=0;for(const q of P){const u=Math.min(rem,q.p);tail+=u*q.x;rem-=u;}
 const cvar=tail/(1-alpha),dual=Math.min(...P.map(z=>z.x+sum(P.map(y=>y.p*Math.max(0,y.x-z.x)))/(1-alpha)));
 ck(near(rem,0)&&near(cvar,dual),"tail sum and convex formula");
 return {mean:sum(P.map(x=>x.p*x.x)),tail:cvar};
}
function unit(x,y,w,alpha){
 const K=["independent","negative","positive"].map(k=>cop(x,y,k));
 for(const p of K){
  ck(near(sum(p.map(x=>x.p)),1)&&x.every((v,i)=>near(sum(p.filter(x=>x.i===i).map(x=>x.p)),v))&&y.every((v,i)=>near(sum(p.filter(x=>x.j===i).map(x=>x.p)),v)),"marginals conserved");
 }
 const A=Array.from({length:6},(_,i)=>i),metrics=A.map(a=>K.map(k=>loss(a,w,k,alpha)));
 for(const m of metrics)ck(m.every(x=>near(x.mean,m[0].mean))&&m[2].tail+1e-9>=Math.max(m[0].tail,m[1].tail),"common means, comonotone tail");
 const best=key=>A.reduce((i,j)=>key(j)<key(i)-1e-12||near(key(j),key(i))&&metrics[j][0].mean<metrics[i][0].mean-1e-12?j:i,0);
 const known=K.map((_,k)=>best(i=>metrics[i][k].tail));const ideal=known.map((a,k)=>metrics[a][k].tail);
 const choices={mean:best(i=>metrics[i][0].mean),nominal:known[0],worst:best(i=>Math.max(...metrics[i].map(z=>z.tail))),regret:best(i=>Math.max(...metrics[i].map((z,j)=>z.tail-ideal[j])))};
 ck(near(Math.max(...metrics[choices.worst].map(z=>z.tail)),ideal[2]),"known max tail worst-case");
 const losses=Object.fromEntries(Object.entries(choices).map(([k,a])=>[k,metrics[a]]));
 const dif=(a,b)=>Math.max(...losses[a].map(x=>x.tail))-Math.max(...losses[b].map(x=>x.tail));
 return {choices,metrics,losses,ideal,tailReductionWorst:dif("nominal","worst"),meanIncrease:losses.worst[0].mean-losses.nominal[0].mean,robustMeanPenalty:losses.worst[0].mean-losses.mean[0].mean};
}
function run64(Q){
 ck(Q.n===36&&Q.paths===3888&&Q.rows.every(x=>near(x.dyn,x.roll)&&near(x.dyn,x.fix)),"Q063 checks");
 const rows=[];
 for(let i=0;i<D.length;i++)for(let j=0;j<D.length;j++)for(const w of wts)for(const alpha of levels)rows.push({i,j,w,alpha,...unit(D[i],D[j],w,alpha)});
 const max=rows.reduce((a,b)=>a.tailReductionWorst>=b.tailReductionWorst?a:b);
 const screen=rows.filter(x=>x.tailReductionWorst>=1-1e-9&&x.meanIncrease<=.25+1e-9);
 const hetero=rows.filter(x=>x.choices.nominal!==x.choices.worst);
 const tailVsMean=x=>x.losses.mean[2].tail-x.losses.worst[2].tail, vsMean=rows.filter(x=>tailVsMean(x)>=1-1e-9&&x.robustMeanPenalty<=.25+1e-9);
 return {n:rows.length,rows,max,screen:screen.length,screenChangedVsMean:screen.filter(x=>x.choices.mean!==x.choices.worst).length,screenVsMean:vsMean.length,screenVsMeanExample:vsMean[0],changed:hetero.length,config:{D,wts,levels,slots:5,H:100},formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q063-COSTED-CENSOR-FOLLOWUP/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run64(q),null,2));
