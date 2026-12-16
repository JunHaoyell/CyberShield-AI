import {readFileSync,writeFileSync} from 'node:fs';
function run(input){
 const map=new Map(),out=[];let checks=0,plans=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(`${a} != ${b}`);checks++;};
 const g=(a,b)=>b?g(b,a%b):a, f=(p,x)=>x?p:10-p;
 for(const x of input.filter(x=>x.spread)){const k=[x.n,x.bc,x.dc,x.w,x.p].join(",");if(!map.has(k))map.set(k,{});map.get(k)[x.sign]=x;}
 for(const pair of map.values()){
  const z=pair[-1],{n,bc,dc,w,p,q}=z,P=[[p-2,q+2],[p+2,q-2],[p-2,q-2],[p+2,q+2]];
  const L=(j,b,d)=>w*(j<n)+.2*(n-j)+bc*(1-b)+dc*(1-d),s0=[0,0,0,0,1,1,1,1];
  const A=s=>["a","b","d","x"].filter(a=>a==="a"?s[0]<n&&!s[3]:a==="b"?!s[1]:a==="d"?!s[2]:true);
  function obs(s,a,o,y){
    const [j,b,d,k,...m]=s, bi=a==="b"||a==="d", x=m.map((v,i)=>v*(k?f(P[i][0],o):10)*(bi?f(P[i][1],y):10)),d0=x.reduce(g);
    return {s:[j+o,a==="b"?y:b,a==="d"?y:d,Number(a==="a"),...x.map(v=>v/d0)],x};
  }
  const O=[z.oracle,pair[1].oracle];
  function solve(l){
   plans++;
   const prior=[l/2,l/2,(1-l)/2,(1-l)/2],M=new Map(),sum=x=>x.reduce((a,v,i)=>a+v*prior[i],0);
   function best(s,h){
    if(!h)return [0,"x"];
    const key=[...s,h].join(",");
    if(!M.has(key)){
     let r=[Infinity,"x"];
     for(const a of A(s)){
      let v=0;
      for(const o of s[3]?[0,1]:[0])for(const y of a==="b"||a==="d"?[0,1]:[0]){
       const {s:u,x}=obs(s,a,o,y),den=sum(x),pp=a==="a"?sum(x.map((v,i)=>v*P[i][0]))/(10*den):0;
       const loss=L(...u.slice(0,3)),physical=loss+pp*(L(u[0]+1,u[1],u[2])-loss);
       v+=den/(100*sum(s.slice(4)))*(physical+best(u,h-1)[0]);
      }
      if(v<r[0]-1e-12)r=[v,a];
     }M.set(key,r);
    }
    return M.get(key);
   }
   function physical(s,t,i,u,m){
    if(!t)return 0;const a=best(s,t)[1];let v=0;
    for(const y of a==="x"?[0]:[0,1]){
      const r=a==="x"?1:f(P[i][a==="a"?0:1],y)/10;
      const {s:x}=obs(s,a,s[3]?u:0,a==="b"||a==="d"?y:0);
      v+=m*r*L(x[0]+(a==="a"?y:0),x[1],x[2])+physical(x,t-1,i,a==="a"?y:0,m*r);
    }return v;
   }
   const x=P.map((_,i)=>physical(s0,5,i,0,.5)),r=[x[0]+x[1]-O[0],x[2]+x[3]-O[1]];
   eq(l*(x[0]+x[1])+(1-l)*(x[2]+x[3]),best(s0,5)[0]);
   if(Math.min(...r)<-1e-8)throw Error("known-model optimum");
   return {l,r,lower:l*r[0]+(1-l)*r[1]};
  }
  const a=solve(0),b=solve(1),mid=solve(.5);eq(a.r[1],0);eq(b.r[0],0);
  let lo=a,hi=b,lower=Math.max(0,a.lower,b.lower,mid.lower),upper=Math.min(...[a,b,mid].map(x=>Math.max(...x.r)));
  for(let it=0;it<16&&upper-lower>1e-6;it++){
   const c=solve((lo.l+hi.l)/2);lower=Math.max(lower,c.lower);upper=Math.min(upper,Math.max(...c.r));
   if(c.r[0]>c.r[1])lo=c;else hi=c;
   const D=lo.r[0]-lo.r[1],E=hi.r[1]-hi.r[0];
   if(D>=0&&E>=0&&D+E>1e-13){const m=E/(D+E);upper=Math.min(upper,m*lo.r[0]+(1-m)*hi.r[0]);}
  }
  if(lower>upper+1e-8)throw Error("certificate inverted");
  out.push({n,bc,dc,w,p,q,oracle:O,lower,upper,mid:mid.r,bracket:[lo,hi],downtime:.05});
 }
 // Check equality of single-type likelihoods (up to five repeated outcomes in a single trajectory).
 for(const p of [4,5,6])for(const n of [1,2,3,4,5])for(let bits=0;bits<(1<<n);bits++){
   const l=(sign,t)=>[0,1].reduce((z,j)=>{
     const prob=t===0?p+(j?2:-2):6+sign*(j?2:-2);
     return z+.5*Array.from({length:n},(_,i)=>f(prob,Boolean(bits&(1<<i)))/10).reduce((x,y)=>x*y,1);
   },0);eq(l(-1,0),l(1,0));eq(l(-1,1),l(1,1));
 }
 return {out,summary:{count:out.length,checks,plans,maxLower:Math.max(...out.map(x=>x.lower)),maxUpper:Math.max(...out.map(x=>x.upper)),maxWidth:Math.max(...out.map(x=>x.upper-x.lower)),positive:out.filter(x=>x.lower>1e-8).length,maxMid:Math.max(...out.flatMap(x=>x.mid))}};
}
const rows=Array.from({length:3},(_,i)=>JSON.parse(readFileSync(new URL('../Q190-PERSISTENT-REPAIR-DEPENDENCE/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();
const out=JSON.stringify(run(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
