import {readFileSync} from "node:fs";

const meanCvar=(o,alpha)=>{
 const q=o.slice().sort((x,y)=>y.x-x.x);let rem=1-alpha,v=0;
 for(const a of q){const u=Math.min(rem,a.p);rem-=u;v+=u*a.x;}
 ck(near(rem,0),"mass");
 return {mean:sum(o.map(x=>x.x*x.p)),tail:v/(1-alpha)};
};
const recs=[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],a0=[0,1,2,3],alpha=.9;
const best=(a,k)=>a.reduce((s,x)=>x[k]<s[k]-1e-12||k==="tail"&&near(x.tail,s.tail)&&x.mean<s.mean-1e-12?x:s);
function solve67(P,w,signal,se){
 const M=P.flatMap(({i,j,p})=>[0,1].map(y=>({i,j,y,p:p*(y===+(signal==="relative"?w[0]*i>w[1]*j:i+j>=6)?se:1-se)})));
 const make=(a,z,m=M)=>m.map(({i,j,y,p})=>{const v=a+z[y];return {x:w[0]*Math.max(0,i-v)+w[1]*Math.max(0,j-(5-v)),p};});
 const rows=[],st=[],staticRows=[],roll=[],meanRoll=[],tails=[];
 for(const a of a0){
  for(const z of recs){
   const o=make(a,z),v={a,z,...meanCvar(o,alpha)};
   rows.push(v);if(z[0]===z[1])staticRows.push(v);
  }
  const cond=method=>[0,1].map(y=>{
   const m=M.filter(x=>x.y===y),p=sum(m.map(x=>x.p));
   return best([0,1,2].map(i=>({i,...meanCvar(make(a,[i,i],m.map(x=>({...x,p:x.p/p}))),alpha)})),method).i;
  });
  const zr=cond("tail"),zm=cond("mean");
  roll.push({a,z:zr,...meanCvar(make(a,zr),alpha)});
  meanRoll.push({a,z:zm,...meanCvar(make(a,zm),alpha)});
  const thresholds=[...new Set(recs.flatMap(z=>make(a,z).map(x=>x.x)))];
  for(const u of thresholds){
   const b=[0,1].map(y=>Math.min(...[0,1,2].map(j=>sum(make(a,[j,j],M.filter(x=>x.y===y)).map(z=>z.p*Math.max(0,z.x-u))))));
   tails.push(u+sum(b)/(1-alpha));
  }
 }
 const global=best(rows,"tail"),fixed=best(staticRows,"tail"),strong=best(roll,"tail"),mean=best(meanRoll,"mean"),bestMean=best(rows,"mean");
 ck(near(Math.min(...tails),global.tail)&&near(mean.mean,bestMean.mean),"variational separability and conditional means");
 ck(global.tail<=strong.tail+1e-9&&global.tail<=fixed.tail+1e-9&&rows.every(x=>x.a+x.z[0]<=5&&x.a+x.z[1]<=5),"degree and fixed capacity");
 if(se===.5)ck(near(global.tail,fixed.tail),"uninformative recourse");
 return {global,fixed,strong,mean,vsRoll:strong.tail-global.tail,vsFix:fixed.tail-global.tail,meanPrice:global.mean-strong.mean,certificates:tails.length};
}
function run67(Q,L){
 ck(Q.n===540&&Q.agg.every(x=>!x.practical&&x.coverage>=.95)&&L.n===375,"Q066 and Q064 provenance");
 const out=[];
 for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++)for(const [k,w] of [[1,1],[1,1.7],[1.1,2.5]].entries())for(const dep of ["independent","positive","negative"])for(const signal of ["relative","stress"])for(const se of [.50,.65,.90])out.push({i,j,k,dep,signal,se,...solve67(cop(D[i],D[j],dep),w,signal,se)});
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,n:out.length,enumerated:out.length*36,certificates:sum(out.map(x=>x.certificates)),maxRoll:max("vsRoll"),maxFix:max("vsFix"),positive:out.filter(x=>x.vsRoll>1e-9).length,screen:out.filter(x=>x.vsRoll>=1&&x.meanPrice<=.25).length,formal:0,training:0,config:{alpha,slots:5,H:100}};
}

const old=n=>readFileSync(new URL("../"+n,import.meta.url),"utf8");const base=old("Q064-DEPENDENCE-TAIL-RISK/study.mjs").replace(/^import[^\n]+\n/,"").split("\nconst q=")[0];const extra=readFileSync(new URL(import.meta.url),"utf8").split("\nconst old=")[0].replace(/^import[^\n]+\n/,"");const f=new Function("Q","L",base+extra+"\nreturn run67(Q,L);");console.log(JSON.stringify(f(JSON.parse(old("Q066-DEPENDENCE-INTERVAL/summary.json")),JSON.parse(old("Q064-DEPENDENCE-TAIL-RISK/summary.json"))),null,2));
