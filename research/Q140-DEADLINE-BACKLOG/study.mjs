import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},H=8,act=b=>b?[0,1]:[0],arg=a=>a.reduce((x,y)=>y[0]<x[0]-1e-11?y:x);
function solve(p,r,burst,short,c,late){
 const P=v=>p+r*(v-p);
 function step(s,x,a){
  const n=s.slice(),d=1+c*a;let b=d; n[short-1]+=burst*x;
  for(let i=0;i<n.length;i++){const h=Math.min(n[i],b);n[i]-=h;b-=h;}
  return [[...n.slice(1),0],n[0]*late+n.slice(1).reduce((x,y)=>x+y,0)*.25];
 }
 const M=new Map();
 function exact(t,s,v,B){
  if(t===H)return [0,0];const k=[t,...s,v,B].join();if(M.has(k))return M.get(k);
  const x=P(v),d=arg(act(B).map(a=>{const [n,g]=step(s,v,a);return [g+(1-x)*exact(t+1,n,0,B-a)[0]+x*exact(t+1,n,1,B-a)[0],a];}));
  M.set(k,d);return d;
 }
 const C=new Map;
 function roll(t,s,v,B,k){
  if(t===H)return [0,0];const key=[t,...s,v,B,k].join();if(C.has(key))return C.get(key);
  const M=new Map;function tail(j,s,B){
   if(j===H)return 0;const key=[j,...s,B].join();if(M.has(key))return M.get(key);
   const x=p+(v-p)*r**(j-t),best=Math.min(...act(B).map(a=>{const[n,g]=step(s,x,a);return g+tail(j+1,n,B-a);}));
   M.set(key,best);return best;
  }
  const x=P(v),a=arg(act(B).map(a=>{const[n,g]=step(s,v,a);return [g+(k?(1-x)*roll(t+1,n,0,B-a,k-1)[0]+x*roll(t+1,n,1,B-a,k-1)[0]:tail(t+1,n,B-a)),a];}));
  C.set(key,a);return a;
 }
 const init=[0,0,0];
 function evalPolicy(pol){
  const out=[0,0,0];let max=0;
  function walk(i,s,v,b,r,w){
   if(i===H){out[0]+=w*r;out[1]+=w*(5-b);out[2]+=w;max=Math.max(max,5-b);return;}
   const a=pol(i,s,v,b)[1],x=P(v),[n,g]=step(s,v,a);A(a<=b,"budget");
   walk(i+1,n,0,b-a,r+g,w*(1-x));walk(i+1,n,1,b-a,r+g,w*x);
  }
  walk(0,init,0,5,0,1-p);walk(0,init,1,5,0,p);
  A(Math.abs(out[2]-1)<1e-9&&max<=5,"pathwise");return out.slice(0,2);
 }
 const a=evalPolicy(exact),b=[0,1,2].map(k=>evalPolicy((i,s,v,B)=>roll(i,s,v,B,k)));
 A(Math.abs(a[0]-(1-p)*exact(0,init,0,5)[0]-p*exact(0,init,1,5)[0])<1e-9&&b.every(y=>y[0]+1e-9>=a[0]),"optimal forward match");
 return {a,b,gaps:b.map(x=>x[0]-a[0]),match:b.map(x=>Math.abs(x[1]-a[1])<=.2+1e-10)};
}
function run(old){
 A(old.n===96,"Q139 anchor");const rows=[];
 for(const p of [.25,.60])for(const r of [0,.6])for(const b of [2,4])for(const short of [1,2,3])for(const c of [1,3])for(const late of [1,4])rows.push({p,r,b,short,c,late,...solve(p,r,b,short,c,late)});
 return {rows,summary:{n:rows.length,by:[0,1,2].map(k=>{const r=rows.filter(x=>x.match[k]);return {k,n:r.length,at1:r.filter(x=>x.gaps[k]>=1).length,max:Math.max(...r.map(x=>x.gaps[k]))};}),training:0,formal:0}};
}

const a=run(JSON.parse(readFileSync(new URL("../Q139-BACKLOG-CUMULATIVE-RISK/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
