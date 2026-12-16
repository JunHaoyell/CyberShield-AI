import {readFileSync} from 'node:fs';
function study(input){
const rows=[];let checks=0;
const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error([a,b]);checks++;};
for(const row of input){
 const {phase,peak,decay,d,mode}=row,n=100,w=20,b=5;
 const r=Array.from({length:n},(_,i)=>{const y=(i+phase)%w;return (i*13+phase*11+17*(Math.floor(i/w)%2))%11+Math.max(0,peak-decay*Math.min(y,w-y));});
 const masks=mode.split("/").map(name=>r.map((_,i)=>i<d?(i*17+phase)%19<10:
    name==="all"||name==="sparse"&&(i*17+phase)%19<6||name==="edge"&&(Math.floor(i/w)%2===0?i%w>=17:i%w<=2)));
 const tail=masks.map(mask=>{const v=Array.from({length:n+w+1},()=>Array(b+1).fill(0));
   for(let i=n-1;i>=0;i--)for(let k=1;k<=b;k++)v[i][k]=Math.max(v[i+1][k],mask[i]?r[i]+v[i+w][k-1]:-Infinity);return v;});
 const pre=[{last:-w,count:0,reward:0,path:[]}];
 for(let i=0;i<d;i++)if(masks[0][i])for(let k=1;k<=b;k++){
   let best=null;for(const q of pre)if(q.count===k-1&&q.last+w<=i&&(!best||q.reward>best.reward))best=q;
   if(best)pre.push({last:i,count:k,reward:best.reward+r[i],path:[...best.path,i]});
 }
 const all=pre.map(q=>({...q,v:tail.map(V=>q.reward+V[Math.max(d,q.last+w)][b-q.count])}));
 const frontier=[];
 for(const q of [...all].sort((a,b)=>b.v[0]-a.v[0]||b.v[1]-a.v[1])){
   if(!frontier.length||q.v[1]>frontier.at(-1).v[1])frontier.push(q);
 }
 const ex=(q,p)=>p*q.v[0]+(1-p)*q.v[1],best=p=>Math.max(...frontier.map(q=>ex(q,p)));
 eq(best(.5),row.causal);eq((tail[0][0][b]+tail[1][0][b])/2,row.oracle);
 for(const q of frontier)for(let j=0;j<2;j++){
   const path=[...q.path],V=tail[j];
   for(let i=Math.max(d,q.last+w),k=b-q.count;i<n&&k;){
     if(masks[j][i]&&r[i]+V[i+w][k-1]>V[i+1][k]){path.push(i);i+=w;k--;}else i++;
   }
   eq(path.reduce((s,i)=>s+r[i],0),q.v[j]);
   eq(path.every((i,l)=>masks[j][i]&&(!l||i-path[l-1]>=w))&&path.length<=b?1:0,1);
   (q.paths??=[]).push(path);
 }
 for(const [L,H] of [[.15,.85],[.3,.7]]){
   const v0=best(L),v1=best(H);
   const P=frontier.map(q=>({...q,g:[v0-ex(q,L),v1-ex(q,H)]}));
   const bestMid=P.filter(q=>Math.abs(ex(q,.5)-best(.5))<1e-9);
   const worst=q=>Math.max(...q.g);
   const mid=bestMid.reduce((a,b)=>worst(a)<=worst(b)?a:b);
   const det=P.reduce((a,b)=>worst(a)<=worst(b)?a:b);
   let mix={g:worst(det),s:[det],alpha:1},dual=0;
   const D=x=>Math.min(...P.map(q=>x*q.g[0]+(1-x)*q.g[1]));
   dual=Math.max(D(0),D(1));
   for(const a of P)for(const b of P){
     const slopeA=a.g[0]-a.g[1],slopeB=b.g[0]-b.g[1];
     if(Math.abs(slopeA-slopeB)<1e-12)continue;
     const w=(b.g[1]-a.g[1])/(slopeA-slopeB);
     if(w>=0&&w<=1)dual=Math.max(dual,D(w));
     const t=-slopeB/(slopeA-slopeB);
     if(t<0||t>1)continue;
     const v=Math.max(...a.g.map((x,i)=>t*x+(1-t)*b.g[i]));
     if(v<mix.g-1e-12)mix={g:v,s:[a,b],alpha:t};
   }
   eq(mix.g,dual);
   let empirical=-Infinity;
   for(let i=0;i<=20;i++){
    const p=L+(H-L)*i/20;
    const reward=mix.alpha*ex(mix.s[0],p)+(1-mix.alpha)*ex(mix.s.at(-1),p);
    empirical=Math.max(empirical,best(p)-reward);
   }
   eq(empirical,mix.g);
   const slim=q=>({path:q.path,paths:q.paths,v:q.v,g:q.g});
   rows.push({phase,peak,decay,d,mode,L,H,nondominated:frontier.length,mid:slim(mid),det:slim(det),
      midWorst:worst(mid),detWorst:worst(det),randWorst:mix.g,dual,alpha:mix.alpha,support:mix.s.map(slim),
      improve:worst(det)-mix.g,detVsMid:worst(mid)-worst(det)});
 }
}
const max=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
return {rows,summary:{n:rows.length,checks,maxMix:max("improve"),maxDet:max("detVsMid"),mixOne:rows.filter(x=>x.improve>=1-1e-9).length,detOne:rows.filter(x=>x.detVsMid>=1-1e-9).length,rng:rows.filter(x=>x.support.length>1).length}};
}
const rows=Array.from({length:6},(_,i)=>JSON.parse(readFileSync(new URL('../Q212-BRANCH-MATCHED-CALENDAR/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();console.log(JSON.stringify(study(rows)));
