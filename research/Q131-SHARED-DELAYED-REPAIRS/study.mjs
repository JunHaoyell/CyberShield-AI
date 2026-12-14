import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},T=8,acts=[0,1,2],best=r=>r.reduce((a,b)=>b[0]>a[0]+1e-11?b:a);
function solve(d,p,r,W,shape){
 const E=x=>p+r*(x-p),gain=(i,j,v)=>{
  const hot=(i+(shape?j:0))%3===0?2:1;
  return hot*(1+W*(j===0?v:1-v));
 };
 function choices(i,b,s){return acts.filter(j=>!j||(b>0&&s[j-1]===0&&i+d[j-1]<T));}
 function step(i,s,a,v){
  const q=s.slice();if(a)q[a-1]=d[a-1]+1;
  return [q.map(x=>Math.max(0,x-1)),q.reduce((r,x,j)=>r+(x===1?gain(i,j,v):0),0)];
 }
 const memo=new Map();
 function ex(i,b,s,v){
  if(i===T)return [0,0];const k=[i,b,...s,v].join();if(memo.has(k))return memo.get(k);const q=E(v),o=best(choices(i,b,s).map(a=>{
   const [n,g]=step(i,s,a,v),B=b-Number(a>0);return [g+(1-q)*ex(i+1,B,n,0)[0]+q*ex(i+1,B,n,1)[0],a];
  }));memo.set(k,o);return o;
 }
 function rol(i,b,s,v,depth){
  if(i===T)return [0,0];const M=new Map;
  function tail(j,b,s){
   if(j===T)return 0;const k=[j,b,...s].join();if(M.has(k))return M.get(k);
   const v1=p+(v-p)*r**(j-i),x=Math.max(...choices(j,b,s).map(a=>{const [n,g]=step(j,s,a,v1);return g+tail(j+1,b-Number(a>0),n);}));
   M.set(k,x);return x;
  }
  const q=E(v),value=(a)=>{
   const [n,g]=step(i,s,a,v),B=b-Number(a>0);
   return g+(depth?(1-q)*rol(i+1,B,n,0,depth-1)[0]+q*rol(i+1,B,n,1,depth-1)[0]:tail(i+1,B,n));
  };return best(choices(i,b,s).map(a=>[value(a),a]));
 }
 function forward(f){
  const walk=(i,b,s,v,pr)=>{
   if(i===T){A(b>=0&&s.every(x=>!x),"cap and no uncompleted actions");return [0,0,pr];}
   const a=f(i,b,s,v),[n,g]=step(i,s,a,v),q=E(v),k=Number(a>0);
   A(choices(i,b,s).includes(a),"fair choices");
   const x=walk(i+1,b-k,n,0,pr*(1-q)),y=walk(i+1,b-k,n,1,pr*q);
   return [pr*g+x[0]+y[0],pr*k+x[1]+y[1],x[2]+y[2]];
  };
  const a=walk(0,5,[0,0],0,1-p),b=walk(0,5,[0,0],1,p);
  A(Math.abs(a[2]+b[2]-1)<1e-9,"mass");return [a[0]+b[0],a[1]+b[1]];
 }
 const exact=forward((i,b,s,v)=>ex(i,b,s,v)[1]),bas=[0,1].map(k=>forward((i,b,s,v)=>rol(i,b,s,v,k)[1]));
 const root=B=>(1-p)*ex(0,B,[0,0],0)[0]+p*ex(0,B,[0,0],1)[0],unbounded=root(8);
 A(Math.abs(exact[0]-root(5))<1e-9&&Math.min(...bas.map(x=>exact[0]-x[0]))>=-1e-9,"backward equality");
 return {exact,bas,unbounded,gap:bas.map(x=>exact[0]-x[0]),matched:bas.map(x=>Math.abs(x[1]-exact[1])<=.2+1e-9),binding:unbounded>exact[0]+1e-9};
}
function run(old){
 A(old.n===72,"Q130");
 const rows=[];
 for(const d of [[1,1],[1,2],[2,2]])for(const p of [.2,.5,.8])for(const r of [0,.6])for(const W of [2,5])for(const shape of [0,1])rows.push({d,p,r,W,shape,...solve(d,p,r,W,shape)});
 const by=[0,1].map(k=>{const m=rows.filter(x=>x.matched[k]);return {k,matches:m.length,practical:m.filter(x=>x.gap[k]>=1).length,largest:Math.max(...m.map(x=>x.gap[k]))};});
 return {rows,summary:{n:rows.length,by,binding:rows.filter(x=>x.binding).length,maxRelax:Math.max(...rows.map(x=>x.unbounded-x.exact[0])),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q130-DELAYED-REPAIR-DEADLINES/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
