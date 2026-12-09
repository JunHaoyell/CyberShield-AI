import {readFileSync} from "node:fs";

const ck=(x,s)=>{if(!x)throw Error(s);};
const sum=a=>a.reduce((s,x)=>s+x,0);
const choose=a=>a.reduce((j,x,i)=>x>a[j]+1e-12?i:j,0);
const near=(a,b)=>Math.abs(a-b)<1e-9;
const ST=Array.from({length:8},(_,i)=>[0,1,2].map(j=>i>>j&1));
const weights=[1,.95,1.2], mu=[.32,.37,.23], p=[mu.map((v,i)=>v-.11*[1,-1,1][i]),mu.map((v,i)=>v+.11*[1,-1,1][i])];
const actual={same:[[.78,.78,.78],[.22,.22,.22]],weak:[[.58,.61,.65],[.40,.42,.39]],shift:[[.70,.73,.69],[.27,.28,.31]]};
const win=[1,4,8,16,32,100], windows=[19,39,59,79,99];
function tables(noise){
 const [se,fp]=actual[noise], rate=p.map(pm=>pm.map((v,i)=>v*se[i]+(1-v)*fp[i]));
 const L=ST.map(a=>rate.map(m=>m.reduce((z,v,i)=>z*(a[i]?v:1-v),1)));
 const G=ST.map(a=>p.map(pm=>pm.map((v,i)=>weights[i]*v*(a[i]?se[i]:1-se[i])/(a[i]?v*se[i]+(1-v)*fp[i]:v*(1-se[i])+(1-v)*(1-fp[i])))));
 ck(near(sum(L.map(x=>x[0])),1)&&near(sum(L.map(x=>x[1])),1),"emissions");
 return {se,fp,L,G};
}
function update(q,a,r,T){
 const z=.5+(q-.5)*r,l=T.L[a],d=(1-z)*l[0]+z*l[1];return z*l[1]/d;
}
const score=(q,T,a)=>T.G[a][0].map((v,i)=>v+(T.G[a][1][i]-v)*q);
function exactCheck(T){
 let n=0;
 for(const r of [0,.75,.95])for(const a of [0,3,7])for(const b of [1,4,6])for(const c of [0,2,5]){
  let l=[0,0],u=[a,b,c];
  for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++){
    l[z]+=.5*T.L[a][x]*T.L[b][y]*T.L[c][z]*(x===y?(1+r)/2:(1-r)/2)*(y===z?(1+r)/2:(1-r)/2);
  }
  ck(near(u.reduce((q,k)=>update(q,k,r,T),.5),l[1]/sum(l)),"independent path enumeration");n++;
 }
 return n;
}
function rng(s){let x=s>>>0;return ()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^(x>>>15),x|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function episode(seed,r,noise,T,N){
 const U=rng(seed), alerts=[], risk0=[], revealed=[], oracle=[], opts=win.map(()=>[]), errors=[], brier=[];
 let z=+(U()<.5),q=.5,down=0,rawBenefit=[];
 for(let t=0;t<100;t++){
  if(t&&U()<(1-r)/2)z=1-z;
  const x=p[z].map(v=>+(U()<v));
  const a=x.reduce((n,v,i)=>n+(+(U()<(v?T.se[i]:T.fp[i]))<<i),0);alerts.push(a);
  q=update(q,a,r,T);
  if(!windows.includes(t))continue;
  down++; const qs=score(q,T,a),o=choose(qs); oracle.push(qs[o]); revealed.push(Math.max(...T.G[a][z])); risk0.push(sum(qs));
  const selections=win.map(w=>{let post=.5;for(let k=Math.max(0,t-w+1);k<=t;k++)post=update(post,alerts[k],.85,N);return choose(score(post,N,a));});
  selections.forEach((j,i)=>opts[i].push(qs[j]));
  if(!r&&noise!=="shift")ck(near(qs[selections[0]],qs[o]),"iid memoryless optimal");
  ck(selections.every(j=>qs[o]>=qs[j]-1e-12),"Bayes dominance per public history");
  rawBenefit.push([o,...selections].map(j=>weights[j]*x[j])); errors.push(+((q>=.5)!==!!z));brier.push((q-z)**2);
 }
 ck(down===5,"fixed downtime");
 return {seed,down,risk0:sum(risk0),oracle:sum(oracle),revealed:sum(revealed),opts:opts.map(sum),observed:Array.from({length:7},(_,i)=>sum(rawBenefit.map(x=>x[i]))),accuracy:1-sum(errors)/5,brier:sum(brier)/5};
}
const mean=a=>sum(a)/a.length;
const stat=a=>{let m=mean(a),s=Math.sqrt(sum(a.map(x=>(x-m)**2))/(a.length-1));return {mean:m,sd:s,se:s/Math.sqrt(a.length)};};
function run47(s46,raw){
 const lines=raw.trimEnd().split(/\r?\n/).slice(1).map(s=>s.split(","));
 ck(lines.length===864&&s46.out.length===108,"Q046 source rows");
 for(const c of s46.out){const a=lines.filter(x=>+x[0]===c.index);ck(a.length===8&&near(sum(a.map(x=>+x[2])),1)&&near(sum(a.map(x=>+x[7])),c.improvement),"Q046 output replay");}
 const T=Object.fromEntries(Object.keys(actual).map(k=>[k,tables(k)]));
 const all=[],K=128,D=256;let pos=0,checks=sum(Object.values(T).map(exactCheck)),keys=new Set();
 for(const noise of Object.keys(T))for(const r of [0,.75,.95]){
  const id=pos++;
  const emit=(tag,n)=>Array.from({length:n},(_,i)=>{const seed=(tag==="dev"?207000000:47000000)+id*10000+i; ck(!keys.has(seed),"seed split");keys.add(seed);return episode(seed,r,noise,T[noise],T[noise==="shift"?"same":noise]);});
  all.push({id,noise,r,cal:noise==="shift"?[]:emit("cal",K),dev:emit("dev",D)});
 }
 const rows=all.flatMap(c=>c.cal), ranking=win.map((w,j)=>({w,j,benefit:mean(rows.map(x=>x.opts[j]))})).sort((a,b)=>b.benefit-a.benefit||a.w-b.w),j=ranking[0].j;
 const result=all.map(c=>({
   id:c.id,noise:c.noise,r:c.r,n:c.dev.length,avg_unprotected_window_risk:mean(c.dev.map(x=>x.risk0)),
   oracleBenefit:stat(c.dev.map(x=>x.oracle)),revealedExtra:stat(c.dev.map(x=>x.revealed-x.oracle)),
   oracleVsMemoryless:stat(c.dev.map(x=>x.oracle-x.opts[0])),oracleVsWindow:stat(c.dev.map(x=>x.oracle-x.opts[j])),
   oracleVsNominalFull:stat(c.dev.map(x=>x.oracle-x.opts[5])),windowVsNominalFull:stat(c.dev.map(x=>x.opts[j]-x.opts[5])),
   oracleVsWindowObserved:stat(c.dev.map(x=>x.observed[0]-x.observed[j+1])),
   accuracy:mean(c.dev.map(x=>x.accuracy)),brier:mean(c.dev.map(x=>x.brier))
 }));
 const csv="scenario,split,seed,downtime_ticks,conditional_unprotected_risk,conditional_exact_benefit,revealed_mode_benefit,"+win.map(w=>"conditional_benefit_window_"+w).join(",")+",realized_exact_benefit,"+win.map(w=>"realized_benefit_window_"+w).join(",")+",latent_mode_accuracy,latent_mode_brier\n"+all.flatMap(c=>["cal","dev"].flatMap(s=>c[s].map(x=>[c.id,s,x.seed,x.down,x.risk0,x.oracle,x.revealed,...x.opts,...x.observed,x.accuracy,x.brier].join(",")))).join("\n")+"\n";
 return {summary:{checks,priorRows:lines.length,ranking,result,total:keys.size,cal:rows.length,dev:9*D,trained:0,formal:0,violations:0,config:{weights,mu,p,actual,windowLengths:win,bookingsAtZeroBasedTicks:windows,nominalPersistence:.85,practicalMargin:1,fitOn:["same","weak"],calibrationPerScenario:K,developmentPerScenario:D,calibrationSeedBase:47000000,developmentSeedBase:207000000}},csv};
}

const get=n=>readFileSync(new URL("../Q046-SHARED-REGIME-SCREEN/"+n,import.meta.url),"utf8");
const r=run47(JSON.parse(get("summary.json")),get("observations.csv"));console.log(JSON.stringify(r.summary,null,2));console.log(r.csv.trimEnd());
