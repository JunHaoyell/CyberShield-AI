import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(x,y)=>Math.abs(x-y)<1e-9,sum=x=>x.reduce((s,a)=>s+a,0);
const accuracies=[.5,.52,.55,.60,.65,.75],ms=[0,1,2,4,8,16,32,64,128,256],ns=[16,64,256],loss=6.5;
function bin(n,p){let d=[1];for(let t=0;t<n;t++)d=Array.from({length:t+2},(_,k)=>(d[k]??0)*(1-p)+(d[k-1]??0)*p);ck(near(sum(d),1),"bin");return d;}
function e(arr){const n=arr.length-1;return sum(arr.map((p,k)=>k<n/2?p:k===n/2?p/2:0));}
function run54(Q){
 ck(Q.n===108&&Q.examples.length===6,"Q053 counts");
 const last=Q.examples.find(x=>x.name==="reversed");
 ck(near(last.gateRate,.9858290479487906)&&near(last.loss.gate,6.4520519527766655),"Q053 conflict");
 const rows=[];
 for(const p of accuracies)for(const m of ms)for(const n of ns){
  const a=bin(2*m,p),d=bin(n,p),eA=e(a),eD=e(d);
  const z=loss*(eA+eD-2*eA*eD),oracle=loss*eD,naive=loss*(1-eD);
  const neg=a.slice().reverse(),base=d.slice().reverse();let plus=0,minus=0,avg=0;
  for(let i=0;i<a.length;i++)for(let j=0;j<d.length;j++){
    const same=(i-m)*(j-n/2), decide=same===0?.5:+(same>0);
    plus+=loss*a[i]*d[j]*(1-decide);minus+=loss*neg[i]*base[j]*(1-decide);
    const v=(a[i]*d[j]+neg[i]*base[j])/4,u=(a[i]*base[j]+neg[i]*d[j])/4;
    avg+=loss*Math.min(u,v);
  }
  ck(near(z,plus)&&near(plus,minus)&&near(avg,z),"factorized formula and two-orientation Bayes lower bound");
  ck(z>=oracle-1e-9&&z<=3.25+1e-9&&(!m||p>.5||near(z,3.25)),"limits");
  if(!m)ck(near(z,3.25),"no target labeled anchors");
  rows.push({p,m,n,eA,eD,targetAnchored:z,oppositeSource:naive,knownOrientation:oracle,blind:3.25,twoOrientationBayesLowerBound:avg});
 }
 const examples=accuracies.map(p=>({p,first:ns.map(n=>({n,m:rows.find(x=>x.p===p&&x.n===n&&x.targetAnchored<=1)?.m??null})),offer:rows.filter(x=>x.p===p&&x.n===256&&[8,32,128].includes(x.m)).map(x=>[x.m,x.targetAnchored,x.knownOrientation])}));
 return {n:rows.length,rows,examples,comparisons:["blind","oppositeSource","targetAnchored","knownOrientation"],config:{accuracies,ms,ns,loss,horizon:100,downtime:5},training:0,formal:0};
}

const q=JSON.parse(readFileSync(new URL("../Q053-LABELED-ANCHOR-TRANSFER/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run54(q),null,2));
