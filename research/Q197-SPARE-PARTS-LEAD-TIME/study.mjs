import {writeFileSync} from 'node:fs';
function study(){
 const out=[];let checks=0;
 function eq(a,b){if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);checks++;}
 const acts=["a","b","o","x"];
 for(const lead of [1,2,3])for(const cap of [1,2])for(const pa of [.25,.55])for(const pb of [.2,.5])for(const ratio of [.55,1,1.6])for(const initial of [0,1]){
  const events=[[0,0,(1-pa)*(1-pb)],[0,1,(1-pa)*pb],[1,0,pa*(1-pb)],[1,1,pa*pb]];
  const L=(a,b)=>2*(a+ratio*b),s0=[1,0,initial,0], memo=new Map();
  const legal=([a,b,k,l],u)=>u==="a"?a&&k:u==="b"?b&&k:u==="o"?!l&&k<cap:true;
  function kernel([a,b,k,l],u){
   if(!legal([a,b,k,l],u))throw Error("invalid action");
   const n=u==="o"?lead:l;
   return events.map(([a0,b0,r])=>{
    const A=Number(a0||a&&u!=="a"),B=Number(b0||b&&u!=="b");
    const stock=k-(u==="a"||u==="b"?1:0)+(n===1?1:0);
    if(stock<0||stock>cap)throw Error("stock bound");
    return [[A,B,stock,Math.max(0,n-1)],L(A,B),r];
   });
  }
  function best(s,h){
   if(!h)return [0,"x"];
   const key=[...s,h].join(",");
   if(!memo.has(key)){
    let res=[Infinity,"x"];
    for(const u of acts.filter(a=>legal(s,a))){
     const value=kernel(s,u).reduce((z,[t,l,p])=>z+p*(l+best(t,h-1)[0]),0);
     if(value<res[0]-1e-12)res=[value,u];
    }memo.set(key,res);
   }return memo.get(key);
  }
  function score(policy){
   let mass=[{s:s0,m:1,v:0}];
   for(let h=5;h>0;h--){
    const n=[];
    for(const {s,m,v} of mass){
     const u=policy(s,h);
     const [a,b,k,l]=s, due=u==="o"?lead:l;
     if(!legal(s,u))throw Error("illegal");
     for(const [A,B,p] of events){
      const x=Math.max(A,u==="a"?0:a),y=Math.max(B,u==="b"?0:b);
      n.push({s:[x,y,k-Number(u==="a"||u==="b")+Number(due===1),Math.max(0,due-1)],m:m*p,v:v+L(x,y)});
     }
    }eq(n.reduce((s,x)=>s+x.m,0),1);mass=n;
   }
   return mass.reduce((s,x)=>s+x.m*x.v,0);
  }
  const exact=score((s,h)=>best(s,h)[1]);eq(exact,best(s0,5)[0]);
  const roll=[1,2,3,4].map(k=>score((s,h)=>best(s,Math.min(k,h))[1]));
  const base=[];
  for(const priority of ["ab","ba"])for(const early of [0,1])for(const buffer of [0,1,2]){
   const value=score((s,h)=>{
    const order=legal(s,"o")&&h>lead&&s[2]<=buffer;
    if(order&&early)return "o";
    return [...priority].find(u=>legal(s,u))??(order?"o":"x");
   });base.push({priority,early,buffer,value});
  }
  const staticRule=Math.min(...base.map(x=>x.value));
  const gap=Math.min(staticRule,...roll.slice(0,3))-exact;
  if(gap< -1e-9||roll[3]<exact-1e-9)throw Error("bound");
  out.push({lead,cap,pa,pb,ratio,initial,exact,roll,base,staticRule,gap,weak:roll[0]-exact,downtime:.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{count:out.length,checks,maxWeak:max("weak"),maxStrong:max("gap"),above:out.filter(x=>x.gap>=1-1e-9).length}};
}
const result=study();const key=x=>[x.cap,x.pa,x.pb,x.ratio,x.initial].join(',');const map=new Map(result.out.filter(x=>x.lead===1).map(x=>[key(x),x.exact]));const ds=result.out.filter(x=>x.lead===3).map(x=>x.exact-map.get(key(x)));result.leadEffect={min:Math.min(...ds),max:Math.max(...ds),count:ds.length};const out=JSON.stringify(result)+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
