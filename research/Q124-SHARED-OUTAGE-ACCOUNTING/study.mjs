import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=x=>x.reduce((a,b)=>a+b,0),H=6;
function solve(p,s,W,shape){
 const U=i=>[1+(shape>0&&i%2===1?1:0),1+(shape>1&&i%3===0?1:0)];
 const acts=[0,1,2,3],vals=[0,1],prob=v=>p+s*(v-p);
 function spend(i,a,add){const [u,v]=U(i);return a===3?(add?u+v:Math.max(u,v)):a===1?u:a===2?v:0;}
 const gain=(i,v,a)=>(a&1?1+(i%2===0?v:1-v)*W:0)+(a&2?1+(i%2===0?1-v:v)*W:0);
 const best=a=>a.reduce((x,y)=>y[0]>x[0]+1e-12?y:x);
 const M=new Map();
 function exact(i,b,v,add){
  if(i===H)return [0,0];const k=[i,b,v,add].join();if(M.has(k))return M.get(k);
  const out=best(acts.filter(a=>spend(i,a,add)<=b).map(a=>{
   const r=b-spend(i,a,add),z=prob(v);
   return [gain(i,v,a)+(1-z)*exact(i+1,r,0,add)[0]+z*exact(i+1,r,1,add)[0],a];
  }));M.set(k,out);return out;
 }
 function roll(i,b,v){
  const D=new Map, f=(j,b)=>{
   if(j===H)return 0;const k=j*6+b;if(D.has(k))return D.get(k);
   const z=p+(v-p)*s**(j-i),r=Math.max(...acts.filter(a=>spend(j,a,false)<=b).map(a=>gain(j,z,a)+f(j+1,b-spend(j,a,false))));
   D.set(k,r);return r;
  };
  return best(acts.filter(a=>spend(i,a,false)<=b).map(a=>[gain(i,v,a)+f(i+1,b-spend(i,a,false)),a]))[1];
 }
 function evalPolicy(policy,add){
  const out=[0,0,0,0];let maxWall=0,paths=0;
  function walk(i,v,b,g,wall,service,probab){
   if(i===H){A(wall<=5&&b>=0,"wall cap");[g,wall,service,1].forEach((x,k)=>out[k]+=probab*x);maxWall=Math.max(maxWall,wall);paths++;return;}
   const a=policy(i,b,v),q=prob(v),c=spend(i,a,add),tw=spend(i,a,false),ts=spend(i,a,true);
   vals.forEach(v2=>{const z=probab*(v2?q:1-q);if(z)walk(i+1,v2,b-c,g+gain(i,v,a),wall+tw,service+ts,z);});
  }
  walk(0,0,5,0,0,0,1-p);walk(0,1,5,0,0,0,p);
  A(Math.abs(out[3]-1)<1e-10,"paths");return {gain:out[0],wall:out[1],service:out[2],maxWall,paths};
 }
 const a=evalPolicy((i,b,v)=>exact(i,b,v,false)[1],false),b=evalPolicy(roll,false),c=evalPolicy((i,b,v)=>exact(i,b,v,true)[1],true);
 A(Math.abs(a.gain-((1-p)*exact(0,5,0,false)[0]+p*exact(0,5,1,false)[0]))<1e-9&&a.gain>=Math.max(b.gain,c.gain)-1e-9,"forward oracle");
 return {a,b,c};
}
function run(old){
 A(old.archived===1008,"Q123 continuity");const rows=[];
 for(const p of [.15,.5,.85])for(const s of [0,.45,.85])for(const W of [2,5,9])for(const shape of [0,1,2]){
  const {a,b,c}=solve(p,s,W,shape);
  rows.push({p,s,W,shape,a,b,c,matched:Math.abs(a.wall-b.wall)<=.20+1e-10,gap:a.gain-b.gain,accountingGap:a.gain-c.gain});
 }
 const m=rows.filter(x=>x.matched);
 return {rows,summary:{n:rows.length,matched:m.length,at1:m.filter(x=>x.gap>=1).length,max:Math.max(...m.map(x=>x.gap)),maxAccounting:Math.max(...rows.map(x=>x.accountingGap)),sumAbove5:rows.filter(x=>x.a.service>5+1e-9).length,training:0,formal:0}};
}

const x=run(JSON.parse(readFileSync(new URL("../Q123-IDENTITY-RETRIEVAL-AUDIT/summary.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
