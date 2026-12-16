import {writeFileSync} from "node:fs";
function run(table){
 const out=[];let enumerated=0, branches=0;
 const eq=(a,b,l)=>{if(a!==b)throw Error(l+" "+a+" "+b);};
 const levels=[0,2,5,8,10], pairs=[[[5,5],[10,10]],[[5,9],[9,5]],[[6,5],[8,10]],[[9,8],[9,8]]];
 const key=(x)=>x.join(',');
 for(const [profile,A] of table.entries())for(const p of [2,5,8])for(const [family,Q] of pairs.entries())for(const c0 of levels)for(const c1 of levels){
  const T=A.length,W=[10-p,p],C=[c0,c1];
  const benefit=(t,a,m)=>a===m?A[t][m]:Math.floor(A[t][m]/3);
  const likelihood=(a,k,m,y)=>m===y?Q[k][a]:10-Q[k][a];
  const cond=(a,m,y)=> (10-C[m])*likelihood(a,0,m,y)+C[m]*likelihood(a,1,m,y);
  const marg=W[0]*C[0]+W[1]*C[1];
  const indep=(a,m,y)=>(100-marg)*likelihood(a,0,m,y)+marg*likelihood(a,1,m,y);
  const score=(t,a,w)=>W.reduce((s,_,m)=>s+w[m]*benefit(t,a,m),0);
  const options=(t)=> Array.from({length:T-1-t},(_,i)=>[[i+1+t,0],[i+1+t,1]]).flat();
  const best=(opts,fn)=>{let winner=opts[0],top=fn(winner);for(const opt of opts.slice(1)){const x=fn(opt);if(x>top){winner=opt;top=x;}}return [winner,top];};
  function compact(lik, scale){
   const policies=[];
   for(let t=0;t<T-1;t++)for(const a of [0,1]){
    const op=options(t);
    const z=[0,1].map(y=>best(op,([j,b])=>score(j,b,W.map((w,m)=>w*lik(a,m,y)))));
    policies.push({p:[t,a,...z[0][0],...z[1][0]],v:score(t,a,W)*scale+z[0][1]+z[1][1]});
   }
   return best(policies,o=>o.v)[0];
  }
  function trueValue([t,a,t0,a0,t1,a1]){
   let x=0;for(const m of [0,1])for(const k of [0,1])for(const y of [0,1]){
    const u=y?t1:t0,b=y?a1:a0;if(!(u>t&&u<T))throw Error("path timing");
    x+=W[m]*(k?C[m]:10-C[m])*likelihood(a,k,m,y)*(benefit(t,a,m)+benefit(u,b,m));branches++;
   }return x;
  }
  let top=-Infinity;
  for(let t=0;t<T-1;t++)for(const a of [0,1])for(const x of options(t))for(const y of options(t)){
   top=Math.max(top,trueValue([t,a,...x,...y]));enumerated++;
  }
  const exact=compact(cond,100), wrong=compact(indep,1000);eq(exact.v,top,"oracle vs conditional reduction");eq(exact.v,trueValue(exact.p),"actual policy");
  const gap=top-trueValue(wrong.p);
  if(gap<0)throw Error("negative regret");
  if(c0===c1||family===3){eq(gap,0,"no informative correlation");eq(key(exact.p),key(wrong.p),"canonical policy");}
  out.push({profile,p,family,c0,c1,gap:gap/1000,conditional:top/1000,plain:wrong.v/10000,optimalPolicy:exact.p,unconditionalPolicy:wrong.p});
 }
 const witness={persistentPosterior:5/6,independentPosterior:9/10,benefitThreshold:7/8};
 if(!(witness.persistentPosterior<witness.benefitThreshold&&witness.independentPosterior>witness.benefitThreshold))throw Error("two report witness");
 return {table,levels,pairs,witness,out,summary:{fixtures:out.length,enumerated,branches,independent:out.filter(x=>x.c0===x.c1).length,correlated:out.filter(x=>x.c0!==x.c1).length,damaged:out.filter(x=>x.gap>0).length,ge1:out.filter(x=>x.gap>=1).length,worst:out.reduce((a,b)=>a.gap>=b.gap?a:b)}};
}
const table=[[[2,1],[2,2],[9,2],[2,4],[1,9],[5,5]],[[2,2],[3,3],[10,1],[1,10],[1,2],[2,1]],[[1,3],[4,1],[2,8],[6,2],[2,6],[5,5]],[[1,1],[3,3],[4,4],[5,5],[6,6],[7,7]],[[2,2],[4,4],[3,6],[6,3],[4,4],[2,2]],[[2,4],[6,1],[5,2],[3,5],[1,8],[6,2]]];
const result=JSON.stringify(run(table))+"\n";
if(process.argv[2])writeFileSync(process.argv[2],result);else process.stdout.write(result);
