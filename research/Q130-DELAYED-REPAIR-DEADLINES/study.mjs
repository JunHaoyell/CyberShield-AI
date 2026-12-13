import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((v,x)=>v+x,0),H=7;
function one(enter,heal,q,L,loss){
 const report=b=>[1,0].map(y=>{
  const a=b*(y?q:1-q),z=a+(1-b)*(y?1-q:q);return [z,z?a/z:b];
 });
 function step(b,p,a){
  const k=a?L+1:p,applies=k===1,prob=b*(1-(applies?.86:heal))+(1-b)*enter;return [prob,Math.max(k-1,0)];
 }
 const choices=(p,B,t)=>p===0&&B>0&&t>L?[0,1]:[0];
 function f(b,p,B,i,k){
  let v=Infinity,a=0;
  for(const x of choices(p,B,H-i)){
   const [z,u]=step(b,p,x);
   let c=z*loss[i];
   if(i+1<H)c+=k?sum(report(z).map(([w,y])=>w*f(y,u,B-x,i+1,k-1)[0])):f(z,u,B-x,i+1,0)[0];
   if(c<v-1e-12){v=c;a=x;}
  }
  return [v,a];
 }
 const v0=.4;
 function replay(d){
  function walk(b,p,B,i){
   let tot=[0,0];
   for(const [w,y] of report(b))if(w){
    const x=f(y,p,B,i,Math.min(H-1-i,d))[1],[z,u]=step(y,p,x);
    A(x<=B&&z>=0&&z<=1,"probability and hard counter");
    const s=i+1<H?walk(z,u,B-x,i+1):[0,0];
    tot[0]+=w*(z*loss[i]+s[0]);tot[1]+=w*(x+s[1]);
   }
   return tot;
  }
  return walk(v0,0,5,0);
 }
 const a=[0,1,2,6].map(replay),ex=a[3][0];
 A(a.every(x=>x[0]+1e-9>=ex&&x[1]<=5+1e-9)&&Math.abs(sum(report(v0).map(([x,y])=>x*f(y,0,5,0,6)[0]))-ex)<1e-9,"oracle cross-check");
 if(q===.5)A(a.every(x=>Math.abs(x[0]-ex)<1e-9),"uninformative alerts");
 return a;
}
function run(old){
 A(old.n===72,"Q129 continuity");const rows=[];
 for(const enter of [.10,.30])for(const heal of [.10,.35])for(const q of [.5,.75,.95])for(const delay of [0,1,2])for(const loss of [[1,1,1,5,5,1,1],[1,5,1,1,1,5,1]]){
  const a=one(enter,heal,q,delay,loss),gap=a.slice(0,3).map(x=>x[0]-a[3][0]),match=a.slice(0,3).map(x=>Math.abs(x[1]-a[3][1])<=.20+1e-9);
  rows.push({enter,heal,q,delay,loss,a,gap,match});
 }
 const by=[0,1,2].map(d=>{const r=rows.filter(x=>x.delay===d);return {delay:d,n:r.length,comparisons:[0,1,2].map(k=>{const a=r.filter(x=>x.match[k]);return {k,n:a.length,max:Math.max(...a.map(x=>x.gap[k])),at1:a.filter(x=>x.gap[k]>=1).length};})};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q129-ALERT-COMPRESSION-CERTIFICATE/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
