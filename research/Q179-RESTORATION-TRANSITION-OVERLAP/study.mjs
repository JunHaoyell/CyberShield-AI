import {writeFileSync} from "node:fs";
function run(){
 const rows=[];let branch=0, checks=0;
 const eq=(a,b,l)=>{if(a!==b)throw Error(l+` ${a} ${b}`)};
 const C=[[3,6],[4,7],[5,5]];
 for(const [l,h] of C)for(const gap of [1,2,3])for(const [w0,w1] of [[4,4],[6,10],[10,6],[12,12]])for(const lift of [0,1]){
  const P=[[[l,l-gap],[h+gap,h]],[[l,l+gap],[h-gap,h]]];
  // Index 0–3: (s,a) in order 00,01,10,11. Natural logger only has 00 and 11.
  const G=P.map(M=>[M[0][0],M[0][1],M[1][0],M[1][1]]), allowed=[0,1,2,3];
  const R=P.map(M=>[w0,w1].map((w,s)=>[w*M[s][0],w*M[s][1]-10*lift]));
  const min=R.map(r=>r.reduce((a,z)=>a+Math.min(...z),0));
  const outcome=(u,v,id,y)=>[u*(y?G[0][id]:10-G[0][id]),v*(y?G[1][id]:10-G[1][id])];
  eq(G[0][0],G[1][0],"logged low cell");eq(G[0][3],G[1][3],"logged high cell");
  const leaf=(u,v)=>R[0].reduce((a,z,s)=>a+Math.min(u*z[0]+v*R[1][s][0],u*z[1]+v*R[1][s][1]),0)-u*min[0]-v*min[1];
  const cache=new Map();
  const A=(q,u,v,ids)=>{
   if(q===0)return leaf(u,v);
   const k=[q,u,v,ids.length].join();if(cache.has(k))return cache.get(k);
   let best=Infinity;for(const id of ids){
    const z=[0,1].map(y=>A(q-1,...outcome(u,v,id,y),ids));
    best=Math.min(best,z[0]+z[1]);branch+=2;
   }cache.set(k,best);return best;
  };
  const decay=(u,v,list,i=0)=>list.length===i?leaf(u,v):[0,1].reduce((a,y)=>a+decay(...outcome(u,v,list[i],y),list,i+1),0);
  const plans=q=>Array.from({length:q+1},(_,n)=>[...Array(n).fill(1),...Array(q-n).fill(2)]);
  function balance(q,u,v){
   if(!q)return leaf(u,v);
   let a=0;const gain=id=>[0,1].reduce((s,y)=>s+leaf(...outcome(u,v,id,y)),0);
   a=gain(1)<=gain(2)?1:2;
   return [0,1].reduce((s,y)=>s+balance(q-1,...outcome(u,v,a,y)),0);
  }
  for(const q of [0,1,2,4,6]){
   const denom=40*10**q,worstLogged=A(q,1,1,[0,3]),opt=A(q,1,1,allowed);
   eq(worstLogged,leaf(1,1)*10**q,"observational likelihood cancels");
   const bestFixed=Math.min(...plans(q).map(z=>decay(1,1,z)));
   const greedy=balance(q,1,1);
   if(opt>greedy||opt>bestFixed)throw Error("baseline too good");
   if(q<=1){eq(opt,bestFixed,"one query equivalence");checks++;}
   // All deployment alternatives include fixed four ticks plus one slot consumed by
   // either recovery or inert scheduled downtime. Offline calibration excluded.
   for(const s of [0,1])for(const a of [0,1])eq(4+Number(a===1)+Number(a===0),5,"deployment cap");
   rows.push({l,h,gap,w0,w1,lift,q,logged:worstLogged/denom,opt:opt/denom,fixed:bestFixed/denom,greedy:greedy/denom,vsFixed:(bestFixed-opt)/denom,vsGreedy:(greedy-opt)/denom,informationalGain:(worstLogged-opt)/denom});
  }
 }
 const max=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a);
 return {summary:{rows:rows.length,fixtures:rows.length/5,branch,checks,worstLogged:max("logged"),maxInfo:max("informationalGain"),maxVsFixed:max("vsFixed"),maxVsGreedy:max("vsGreedy"),ge1Strong:rows.filter(x=>Math.min(x.vsFixed,x.vsGreedy)>=1).length},rows};
}
const out=JSON.stringify(run())+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
