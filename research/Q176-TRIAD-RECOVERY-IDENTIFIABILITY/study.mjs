import {writeFileSync} from "node:fs";
function run(){
 const rows=[];let capacityChecks=0, mobiusChecks=0, schedules=0, nodes=0;
 const eq=(a,b,l)=>{if(a!==b)throw Error(l+': '+a+' vs '+b);};
 const pop=i=>{let n=0;while(i){i&=i-1;n++;}return n;};
 const sub=(s,fn)=>{for(let i=s;;i=(i-1)&s){fn(i);if(i===0)break;}};
 for(const n of [4,5,6,7])for(const gamma of [1,2,4,8])for(const base of [0,1,3])for(const pair of [0,1,2]){
  const all=(1<<n)-1,tr=Array.from({length:all+1},(_,i)=>i).filter(i=>pop(i)===3),M=tr.length;
  for(const theta of tr){
   const f=s=>{const k=pop(s);return k*base+k*(k-1)/2*pair+((s&theta)===theta?gamma:0);};
   for(let s=0;s<=all;s++){
    const k=pop(s);
    if(k<=2)eq(f(s),k*base+k*(k-1)/2*pair,'calibration blind');
    for(let t=0;t<n;t++)if(!(s&(1<<t))){if(f(s|(1<<t))<f(s))throw Error('nonmonotone');capacityChecks++;}
    let m=0;sub(s,i=>{m+=(pop(s^i)%2?-1:1)*f(i)});
    eq(m,k===1?base:k===2?pair:s===theta?gamma:0,'Mobius coefficients');mobiusChecks++;
   }
  }
  for(const q of [0,1,2,4,8,16,32]){
   if(q>=M)continue;
   const wins=Math.min(q+1,M);
   // Random cyclic offset is enough for equal coverage over hidden triads.
   for(let hidden=0;hidden<M;hidden++){
    let hits=0;
    for(let start=0;start<M;start++){
     let pick=(start+q)%M;
     for(let j=0;j<q;j++)if((start+j)%M===hidden){pick=hidden;break;}
     if(pick===hidden)hits++;
     const runtimeDowntime=2+pop(tr[pick]);eq(runtimeDowntime,5,'hard cap');schedules++;
    }
    eq(hits,wins,'every latent equally covered');
   }
   rows.push({n,gamma,base,pair,q,triads:M,pairOnlyUnavoidableRegret:gamma*(M-1)/M,perfectTriadQueryRegret:gamma*(M-wins)/M,winChance:wins/M});
  }
 }
 // Exact decision-tree search for a subset oracle with individual candidate queries.
 for(const M of [4,10]){
  const memo=new Map();
  function optimum(mask,q){
   const b=pop(mask);if(b===0)return 0;if(q===0)return 1;
   const id=mask+':'+q;if(memo.has(id))return memo.get(id);
   let best=1;
   for(let i=0;i<M;i++)if((mask>>i)&1)best=Math.max(best,1+optimum(mask^(1<<i),q-1));
   memo.set(id,best);return best;
  }
  for(let q=0;q<M;q++)eq(optimum((1<<M)-1,q),q+1,'tree upper bound');nodes+=memo.size;
 }
 const strata=[...new Map(rows.map(x=>[[x.n,x.gamma,x.q].join(','),x])).values()];
 return {summary:{rows:rows.length,distinctStrata:strata.length,capacityChecks,mobiusChecks,schedules,nodes,blindGe1:strata.filter(x=>x.q===0&&x.pairOnlyUnavoidableRegret>=1).length,example:rows.find(x=>x.n===6&&x.gamma===4&&x.q===4)},rows};
}
const out=JSON.stringify(run())+"\n";
if (process.argv[2]) writeFileSync(process.argv[2],out); else process.stdout.write(out);
