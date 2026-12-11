import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-9;
function monotone(V){return V.every(a=>a.slice(2).every((x,i)=>x-a[i+1]<=a[i+1]-a[i]+eps));}
function greedy(V,B){
 const k=V.map(()=>0);let calls=0;
 for(let t=0;t<B;t++){
  let j=-1,m=-Infinity;
  for(let i=0;i<V.length;i++){let d=V[i][k[i]+1]-V[i][k[i]];calls++;if(d>m+1e-12){m=d;j=i;}}
  k[j]++;
 }
 return {k,v:k.reduce((s,x,i)=>s+V[i][x],0),calls};
}
function dp(V,B){
 let A=Array.from({length:B+1},(_,b)=>({v:b?-Infinity:0,k:[]}));
 for(const a of V)A=A.map((_,b)=>{
  let opt={v:-Infinity};
  for(let x=0;x<=b;x++){const z=A[b-x].v+a[x];if(z>opt.v)opt={v:z,k:[...A[b-x].k,x]};}
  return opt;
 });
 return A[B];
}
function brute(V,B){
 let n=0,max=-Infinity;
 function walk(i,b,g){
  if(i===V.length-1){max=Math.max(max,g+V[i][b]);n++;return;}
  for(let k=0;k<=b;k++)walk(i+1,b-k,g+V[i][k]);
 }walk(0,B,0);return {n,v:max};
}
function allocs(x){
 const {D,p,acc,s,m,early,w}=x,ps=[1-p,p];
 let v=-Infinity,normal=0,operations=0,enumPlans=0;
 for(let mask=0;mask<4;mask++)for(let e=0;e<=5;e++){
  const spent=e+s*((mask&1)+(mask>>1)),B=5-spent;if(B<0)continue;
  let val=e*early;
  for(const y of [0,1]){
   const M=ps.map((z,i)=>z*(y===i?acc:1-acc)),mass=M[0]+M[1],P=M.map(z=>z/mass);
   const V=[0,1,2].map(i=>Array.from({length:B+1},(_,k)=>i===2?.05*k:P[i]*w[i]*Math.min(D,k*(mask&(1<<i)?m:1))));
   const g=greedy(V,B),q=dp(V,B),r=brute(V,B);
   ck(monotone(V)&&Math.abs(g.v-q.v)<eps&&Math.abs(r.v-g.v)<eps,"concave recourse verification");
   ck(g.k.reduce((a,b)=>a+b,spent)===5,"5 percent pathwise");
   val+=mass*g.v;normal++;operations+=g.calls;enumPlans+=r.n;
  }
  v=Math.max(v,val);
 }
 ck(Math.abs(v-x.ex.ev)<eps,"Q075 archived exact value");
 return {v,normal,operations,enumPlans};
}
function run76(q){
 ck(q.length===648,"Q075 input");
 const clean=q.map(allocs),test=[];
 for(const B of [2,3,4,5])for(const t of [2,3,4])for(const R of [2,4,8])for(const p of [.3,.6,.9])for(const u of [.8,1.3,2.1]){
   const V=[[...Array(B+1)].map((_,k)=>k>=t?p*R:0),[...Array(B+1)].map((_,k)=>u*k),[...Array(B+1)].map((_,k)=>.05*k)];
   const concave=monotone(V),g=greedy(V,B),d=dp(V,B),b=brute(V,B),guard=concave?g:d;
   ck(Math.abs(guard.v-b.v)<eps&&guard.k.reduce((a,b)=>a+b,0)===B,"guarded exact");
   test.push({B,t,R,p,u,concave,g,d,gap:d.v-g.v});
 }
 const max=test.reduce((a,b)=>a.gap>=b.gap?a:b),sum=k=>clean.reduce((a,b)=>a+b[k],0);
 return {n:clean.length,clean,conditional:sum("normal"),operations:sum("operations"),enumPlans:sum("enumPlans"),
  boundary:{n:test.length,failures:test.filter(x=>x.gap>eps).length,largest:max,test},formal:0,training:0};
}

const q=[50,70,90].flatMap(i=>JSON.parse(readFileSync(new URL("../Q075-IRREVERSIBLE-SETUP-RECOURSE/results-"+i+".json",import.meta.url),"utf8")));console.log(JSON.stringify(run76(q),null,2));
