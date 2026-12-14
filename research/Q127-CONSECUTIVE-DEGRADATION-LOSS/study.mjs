import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((p,x)=>p+x,0),H=6;
function solve(h,r,q,D,initial){
 const states=[0,1,2,3],loss=[0,1,1,1+D];
 const step=(b,a)=>{
  const z=[0,0,0,0];
  for(const i of states){
   if(!i){z[0]+=b[i]*(1-h);z[1]+=b[i]*h;}
   else{const recover=a?.85:r;z[0]+=b[i]*recover;z[Math.min(3,i+1)]+=b[i]*(1-recover);}
  }
  return z;
 };
 const post=b=>[1,0].map(y=>{
  const w=b.map((p,i)=>p*((i!==0)===Boolean(y)?q:1-q)),m=sum(w);
  return [m,m?w.map(x=>x/m):b];
 });
 const val=(b,t,k,B)=>{
  let best=Infinity,act=0;
  for(const a of B?[0,1]:[0]){
   const z=step(b,a);let g=sum(z.map((v,i)=>v*loss[i]));
   if(t>1)g+=k?sum(post(z).map(([p,u])=>p*val(u,t-1,k-1,B-a)[0])):val(z,t-1,0,B-a)[0];
   if(g<best-1e-12){best=g;act=a;}
  }
  return [best,act];
 };
 function actual(steps,k){
  const p0=[1-initial,initial,0,0];
  function evalp(b,t,B){
   const [g,a]=val(b,t,Math.min(t-1,k),B),z=step(b,a);
   let L=sum(z.map((v,i)=>v*loss[i])),U=a;
   if(t>1)for(const [p,v] of post(z))if(p){const x=evalp(v,t-1,B-a);L+=p*x[0];U+=p*x[1];}
   return [L,U];
  }
  const start=post(p0),y=[0,0];for(const [p,b] of start){const x=evalp(b,steps,5);y[0]+=p*x[0];y[1]+=p*x[1];}
  if(k===steps-1)A(Math.abs(y[0]-sum(start.map(([p,b])=>p*val(b,steps,k,5)[0])))<1e-9,"backward exact");
  A(y[1]<=5+1e-9,"expected budget crosscheck");return y;
 }
 const e=actual(H,H-1),c=actual(H,2),b=actual(H,1);
 A(e[0]<=Math.min(c[0],b[0])+1e-9,"exact ordering");
 if(q===.5)A(Math.max(Math.abs(b[0]-e[0]),Math.abs(c[0]-e[0]))<1e-9,"uninformative alert");
 return {e,b,c,gap1:b[0]-e[0],gap2:c[0]-e[0],match:Math.abs(c[1]-e[1])<=.2+1e-10};
}
function run(old){
 A(old.schedules===36864,"Q126 continuity");const rows=[];
 for(const h of [.10,.35])for(const r of [.1,.45])for(const q of [.5,.75,.95])for(const D of [0,4,8])for(const initial of [.2,.7])rows.push({h,r,q,D,initial,...solve(h,r,q,D,initial)});
 const m=rows.filter(r=>r.match);
 return {rows,summary:{n:rows.length,matched:m.length,at1:m.filter(r=>r.gap2>=1).length,max2:Math.max(...m.map(r=>r.gap2)),max1:Math.max(...rows.map(r=>r.gap1)),allMax2:Math.max(...rows.map(r=>r.gap2)),training:0,formal:0}};
}

const x=run(JSON.parse(readFileSync(new URL("../Q126-AVAILABILITY-UNITS-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
