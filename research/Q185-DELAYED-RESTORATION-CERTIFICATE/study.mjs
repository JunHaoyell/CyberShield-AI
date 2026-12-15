import {readFileSync,writeFileSync} from 'node:fs';
function run(input){
 const assert=(ok,k)=>{if(!ok)throw Error(k);};
 let checks=0,pending=0;
 function close(a,b){assert(Math.abs(a-b)<1e-9,`${a} ${b}`);checks++;}
 const rows=[];
 for(const {n,bc,dc,g,w,p,q,exact:prev,rolls:prevRoll,priorities:prevPri} of input)for(const delay of [0,1,2]){
  const A=["a","b","d","x"];
  const L=(j,b,d)=>w*(j<n)+g*(n-j)+bc*(1-b)+dc*(1-d);
  const allowed=([j,b,d,k])=>A.filter(a=>a==="a"?j<n&&!k:a==="b"?!b:a==="d"?!d:true);
  const memo=new Map();
  function kernel(s,a){
   const [j,b,d,k]=s, now=a==="a"?delay+1:k, variants=a==="b"?[[b, d,1-q],[1,d,q]]:a==="d"?[[b,d,1-q],[b,1,q]]:[[b,d,1]];
   return variants.flatMap(([B,D,v])=>now===1?[[[j,B,D,0],L(j,B,D),v*(1-p)],[[j+1,B,D,0],L(j+1,B,D),v*p]]:
      [[[j,B,D,Math.max(0,now-1)],now?p*L(j+1,B,D)+(1-p)*L(j,B,D):L(j,B,D),v]]);
  }
  function opt(s,h){
   if(!h)return [0,"x"];
   const key=[...s,h].join(",");
   if(!memo.has(key)){
    let best=[Infinity,"x"];
    for(const a of allowed(s)){
     const v=kernel(s,a).reduce((z,[next,loss,p])=>z+p*(loss+opt(next,h-1)[0]),0);
     if(v<best[0]-1e-12)best=[v,a];
    } memo.set(key,best);
   }return memo.get(key);
  }
  // Physical outcome is drawn at attempt time; only certification reveals it.
  const s0=[0,0,0,0];
  function walk(pol){
   let mass=0;
   function dfs(j,b,d,k,u,h,m){
    if(m===0)return 0;if(!h){mass+=m;return 0;}
    const s=[j,b,d,k],a=pol(s,h);assert(allowed(s).includes(a),"illegal");
    if(k){pending++;assert(a!=="a","certificate bypass");}
    let value=0;
    for(const [good,r] of a==="a"?[[0,1-p],[1,p]]:a==="b"||a==="d"?[[0,1-q],[1,q]]:[[0,1]]){
     if(!r)continue;
     const B=a==="b"?good:b,D=a==="d"?good:d,N=a==="a"?delay+1:k,U=a==="a"?good:u;
     value+=m*r*L(j+U,B,D)+dfs(j+(N===1?U:0),B,D,Math.max(N-1,0),N>1?U:0,h-1,m*r);
    }return value;
   }
   const val=dfs(...s0,0,5,1);close(mass,1);return val;
  }
  const E=walk((s,t)=>opt(s,t)[1]);close(E,opt(s0,5)[0]);
  const R=[1,2,3,4].map(h=>walk((s,t)=>opt(s,Math.min(h,t))[1]));
  const P=["abd","adb","bad","bda","dab","dba"].map(order=>walk(s=>[...order,"x"].find(a=>allowed(s).includes(a))));
  if(!delay){close(E,prev);R.forEach((z,i)=>close(z,prevRoll[i]));P.forEach((z,i)=>close(z,prevPri[i][1]));}
  const G=Math.min(...R.slice(0,3),...P)-E;
  assert(G>=-1e-9,"bound");
  assert([...R,...P].every(z=>z>=E-1e-9),"comparison");
  rows.push({n,bc,dc,g,w,p,q,delay,E,R,P,G,costOfDelay:E-prev,downtime:0.05});
 }
 return {rows,checks,pending,by:[0,1,2].map(d=>{const a=rows.filter(r=>r.delay===d);return {delay:d,count:a.length,max:a.reduce((x,y)=>x.G>=y.G?x:y),worstCost:a.reduce((x,y)=>x.costOfDelay>=y.costOfDelay?x:y),hits:a.filter(x=>x.G>=1-1e-9).length};})};
}
const inputs=Array.from({length:9},(_,i)=>JSON.parse(readFileSync(new URL('../Q184-CERTIFIED-RESTORATION-CHAIN/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();
const result=JSON.stringify(run(inputs))+'\n'; if(process.argv[2])writeFileSync(process.argv[2],result);else console.log(result);
