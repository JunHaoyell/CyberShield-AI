import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},T=8,pick=x=>x.reduce((a,b)=>b[0]<a[0]-1e-11?b:a);
function solve(p,r,burst,extra,pen,initial){
 const trans=v=>p+r*(v-p),update=(q,v,a)=>Math.max(0,q+burst*v-1-extra*a),loss=q=>q+pen*Math.max(0,q-2);
 const acts=B=>B?[0,1]:[0],M=new Map;
 function exact(i,q,v,B){
  if(i===T)return [0,0];const k=[i,q,v,B].join();if(M.has(k))return M.get(k);
  const z=trans(v),a=pick(acts(B).map(a=>{
   const b=update(q,v,a);return [loss(b)+(1-z)*exact(i+1,b,0,B-a)[0]+z*exact(i+1,b,1,B-a)[0],a];
  }));M.set(k,a);return a;
 }
 const C=new Map;
 function roll(i,q,v,B,k){
  if(i===T)return [0,0];const kk=[i,q,v,B,k].join();if(C.has(kk))return C.get(kk);
  const R=new Map;
  function tail(j,q,B){
   if(j===T)return 0;const key=[j,q,B].join();if(R.has(key))return R.get(key);
   const st=p+(v-p)*r**(j-i),x=Math.min(...acts(B).map(a=>{const n=update(q,st,a);return loss(n)+tail(j+1,n,B-a);}));
   R.set(key,x);return x;
  }
  const z=trans(v),o=pick(acts(B).map(a=>{
   const b=update(q,v,a),value=k?(1-z)*roll(i+1,b,0,B-a,k-1)[0]+z*roll(i+1,b,1,B-a,k-1)[0]:tail(i+1,b,B-a);
   return [loss(b)+value,a];
  }));C.set(kk,o);return o;
 }
 function forward(policy){
  let max=0,mass=0,total=0,dt=0;
  function walk(i,q,v,b,g,w){
   if(i===T){max=Math.max(max,5-b);mass+=w;total+=w*g;dt+=w*(5-b);return;}
   const a=policy(i,q,v,b)[1],n=update(q,v,a),z=trans(v);
   A(a<=b,"hard cap");
   walk(i+1,n,0,b-a,g+loss(n),w*(1-z));walk(i+1,n,1,b-a,g+loss(n),w*z);
  }
  walk(0,initial,0,5,0,1-p);walk(0,initial,1,5,0,p);
  A(Math.abs(mass-1)<1e-9&&max<=5,"physical evaluation");return {total,dt,max};
 }
 const a=forward(exact),b=[0,1,2].map(k=>forward((i,q,v,B)=>roll(i,q,v,B,k)));
 A(Math.abs(a.total-(1-p)*exact(0,initial,0,5)[0]-p*exact(0,initial,1,5)[0])<1e-9&&b.every(x=>x.total+1e-9>=a.total),"Bellman order");
 return {a,b,gap:b.map(x=>x.total-a.total),match:b.map(x=>Math.abs(x.dt-a.dt)<=.2+1e-9)};
}
function run(old){
 A(old.n===144,"Q138 continuity");const rows=[];
 for(const p of [.2,.6])for(const r of [0,.6])for(const burst of [2,4])for(const extra of [2,3])for(const pen of [0,1,3])for(const initial of [0,2])rows.push({p,r,burst,extra,pen,initial,...solve(p,r,burst,extra,pen,initial)});
 return {rows,summary:{n:rows.length,by:[0,1,2].map(k=>{const m=rows.filter(x=>x.match[k]);return {k,matched:m.length,at1:m.filter(x=>x.gap[k]>=1).length,max:Math.max(...m.map(x=>x.gap[k]))};}),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q138-SEED-EVALUATION-BUDGET/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
