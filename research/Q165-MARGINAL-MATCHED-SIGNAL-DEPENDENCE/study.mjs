import {readFileSync,writeFileSync} from "node:fs";
function run(input){
 const ok=(c,m)=>{if(!c)throw Error(m)}, R=n=>Array.from({length:n},(_,i)=>i), I=R(5), W=R(8), B=(x,i)=>x>>i&1, U=R(32), pow=I.map(i=>3**i);
 const digits=R(243).map(s=>I.map(i=>Math.floor(s/pow[i])%3)), valid=digits.map(ds=>U.filter(z=>ds.every((d,i)=>!d||d===1+B(z,i)))), avail=digits.map(ds=>I.filter(i=>!ds[i]));
 const rows=[];
 for(const f of input)for(const lambda of [0,2,5,8,10]){
  const {p,q,m,e,d}=f, err=[e,e,e,d,e+1], D=1e9;
  const y=W.map(x=>m===0?B(x,0)^B(x,1)^B(x,2):m===1?(B(x,2)?B(x,1):B(x,0)):Number(B(x,0)+B(x,1)+B(x,2)>=2));
  const prior=W.map(x=>(B(x,0)?p:10-p)*(B(x,1)?q:10-q)*5);
  const signal=W.map(x=>x|(y[x]<<3)|((B(x,0)^B(x,1))<<4));
  const ind=U.map(z=>I.reduce((a,i)=>a*(B(z,i)?err[i]:10-err[i]),1));
  const common=U.map(z=>R(10).filter(t=>I.every(i=>B(z,i)===Number(t<err[i]))).length*10000);
  const ww=L=>ind.map((v,k)=>(10-L)*v+L*common[k]);
  const truth=ww(lambda), naive=ww(0);
  ok(truth.reduce((s,v)=>s+v,0)===1e6,"mass");
  for(const i of I)ok(U.reduce((s,z)=>s+B(z,i)*truth[z],0)===err[i]*1e5,"marginal");
  function model(law){
   const b=valid.map(v=>{const mass=[0,0];for(const x of W)for(const z of v)mass[y[x]]+=prior[x]*law[z^signal[x]];return mass;});
   const act=b.map(v=>Number(v[1]>v[0])), loss=b.map(v=>Math.min(...v)), memo=R(4).map(()=>[]);
   function dp(s,k){if(!k)return [loss[s],-1];if(memo[k][s])return memo[k][s];let best=[Infinity,-1];for(const i of avail[s]){const v=dp(s+pow[i],k-1)[0]+dp(s+2*pow[i],k-1)[0];if(v<best[0])best=[v,i];}return memo[k][s]=best;}
   return {loss,act,dp};
  }
  const t=model(truth),n=model(naive), ans={exact:0,rolling:0,miss:0,trueQueries:0,trueDecode:0};let mass=0;
  for(const x of W)for(const z of U){
   const v=prior[x]*truth[z^signal[x]];mass+=v;
   for(const [k,plan,decode,depth] of [["exact",t,t,3],["rolling",t,t,2],["miss",n,n,3],["trueQueries",t,n,3],["trueDecode",n,t,3]]){
    let s=0;for(let j=3;j;j--){const i=plan.dp(s,Math.min(j,depth))[1];ok(avail[s].includes(i),"valid no repeat");s+=(1+B(z,i))*pow[i];}
    ok(1+3+1===5,"cap");if(decode.act[s]!==y[x])ans[k]+=v;
   }
  }
  ok(mass===D&&ans.exact===t.dp(0,3)[0]&&Object.values(ans).every(v=>v>=ans.exact),"replay");
  if(!lambda)ok(ans.exact===10*f.full&&ans.rolling===10*f.rolling2&&ans.miss===ans.exact,"archived independent case");
  rows.push({p,q,m,e,d,lambda,...ans,riskDenominator:D/10,downtime:5,canary:U.filter(z=>truth[z]>0).length});
 }
 const summaryBy=h=>Object.fromEntries(["rolling","miss","trueQueries","trueDecode"].map(k=>[k,{max:Math.max(...h.map(r=>r[k]-r.exact))/1e8,at1:h.filter(r=>r[k]-r.exact>=1e8).length,ties:h.filter(r=>r[k]===r.exact).length}]));
 return {rows,summary:{fixtures:input.length,total:rows.length,dependent:summaryBy(rows.filter(r=>r.lambda>0)),byLambda:[0,2,5,8,10].map(lambda=>({lambda,...summaryBy(rows.filter(r=>r.lambda===lambda))})),formal:0,training:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q164-COMPLEMENTARY-RECOVERY-SIGNALS/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
