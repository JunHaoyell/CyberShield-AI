import {readFileSync,writeFileSync} from "node:fs";
function run(old){
 const assert=(x,m)=>{if(!x)throw Error(m)};
 assert(old.groups.fullSupport.histories===34830,"continuity");
 const seq=n=>Array.from({length:n},(_,i)=>i), W=seq(8), Q=seq(5), rows=[];
 for(const p of [3,5,7])for(const q of [3,5,7])for(const m of [0,1,2])for(const e of [1,2,3])for(const d of [2,3,4]){
  const bit=(x,i)=>x>>i&1;
  const Y=W.map(x=>{const a=bit(x,0),b=bit(x,1),c=bit(x,2);return m===0?a^b^c:m===1?(c?b:a):Number(a+b+c>=2)});
  const P=W.map(x=>(bit(x,0)?p:10-p)*(bit(x,1)?q:10-q)*5);
  const L=W.map(x=>Q.map(i=>{const b=[bit(x,0),bit(x,1),bit(x,2),Y[x],bit(x,0)^bit(x,1)][i], n=i===3?d:i===4?e+1:e;return b?[n,10-n]:[10-n,n]}));
  // State encodes each sensor's evidence as ternary digit: unknown, 0, 1.
  const pow=Q.map(i=>3**i), A=seq(243).map(s=>Q.filter(i=>Math.floor(s/pow[i])%3===0));
  const loss=Array(243), act=Array(243), cache=Array.from({length:4},()=>Array(243));
  for(let s=0;s<243;s++){
   const mass=[0,0];for(const x of W){let v=P[x];for(const i of Q){const b=Math.floor(s/pow[i])%3;if(b)v*=L[x][i][b-1];}mass[Y[x]]+=v;}
   act[s]=Number(mass[1]>mass[0]);loss[s]=Math.min(...mass);
  }
  function dp(s,k){
   if(!k)return [loss[s],-1];
   if(cache[k][s])return cache[k][s];
   let best=[Infinity,-1];for(const i of A[s]){const v=dp(s+pow[i],k-1)[0]+dp(s+2*pow[i],k-1)[0];if(v<best[0])best=[v,i];}
   return cache[k][s]=best;
  }
  const fixedSearch=(s,ix)=>ix.length?fixedSearch(s+pow[ix[0]],ix.slice(1))+fixedSearch(s+2*pow[ix[0]],ix.slice(1)):loss[s];
  let bestFixed=[Infinity,[]];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)for(let k=j+1;k<5;k++){const f=[i,j,k],v=fixedSearch(0,f);if(v<bestFixed[0])bestFixed=[v,f];}
  const ans={full:0,fixed:0,rolling2:0,greedy:0};
  let z=0;for(const x of W)for(let g=0;g<32;g++){
   const prob=Q.reduce((z,i)=>z*L[x][i][bit(g,i)],P[x]);z+=prob;
   for(const [name,look] of [["full",3],["fixed",0],["rolling2",2],["greedy",1]]){
    let s=0,down=1;
    for(let t=3;t>0;t--){const i=look?dp(s,Math.min(t,look))[1]:bestFixed[1][3-t];assert(A[s].includes(i),"sensor already used");s+=(1+bit(g,i))*pow[i];down++;}
    assert(down+1===5,"hard cap");if(act[s]!==Y[x])ans[name]+=prob;
   }
  }
  assert(z===100000000&&ans.full===100*dp(0,3)[0]&&ans.fixed===100*bestFixed[0]&&Object.values(ans).every(v=>v>=ans.full),"independent replay");
  rows.push({p,q,m,e,d,...ans,riskDenominator:10000000,dt:5});
 }
 const summary=rr=>Object.fromEntries(["fixed","rolling2","greedy"].map(k=>[k,{max:Math.max(...rr.map(r=>r[k]-r.full))/1e7,at1:rr.filter(r=>r[k]-r.full>=1e7).length,ties:rr.filter(r=>r[k]===r.full).length}]));
 return {rows,summary:{fixtures:rows.length,overall:summary(rows),byMode:[0,1,2].map(i=>summary(rows.filter(r=>r.m===i))),replayPerPolicyPerFixture:256,formal:0,training:0}};
}
const o=JSON.parse(readFileSync(new URL("../Q163-NOISY-DIAGNOSTIC-SUPPORT/summary.json",import.meta.url),"utf8"));
const a=run(o),b=run(o);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
