import {readFileSync,writeFileSync} from 'node:fs';
function run(old){
 const out=[];let checks=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);checks++;};
 const opts=["a","b","o","x"];
 const key=x=>[x.lead,x.cap,x.pa,x.pb,x.ratio,x.initial].join(",");
 const archive=new Map(old.map(x=>[key(x),x]));
 for(const pair of [[1,3],[2,4]])for(const cap of [1,2])for(const pa of [.25,.55])for(const pb of [.2,.5])for(const ratio of [.55,1,1.6])for(const initial of [0,1])for(const chance of [.25,.5,.75,1]){
  const [short,long]=pair, dist=chance===1?[[short,1]]:[[short,chance],[long,1-chance]];
  const ev=[[0,0,(1-pa)*(1-pb)],[0,1,(1-pa)*pb],[1,0,pa*(1-pb)],[1,1,pa*pb]];
  const S0=[1,0,initial,0], L=(a,b)=>2*(a+ratio*b);
  const legal=([a,b,k,l],u)=>u==="a"?a&&k:u==="b"?b&&k:u==="o"?!l&&k<cap:true;
  const pending=(l,u,visible)=>{
   if(u==="o")return visible?dist.map(([t,p])=>[Math.max(t-1,0),Number(t===1),p]):
    [[0,1,dist.filter(([t])=>t===1).reduce((s,x)=>s+x[1],0)],
     [1,0,dist.filter(([t])=>t>1).reduce((s,x)=>s+x[1],0)]].filter(x=>x[2]>0);
   if(!l)return [[0,0,1]];
   if(visible)return [[l-1,Number(l===1),1]];
   const rem=dist.filter(([t])=>t>l), den=rem.reduce((s,x)=>s+x[1],0);
   if(!den)throw Error("impossible opaque age");
   const p=rem.filter(([t])=>t===l+1).reduce((s,x)=>s+x[1],0)/den;
   return [[0,1,p],[l+1,0,1-p]].filter(x=>x[2]>0);
  };
  const memo=new Map();
  function best(s,h,V){
   if(!h)return [0,"x"];
   const k=[...s,h,V].join(",");
   if(!memo.has(k)){
    let z=[Infinity,"x"];const [a,b,n,l]=s;
    for(const u of opts.filter(u=>legal(s,u))){
     let v=0;
     for(const [m,inc,p] of pending(l,u,V))for(const [d,e,q] of ev){
      const A=Math.max(d,u==="a"?0:a),B=Math.max(e,u==="b"?0:b),
        stock=n-Number(u==="a"||u==="b")+inc;
      if(stock<0||stock>cap)throw Error("stock");
      v+=p*q*(L(A,B)+best([A,B,stock,m],h-1,V)[0]);
     }
     if(v<z[0]-1e-12)z=[v,u];
    }memo.set(k,z);
   }return memo.get(k);
  }
  function score(V,look){
   let mass=0;
   function follow(a,b,k,r,age,h,m){
    if(!h){mass+=m;return 0;}
    const s=[a,b,k,V?r:age],u=best(s,Math.min(look,h),V)[1];
    let v=0;
    for(const [t,p] of u==="o"?dist:[[r,1]])for(const [d,e,q] of ev){
     const A=Math.max(d,u==="a"?0:a),B=Math.max(e,u==="b"?0:b),w=m*p*q;
     const next=Math.max(0,t-1), stock=k-Number(u==="a"||u==="b")+Number(t===1);
     v+=w*L(A,B)+follow(A,B,stock,next,next?(u==="o"?1:age+1):0,h-1,w);
    }return v;
   }
   const z=follow(...S0,0,5,1);eq(mass,1);return z;
  }
  const opaque=score(false,5),visible=score(true,5);eq(opaque,best(S0,5,false)[0]);eq(visible,best(S0,5,true)[0]);
  if(short===1||chance===1)eq(opaque,visible);
  if(chance===1&&short===1)eq(opaque,archive.get(key({lead:short,cap,pa,pb,ratio,initial})).exact);
  const rollO=[1,2,3].map(h=>score(false,h)),rollV=[1,2,3].map(h=>score(true,h)),
    gain=opaque-visible,margin=Math.min(...rollV)-visible;
  if(gain< -1e-9||margin< -1e-9)throw Error("bound");
  out.push({pair,cap,pa,pb,ratio,initial,chance,opaque,visible,rollO,rollV,gain,margin,downtime:.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,maxGain:max("gain"),maxRollingMargin:max("margin"),
   etaCases:out.filter(x=>x.gain>1e-9).length,
   etaHits:out.filter(x=>x.gain>=1-1e-9).length,
   rollingHits:out.filter(x=>x.margin>=1-1e-9).length}};
}
function target(old){
 const out=[];let checks=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-9)throw Error(`${a} != ${b}`);checks++;};
 const opts=["a","b","o","x"];
 const key=x=>[x.lead,x.cap,x.pa,x.pb,x.ratio,x.initial].join(",");
 const archive=new Map(old.map(x=>[key(x),x]));
 for(const pair of [[1,3],[2,4]])for(const cap of [1,2])for(const pa of [.25,.55])for(const pb of [.2,.5])for(const ratio of [.55,1,1.6])for(const initial of [0,1])for(const chance of [.25,.5,.75,1]){
  if(pair[0]!==2||cap!==2||pa!==.25||pb!==.2||ratio!==1.6||initial!==1||chance!==.25)continue;
  const [short,long]=pair, dist=chance===1?[[short,1]]:[[short,chance],[long,1-chance]];
  const ev=[[0,0,(1-pa)*(1-pb)],[0,1,(1-pa)*pb],[1,0,pa*(1-pb)],[1,1,pa*pb]];
  const S0=[1,0,initial,0], L=(a,b)=>2*(a+ratio*b);
  const legal=([a,b,k,l],u)=>u==="a"?a&&k:u==="b"?b&&k:u==="o"?!l&&k<cap:true;
  const pending=(l,u,visible)=>{
   if(u==="o")return visible?dist.map(([t,p])=>[Math.max(t-1,0),Number(t===1),p]):
    [[0,1,dist.filter(([t])=>t===1).reduce((s,x)=>s+x[1],0)],
     [1,0,dist.filter(([t])=>t>1).reduce((s,x)=>s+x[1],0)]].filter(x=>x[2]>0);
   if(!l)return [[0,0,1]];
   if(visible)return [[l-1,Number(l===1),1]];
   const rem=dist.filter(([t])=>t>l), den=rem.reduce((s,x)=>s+x[1],0);
   if(!den)throw Error("impossible opaque age");
   const p=rem.filter(([t])=>t===l+1).reduce((s,x)=>s+x[1],0)/den;
   return [[0,1,p],[l+1,0,1-p]].filter(x=>x[2]>0);
  };
  const memo=new Map();
  function best(s,h,V){
   if(!h)return [0,"x"];
   const k=[...s,h,V].join(",");
   if(!memo.has(k)){
    let z=[Infinity,"x"];const [a,b,n,l]=s;
    for(const u of opts.filter(u=>legal(s,u))){
     let v=0;
     for(const [m,inc,p] of pending(l,u,V))for(const [d,e,q] of ev){
      const A=Math.max(d,u==="a"?0:a),B=Math.max(e,u==="b"?0:b),
        stock=n-Number(u==="a"||u==="b")+inc;
      if(stock<0||stock>cap)throw Error("stock");
      v+=p*q*(L(A,B)+best([A,B,stock,m],h-1,V)[0]);
     }
     if(v<z[0]-1e-12)z=[v,u];
    }memo.set(k,z);
   }return memo.get(k);
  }
  function score(V,look,rule){
   let mass=0;
   function follow(a,b,k,r,age,h,m){
    if(!h){mass+=m;return 0;}
    const s=[a,b,k,V?r:age],u=rule?rule(s,h):best(s,Math.min(look,h),V)[1];
    let v=0;
    for(const [t,p] of u==="o"?dist:[[r,1]])for(const [d,e,q] of ev){
     const A=Math.max(d,u==="a"?0:a),B=Math.max(e,u==="b"?0:b),w=m*p*q;
     const next=Math.max(0,t-1), stock=k-Number(u==="a"||u==="b")+Number(t===1);
     v+=w*L(A,B)+follow(A,B,stock,next,next?(u==="o"?1:age+1):0,h-1,w);
    }return v;
   }
   const z=follow(...S0,0,5,1);eq(mass,1);return z;
  }
  const opaque=score(false,5),visible=score(true,5);eq(opaque,best(S0,5,false)[0]);eq(visible,best(S0,5,true)[0]);
  if(short===1||chance===1)eq(opaque,visible);
  if(chance===1&&short===1)eq(opaque,archive.get(key({lead:short,cap,pa,pb,ratio,initial})).exact);
  const rollO=[1,2,3].map(h=>score(false,h)),rollV=[1,2,3].map(h=>score(true,h)),
    gain=opaque-visible,margin=Math.min(...rollV)-visible;
  if(gain< -1e-9||margin< -1e-9)throw Error("bound");
  const fixed=[...["ab","ba"]].flatMap(priority=>[false,true].flatMap(early=>[0,1].map(buffer=>({priority,early,buffer,value:score(true,5,(s,h)=>{const order=legal(s,"o")&&h>=3&&s[2]<=buffer;return early&&order?"o":[...priority].find(a=>legal(s,a))??(order?"o":"x");})}))));
  const roll4=score(true,4);
  out.push({fixed,roll4,strongGap:Math.min(roll4,...fixed.map(x=>x.value))-visible,pair,cap,pa,pb,ratio,initial,chance,opaque,visible,rollO,rollV,gain,margin,downtime:.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,maxGain:max("gain"),maxRollingMargin:max("margin"),
   etaCases:out.filter(x=>x.gain>1e-9).length,
   etaHits:out.filter(x=>x.gain>=1-1e-9).length,
   rollingHits:out.filter(x=>x.margin>=1-1e-9).length}};
}
const prev=JSON.parse(readFileSync(new URL('../Q197-SPARE-PARTS-LEAD-TIME/results.json',import.meta.url),'utf8'));const out=JSON.stringify({full:run(prev),refine:target([])})+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
