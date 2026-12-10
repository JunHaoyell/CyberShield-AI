import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,x)=>s+x,0);
const TIMES={short:[[[1,.7],[2,.3]],[[1,.2],[3,.8]],[[1,.5],[2,.5]]],mixed:[[[1,.4],[4,.6]],[[2,.5],[3,.5]],[[1,.65],[3,.35]]],long:[[[2,.4],[4,.6]],[[2,.7],[5,.3]],[[2,.8],[4,.2]]],unit:[[[1,1]],[[1,1]],[[1,1]]]};
const gains=[[1,1.1,1.8],[1.8,.9,2.8],[1.3,1.4,.8]],N=5;
function model(type,W,release,setup,bonus){
 const D=TIMES[type],list=[0,1,2],memo=new Map(),seen=new Set();
 ck(D.every(x=>near(sum(x.map(y=>y[1])),1)),"length distributions");
 const actions=(t,x,a,mode)=>{
  let A=list.filter(i=>t>=release[i]&&x[i]>=0);if(mode==="locked"&&a>=0)return [a];return A.length?A:[-1];
 };
 const done=(t,x,j)=> (N-t)*(W[j]+(j===2&&x[0]===-1||j===0&&x[2]===-1?bonus:0));
 const setupNeeded=(a,j)=>a>=0&&j!==a&&setup;
 const dist=(i,k)=>D[i].filter(j=>j[0]>k);
 function next(t,x,a,j){
  if(j<0||setupNeeded(a,j))return [[1,t+1,x,j,0]];
  const s=dist(j,x[j]),p=sum(s.filter(k=>k[0]===x[j]+1).map(k=>k[1]))/sum(s.map(k=>k[1]));
  const out=[];
  if(p>0){const y=x.slice();y[j]=-1;out.push([p,t+1,y,-1,done(t,x,j)]);}
  if(p<1){const y=x.slice();y[j]++;out.push([1-p,t+1,y,j,0]);}
  return out;
 }
 function greedy(t,x,a,A){
  const score=j=>{
   if(j<0)return 0;
   const s=dist(j,x[j]),p=sum(s.map(x=>x[1])),z=+!!setupNeeded(a,j);
   const l=s.map(([k,r])=>[(k-x[j])+z,r/p]);
   const pot=sum(l.map(([l,r])=>r*Math.max(0,N-t-l+1)));
   return pot*(W[j]+(j===2&&x[0]===-1||j===0&&x[2]===-1?bonus:0))/sum(l.map(([l,r])=>l*r));
  };
  return A.reduce((i,j)=>score(j)>score(i)+1e-12?j:i);
 }
 function cost(t,x,a,j,mode){return sum(next(t,x,a,j).map(([p,t,y,b,r])=>p*(r+V(t,y,b,mode))));}
 function pick(t,x,a,mode){
  const A=actions(t,x,a,mode);
  if(mode==="greedy")return greedy(t,x,a,A);
  const g=mode==="roll"?"greedy":mode;
  return A.reduce((i,j)=>cost(t,x,a,j,g)>cost(t,x,a,i,g)+1e-12?j:i);
 }
 function V(t,x,a,mode){
  if(t===N)return 0; const k=[t,...x,a,mode].join(":");
  if(!memo.has(k)){seen.add([t,...x,a].join(":"));memo.set(k,cost(t,x,a,pick(t,x,a,mode),mode));}return memo.get(k);
 }
 function exactReplay(mode){
  const a=[0,0,0],analytic=V(0,a,-1,mode);let value=0,sw=0,n=0,work=0,idle=0,prob=0;
  for(const [l,p] of D[0])for(const [m,q] of D[1])for(const [s,u] of D[2]){
   const durations=[l,m,s],mass=p*q*u;let x=a.slice(),act=-1,count=[0,0,0],val=0;
   for(let t=0;t<N;t++){
    const j=pick(t,x,act,mode);
    ck(actions(t,x,act,mode).includes(j),"action and release");
    if(j<0){count[2]++;act=-1;continue;}
    if(setupNeeded(act,j)){count[1]++;act=j;continue;}
    count[0]++;if(x[j]+1===durations[j]){val+=done(t,x,j);x[j]=-1;act=-1;}else{x[j]++;act=j;ck(x[j]<durations[j],"work accounting");}
   }
   ck(sum(count)===N,"five reserved slots");
   value+=mass*val;sw+=mass*count[1];work+=mass*count[0];idle+=mass*count[2];n++;prob+=mass;
  }
  ck(near(prob,1)&&near(value,analytic)&&near(work+sw+idle,5),"conditional Bellman replay");
  return {value,sw,work,idle,n};
 }
 const regimes=Object.fromEntries(["greedy","roll","full","locked"].map(mode=>[mode,exactReplay(mode)]));
 const [g,r,f,l]=["greedy","roll","full","locked"].map(x=>regimes[x].value);
 ck(f+1e-9>=r&&r+1e-9>=g&&f+1e-9>=l,"dominance");
 if(type==="unit")ck(near(f,l),"no in-flight job");
 return {type,W,release,setup,bonus,regimes,states:seen.size,vsRoll:f-r,vsLocked:f-l,vsGreedy:f-g};
}
function run60(Q){
 ck(Q["056"].n===648&&Q["056"].reaches===54&&Q["057"].out.every(x=>near(x.exact,x.roll))&&Q["058"].n===192&&Q["059"].reach===0,"prior audit");
 ck(near(Math.max(...Q["059"].ablation.map(a=>a.rollGain)),Q["059"].maxRoll.rollGain),"ablation maximum check");
 const rows=[];
 for(const type of Object.keys(TIMES))for(const W of gains)for(const release of [[0,0,0],[0,0,2]])for(const setup of [0,1])for(const bonus of [0,.9])rows.push(model(type,W,release,setup,bonus));
 const max=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {rows,n:rows.length,paths:sum(rows.map(x=>sum(Object.values(x.regimes).map(x=>x.n)))),maxRoll:max("vsRoll"),maxLocked:max("vsLocked"),screens:rows.filter(x=>x.vsRoll>=1).length,config:{TIMES,gains,N,accounting:100},formal:0,training:0};
}

const dirs=[["056","Q056-COSTED-CALIBRATION/"],["057","Q057-ADAPTIVE-CALIBRATION-STOP/"],["058","Q058-RESTORATION-COMPLEMENTARITY/"],["059","Q059-SHARED-RESTORATION-RESOURCE/"]];
const Q=Object.fromEntries(dirs.map(([i,k])=>[i,JSON.parse(readFileSync(new URL("../"+k+"summary.json",import.meta.url),"utf8"))]));console.log(JSON.stringify(run60(Q),null,2));
