import {readFileSync,writeFileSync} from "node:fs";
function run(raw){
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const f=raw.filter(a=>a.lambda===5);
 ok(raw.length===1215&&f.length===243&&Math.max(...f.map(r=>r.miss-r.exact))===144480000,"archive consistency");
 const B=Array.from({length:25},()=>Array(25).fill(0n));
 for(let i=0;i<=24;i++){B[i][0]=B[i][i]=1n;for(let j=1;j<i;j++)B[i][j]=B[i-1][j-1]+B[i-1][j];}
 function calc(a,b,n){
  const u=[(10-a)*(10-b),a*(10-b),(10-a)*b,a*b].map(x=>10*x),
  t=Math.min(a,b),g=[10-Math.max(a,b),a-t,b-t,t].map(x=>100*x),v=u.map((z,i)=>(z+g[i])/2);
  for(const w of [u,v])ok(w.reduce((a,b)=>a+b,0)===1000&&w[1]+w[3]===100*a&&w[2]+w[3]===100*b,"margins");
  const powers=w=>w.map(x=>Array.from({length:n+1},(_,i)=>BigInt(x)**BigInt(i)));
  const [P,Q]=[powers(u),powers(v)], den=1000n**BigInt(n);
  let err0=0n,err1=0n, m0=0n,m1=0n;
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++)for(let k=0;k<=n-i-j;k++){
   const l=n-i-j-k, m=B[n][i]*B[n-i][j]*B[n-i-j][k];
   const w=P[0][i]*P[1][j]*P[2][k]*P[3][l], x=Q[0][i]*Q[1][j]*Q[2][k]*Q[3][l];
   m0+=m*w;m1+=m*x;
   if(x>w)err0+=m*w; else err1+=m*x;
  }
  let c=0n;for(let i=0;i<=n;i++){const prob=w=>B[n][i]*BigInt(w[3])**BigInt(i)*BigInt(1000-w[3])**BigInt(n-i);
   const x=prob(u),y=prob(v);c+=x<y?x:y;
  }
  ok(m0===den&&m1===den&&err0+err1<=c&&2n*c<=2n*den,"normalization/order");
  if(n===1)ok(Number(err0+err1)===u.reduce((a,b,i)=>a+Math.min(b,v[i]),0),"single-shot oracle");
  return {u,v,numerator:(err0+err1).toString(),denominator:(2n*den).toString(),error:Number(err0+err1)/Number(2n*den),coflipError:Number(c)/Number(2n*den),falseCorrelated:Number(err0)/Number(den),falseIndependent:Number(err1)/Number(den)};
 }
 const rows=[], best=[];
 for(const e of [1,2,3])for(const d of [2,3,4])for(const n of [1,4,8,16,24]){
  const rates=[e,e,e,d,e+1], options=[];
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)options.push({e,d,n,i,j,...calc(rates[i],rates[j],n)});
  rows.push(...options);
  options.sort((a,b)=>BigInt(a.numerator)<BigInt(b.numerator)?-1:BigInt(a.numerator)>BigInt(b.numerator)?1:0);
  best.push({...options[0],worst:options.at(-1).error});
 }
 const s={archive:raw.length,archivedDependentFixtures:f.length,total:rows.length,unpairedError:.5,byN:[1,4,8,16,24].map(n=>{const h=best.filter(r=>r.n===n);return {n,minBest:Math.min(...h.map(r=>r.error)),maxBest:Math.max(...h.map(r=>r.error)),atMost10:h.filter(r=>r.error<=.1).length,maxDiscard:Math.max(...h.map(r=>r.coflipError-r.error)),maxDirectional:Number(Math.max(...h.map(r=>Math.max(r.falseCorrelated,r.falseIndependent))))};}),formal:0,training:0};
 return {rows,best,summary:s};
}
const input=JSON.parse(readFileSync(new URL("../Q165-MARGINAL-MATCHED-SIGNAL-DEPENDENCE/results.json",import.meta.url),"utf8"));
const a=run(input),b=run(input);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({rows:a.rows,best:a.best},null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
