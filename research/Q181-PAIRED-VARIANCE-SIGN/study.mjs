import {writeFileSync} from "node:fs";
function run(){
 const rows=[];let cellChecks=0;
 const eq=(a,b,label)=>{if(a!==b)throw Error(label+" "+a+" "+b);};
 const maps=[
  [[2,7],[1,8]],[[1,8],[8,1]],[[2,7],[5,5]],[[3,6],[6,3]],
  [[1,9],[2,3]],[[3,3],[1,9]],[[4,4],[4,4]],[[8,1],[6,5]]
 ];
 for(const [profile,[probsA,probsB]] of maps.entries())for(const p of [2,5,8])for(const wA of [1,4,8])for(const wB of [1,4,8]){
  const downtime={fixed:3,maintenanceA:2,maintenanceB:2,total:100};
  eq(downtime.fixed+downtime.maintenanceA,5,'cap A');eq(downtime.fixed+downtime.maintenanceB,5,'cap B');
  const models={sharedWorld:[0,0,0,0,0],independent:[0,0,0,0,0],sharedSeverityOnly:[0,0,0,0,0],antitheticTape:[0,0,0,0,0]};
  const strata=[{ma:0,mb:0,md:0,md2:0},{ma:0,mb:0,md:0,md2:0}];
  const add=(k,a,b,w)=>{const d=a-b,stats=models[k];stats[0]+=w*a;stats[1]+=w*b;stats[2]+=w*d;stats[3]+=w*d*d;stats[4]+=w*a*b;};
  const wt=c=>c?p:10-p;
  // Baseline risk over one window, with an observed scenario class and a residual draw.
  const loss=(ps,w,c,u)=>u<ps[c]?w:0;
  for(const c of [0,1])for(let u=0;u<10;u++){
   const a=loss(probsA,wA,c,u),b=loss(probsB,wB,c,u);
   add("sharedWorld",a,b,100*wt(c));
   add("antitheticTape",a,loss(probsB,wB,c,9-u),100*wt(c));
   for(let v=0;v<10;v++){
    const d=loss(probsB,wB,c,v);
    add("sharedSeverityOnly",a,d,10*wt(c));
    const h=strata[c];h.ma+=a;h.mb+=d;h.md+=a-d;h.md2+=(a-d)**2;cellChecks++;
    for(const sc of [0,1])add("independent",a,loss(probsB,wB,sc,v),wt(c)*wt(sc));
   }
  }
  // Integer moments with denominator 10,000; variance denominator 100,000,000.
  const [ma,mb,md]=models.sharedWorld;
  const V={};for(const [k,[x,y,z,e,cov]] of Object.entries(models)){
    eq(x,ma,"same policy A mean");eq(y,mb,"same policy B mean");eq(z,md,"effect invariant");
    V[k]=10000*e-z*z;
    if(k==="independent")eq(10000*cov-ma*mb,0,"independent covariance");
  }
  for(const [k,[,,, ,cov]] of Object.entries(models)){
    eq(V[k],V.independent-2*(10000*cov-ma*mb),"covariance identity");
  }
  const strat=strata.reduce((a,h,c)=>a+wt(c)*(h.md2*100-h.md*h.md)*1000,0);
  if(strat>V.sharedSeverityOnly)throw Error("stratification should remove between-severity term");
  const sc=V.independent?V.sharedWorld/V.independent:null;
  rows.push({profile,p,wA,wB,effect:md/10000,variance:Object.fromEntries(Object.entries({...V,exactStrata:strat}).map(([k,v])=>[k,v/1e8])),ratio:sc});
 }
 const valid=rows.filter(z=>z.ratio!==null);
 const worst=valid.reduce((a,b)=>a.ratio>=b.ratio?a:b),best=valid.reduce((a,b)=>a.ratio<=b.ratio?a:b);
 return {availability:{down:5,total:100},maps,summary:{fixtures:rows.length,cellChecks,larger:valid.filter(z=>z.ratio>1).length,lower:valid.filter(z=>z.ratio<1).length,tie:valid.filter(z=>z.ratio===1).length,worst,best,exactStrataVsShared:rows.filter(z=>z.variance.exactStrata<z.variance.sharedWorld).length},rows};
}
const out=JSON.stringify(run())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
