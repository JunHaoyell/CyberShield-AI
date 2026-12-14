import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},bin=(n,p)=>{let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;};
function model(r,cap){
 const {p,s,spread,order,times}=r,N=times.length,w=times.flatMap(t=>[t,t+1]),K=2*N,Z=1<<K;
 const prob=v=>p+s*(v-p),reward=(i,v)=>order[i]+spread*v;
 const hp=(v,t)=>v===t?.75:.25,odds=b=>1/(1+3**(-b)),next=(m,i,d)=>m|(((1<<d)-1)<<(2*i));
 const cache=new Map;function good(m){if(cache.has(m))return cache.get(m);const a=w.filter((_,i)=>m&(1<<i));let l=0,f=a.length<=5;for(let j=0;j<a.length;j++){while(a[j]-a[l]>=20)l++;if(j-l+1>cap)f=false;}cache.set(m,f);return f;}
 const allowed=(i,m)=>good(next(m,i,2));
 const M=new Map;
 const id=(i,m,v,b)=>((i*Z+m)*2+v)+"|"+b;
 function choose(i,m,v,b,active){
  if(i===N)return [0,0];
  const k=id(i,m,v,b)+"|"+Number(active);if(M.has(k))return M.get(k);
  const z=prob(v),follow=(m,b)=>(1-z)*choose(i+1,m,0,b,active)[0]+z*choose(i+1,m,1,b,active)[0];
  const p=odds(b),h=p*hp(v,1)+(1-p)*hp(v,0),shift=v?1:-1;
  const no=follow(m,b),yes=allowed(i,m)?reward(i,v)+(1-h)*follow(next(m,i,1),b-(active?shift:0))+h*follow(next(m,i,2),b+(active?shift:0)):-Infinity;
  const out=yes>no+1e-12?[yes,1]:[no,0];M.set(k,out);return out;
 }
 function evalPolicy(start,t,mode){
  const F=new Map;
  function walk(i,m,v,b){
   if(i===N){A(good(m),"pathwise hard cap");return [0,w.filter((_,i)=>m&(1<<i)).length];}
   const k=id(i,m,v,b);if(F.has(k))return F.get(k);
   const aa=choose(i,m,v,mode==="prior"?0:b,mode==="bayes")[1];
   if(aa)A(allowed(i,m),"same precheck");
   const h=hp(v,t),z=prob(v),shift=v?1:-1;
   let x=aa*reward(i,v),y=0;
   for(const [d,u] of aa?[[1,1-h],[2,h]]:[[0,1]])for(const [j,k] of [[0,1-z],[1,z]]){
    const f=walk(i+1,next(m,i,d),j,b+(d?(d===2?shift:-shift):0));x+=u*k*f[0];y+=u*k*f[1];
   }
   const out=[x,y];F.set(k,out);return out;
  }
  const a=walk(0,0,0,start),b=walk(0,0,1,start);return a.map((x,i)=>(1-p)*x+p*b[i]);
 }
 return {choose,evalPolicy,odds};
}
function run(base,old){
 const eligible=old.filter(x=>x.h===.25&&[2,3].includes(x.cap));
 const distinct=[...new Set(eligible.map(x=>x.i))];
 const rows=[];
 for(const x of eligible.filter(x=>distinct.indexOf(x.i)%4===0)){
  const r=base[x.i],f=model(r,x.cap);
  for(const n of [0,2,4]){
   // Each stratum contributes n Bernoulli indications of type 1, after recoding.
   const a=[bin(2*n,.25),bin(2*n,.75)],y=Array.from({length:3},()=>[0,0]),error=[0,0];let mass=0;
   for(let j=0;j<=2*n;j++){
    const b=2*(j-n),p=f.odds(b);
    const expected=(1-r.p)*f.choose(0,0,0,b,true)[0]+r.p*f.choose(0,0,1,b,true)[0];
    const [l,m]=[0,1].map(t=>f.evalPolicy(b,t,"bayes")[0]);
    A(Math.abs((1-p)*l+p*m-expected)<1e-9,"posterior physical-replay agreement");
    for(const t of [0,1]){
     const z=.5*a[t][j];mass+=z;
     for(const [i,policy] of ["prior","rolling","bayes"].entries()){
      const v=f.evalPolicy(b,t,policy);for(let k=0;k<2;k++)y[i][k]+=z*v[k];
     }
    }
   }
   A(Math.abs(mass-1)<1e-10&&y[2][0]+1e-9>=Math.max(y[0][0],y[1][0]),"bayes guarantee");
   rows.push({index:x.i,cap:x.cap,n,prior:y[0],rolling:y[1],bayes:y[2],gain:y[2][0]-y[1][0],meanGap:y[2][1]-y[1][1]});
  }
 }
 const max=a=>a.reduce((x,y)=>y.gain>x.gain?y:x);
 return {rows,summary:{n:rows.length,slices:[0,2,4].map(n=>{const r=rows.filter(x=>x.n===n),m=r.filter(x=>Math.abs(x.meanGap)<=.20+1e-10);return {n,rows:r.length,matched:m.length,at1:r.filter(x=>x.gain>=1).length,max:max(r),maxMatched:m.length?max(m):null};}),training:0,formal:0}};
}

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));const a=run(read("../Q105-ROLLING-DOWNTIME-CAP/results.json"),read("../Q107-STOCHASTIC-ROLLING-COMPARATOR/results.json"));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
