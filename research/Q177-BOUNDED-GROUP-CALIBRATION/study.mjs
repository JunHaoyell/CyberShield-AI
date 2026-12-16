import {writeFileSync} from "node:fs";
function run(){
 const rows=[];let stateCount=0, checked=0;
 const eq=(a,b,m)=>{if(a!==b)throw Error(m+` ${a} ${b}`)};
 const pop=i=>{let n=0;while(i){i&=i-1;n++;}return n;};
 for(const M of [4,10])for(const cap of [1,2,3,5])for(const [sens,fpr] of [[10,0],[9,1],[8,2],[7,2],[9,3],[5,5]]){
  const pools=Array.from({length:(1<<M)-2},(_,i)=>i+1).filter(i=>pop(i)<=cap), mem=new Map();
  const splitter=(w,mask)=>[0,1].map(y=>w.map((v,i)=>{const p=(mask>>i)&1?sens:fpr;return v*(y?p:10-p)}));
  function dp(w,q,cache){
   if(q===0)return Math.max(...w);
   const s=cache?[...w].sort((a,b)=>b-a):w,key=q+':'+s.join();
   if(cache&&mem.has(key))return mem.get(key);
   let v=0;
   for(const a of pools){
    const [l,r]=splitter(s,a), win=dp(l,q-1,cache)+dp(r,q-1,cache); if(win>v)v=win;
   }
   if(cache)mem.set(key,v);return v;
  }
  function balance(w,q){
   if(q===0)return Math.max(...w);
   let choice=null, rank=[Infinity,Infinity];
   const sum=w.reduce((a,b)=>a+b,0);
   for(const a of pools){
    const inMass=w.reduce((v,x,i)=>v+(((a>>i)&1)?x:0),0);
    const [l,r]=splitter(w,a);
    const dist=Math.abs(2*inMass-sum), map=Math.max(...l)+Math.max(...r);
    if(dist<rank[0]||(dist===rank[0]&&-map<rank[1])){rank=[dist,-map];choice=[l,r];}
   }
   return balance(choice[0],q-1)+balance(choice[1],q-1);
  }
  function cyclic(q){
   let win=0;
   for(let reply=0;reply<2**q;reply++){
    let w=Array(M).fill(1);
    for(let t=0;t<q;t++)w=splitter(w,1<<t)[(reply>>t)&1];
    win+=Math.max(...w);
   }
   return win;
  }
  let bound=1;
  for(let q=0;q<=3;q++){
   if(q)bound=Math.min(M,bound+Math.min(cap,2**(q-1)));
   const den=M*10**q,w=Array(M).fill(1), opt=dp(w,q,true),bal=balance(w,q),one=cyclic(q);
   if(q<=2){eq(opt,dp(w,q,false),"unordered cache vs full decision tree");checked++;}
   if(sens===10&&fpr===0)eq(opt,bound*10**q,"tested pool cap formula");
   if(sens===fpr)eq(opt,10**q,"uninformative sensor");
   if(opt<one||opt<bal)throw Error("invalid policy order");
   if(opt>bound*10**q)throw Error("noise exceeds perfect capacity");
   rows.push({M,cap,sens,fpr,q,bound,opt:opt/den,bal:bal/den,individual:one/den,riskMarginVsBalanced:4*(opt-bal)/den,riskMarginVsIndividual:4*(opt-one)/den,pathwiseDowntime:2+3});
  }
  stateCount+=mem.size;
 }
 return {summary:{rows:rows.length,stateCount,checked,balancedMax:Math.max(...rows.map(r=>r.riskMarginVsBalanced)),balancedGe1:rows.filter(r=>r.riskMarginVsBalanced>=1).length,individualMax:Math.max(...rows.map(r=>r.riskMarginVsIndividual)),examples:rows.filter(r=>r.M===10&&r.cap===3&&r.q===3)},rows};
}
const out=JSON.stringify(run())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
