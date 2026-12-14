import {readFileSync,writeFileSync} from "node:fs";
const D=10000n,H=5,F=100n;
const f=x=>{const n=Math.round(x*100);if(Math.abs(n/100-x)>1e-12)throw Error("off rational grid");return BigInt(n)};
const abs=x=>x<0n?-x:x;
function calc(r){
 const h=f(r.h),g=f(r.g),p=f(r.pen), w=r.w.map(BigInt), s=(a,z)=>50n+(a===z?g:-g);
 const obs=r.noise.map((n,a)=>[0,1].map(z=>{const k=f(n),j=(F-2n*k)*s(a,z);if(j%F!==0n)throw Error("off report grid");return k+j/F}));
 function move(m,a,y){
   let q0,q1;if(y===null){q0=m[0]*F;q1=m[1]*F}else{
    q0=m[0]*(y?obs[a][0]:F-obs[a][0]);q1=m[1]*(y?obs[a][1]:F-obs[a][1]);
   }
   return [q0*(F-h),q1*F+q0*h];
 }
 function pair(t,m,k){
  const pow=D**BigInt(H-t-1);
  return [0,1].map(a=>{
   const imm=pow*(m[0]*(w[t]*s(a,0)-BigInt(a)*p)+m[1]*(w[t]*s(a,1)-BigInt(a)*p));
   if(t===H-1)return imm;
   if(k===0)return imm+best(pair(t+1,move(m,a,null),0));
   return imm+[0,1].reduce((u,y)=>u+best(pair(t+1,move(m,a,y),k-1)),0n);
  });
 }
 const choose=x=>Number(x[1]>x[0]),best=x=>x[choose(x)];
 const root=pair(0,[1n,0n],4), den=F*D**4n;
 let nodes=0,strict=0,off=0,witness=null,ties=0;
 function walk(t,m,path,on){
   const full=pair(t,m,H-t-1), short=pair(t,m,2), a=choose(short), diff=best(full)-full[a], prob=m[0]+m[1];
   if(prob===0n)return 0n;
   nodes++;
   if(short[0]===short[1])ties++;
   if(diff>0n){strict++;if(!on)off++;const denominator=F*D**BigInt(H-t-1)*prob;
    if(!witness||diff*BigInt(witness.denominator)>BigInt(witness.numerator)*denominator)witness={path,chosen:a,optimal:choose(full),numerator:String(diff),denominator:String(denominator),conditionalRiskGap:Number(diff)/Number(denominator)};
   }
   const imm=D**BigInt(H-t-1)*(m[0]*(w[t]*s(a,0)-BigInt(a)*p)+m[1]*(w[t]*s(a,1)-BigInt(a)*p));
   if(t===H-1)return imm;
   let v=imm;
   for(const z of [0,1]){
    const x=move(m,z,0),y=move(m,z,1);
    if(x[0]+x[1]+y[0]+y[1]!==D*prob)throw Error("mass");
    for(const [bit,n] of [x,y].entries()){const aVal=walk(t+1,n,path+z+bit,on&&z===a);if(z===a)v+=aVal}
   }
   return v;
 }
 const two=walk(0,[1n,0n],"",true), ex=best(root);
 const risk=n=>r.w.reduce((a,b)=>a+b,0)-Number(n)/Number(den);
 if(two>ex||Math.abs(risk(ex)-r.risk.exact)>1e-9||Math.abs(risk(two)-r.risk.two)>1e-9)throw Error("prior numeric equivalence");
 return {h:r.h,g:r.g,noise:r.noise,pen:r.pen,w:r.w,nodes,strict,off,ties,witness,riskExact:risk(ex),riskTwo:risk(two),rootRiskGapNumerator:String(ex-two),rootRiskGapDenominator:String(den)};
}
function run(a,b){
 if(a.length!==96||b.length!==224)throw Error("input count");
 const rows=b.map(calc), sym=rows.filter(x=>x.noise[0]===x.noise[1]);
 for(let i=0;i<a.length;i++){
  const x=sym[i],p=a[i];
  if(x.h!==p.h||x.g!==p.g||x.noise[0]!==p.noise||x.pen!==p.pen||JSON.stringify(x.w)!==JSON.stringify(p.profile)||Math.abs(p.profile.reduce((s,t)=>s+t,0)-p.exact-x.riskExact)>1e-9)throw Error("Q142 mismatch");
 }
 const sum=k=>rows.reduce((s,x)=>s+x[k],0);
 return {rows,summary:{archivedRows:a.length+b.length,uniqueFixtures:rows.length,nodes:sum("nodes"),strict:sum("strict"),off:sum("off"),ties:sum("ties"),strictFixtures:rows.filter(r=>r.strict).length,rootNonzero:rows.filter(r=>r.rootRiskGapNumerator!=="0").length,worst:rows.filter(r=>r.witness).sort((a,b)=>b.witness.conditionalRiskGap-a.witness.conditionalRiskGap)[0]??null}};
}
const input=d=>JSON.parse(readFileSync(new URL("../"+d+"/results.json",import.meta.url),"utf8"));
const a=input("Q142-PERMANENT-REPAIR-CHANGE"), b=input("Q143-ASYMMETRIC-CHANGE-FEEDBACK"), x=run(a,b),y=run(a,b);
if(JSON.stringify(x)!==JSON.stringify(y))throw Error("determinism");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
