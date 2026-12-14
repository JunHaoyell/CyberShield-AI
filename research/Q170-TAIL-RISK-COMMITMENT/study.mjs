import {readFileSync,writeFileSync} from "node:fs";
function run(input,prior){
 const ok=(v,m)=>{if(!v)throw Error(m)}, R=n=>Array.from({length:n},(_,i)=>i);
 ok(input.length===216&&prior.length===216,"archive rows");
 const rows=[];
 for(const f of input){
  const {p,h,repair,a,D}=f,H=h.reduce((s,v)=>s+v,0),I=R(H+1), cap=10-a;
  const L=(t,x)=>!x?h[t]:repair===0?0:repair===1?Math.floor(h[t]/2):Math.max(0,h[t]-3);
  const masks=R(64).filter(z=>z.toString(2).replaceAll("0","").length<=2);
  const packed=(t,s,b)=>(t*(H+1)+s)*3+b;
  const vd=(out,eta)=>D*eta+10*out.reduce((s,w,i)=>s+w*Math.max(0,i-eta),0);
  const pmf=policy=>{const out=I.map(()=>0);for(const m of R(64)){
   let s=0,b=2,w=1,mask=0;
   for(let t=0;t<6;t++){const x=policy(t,s,b);ok(!x||b>0,"budget");b-=x;mask|=x<<t;const z=m>>t&1;s+=z*L(t,x);w*=z?p[t]:10-p[t];}
   ok(3+(2-b)+b===5,"cap");out[s]+=w;
  }ok(out.reduce((s,w)=>s+w,0)===1e6,"mass");return out;};
  const cv=out=>Math.min(...I.map(eta=>vd(out,eta)));
  const memo=new Map();
  function stop(t,s,b,eta){
   if(t===6)return [Math.max(0,s-eta),0];
   const key=packed(t,s,b)*(H+1)+eta;if(memo.has(key))return memo.get(key);
   let best=[Infinity,0];for(let x=0;x<=Number(b>0);x++){
    const v=(10-p[t])*stop(t+1,s,b-x,eta)[0]+p[t]*stop(t+1,s+L(t,x),b-x,eta)[0];if(v<best[0])best=[v,x];
   }memo.set(key,best);return best;
  }
  const plan=(t,b)=>{
   let best=[Infinity,0,0];
   for(const eta of I){const [v,x]=stop(t,0,b,eta),cv=eta*(10**(6-t))*cap+10*v;if(cv<best[0])best=[cv,x,eta];}
   return best;
  };
  const [root,,eta]=plan(0,2), committed=pmf((t,s,b)=>stop(t,s,b,eta)[1]), fresh=pmf((t,s,b)=>plan(t,b)[1]);
  const tail=(t,x)=>Math.min(p[t],cap)*L(t,x);
  const policy=new Map();
  function nested(t,b){
   if(t===6)return [0,0];
   const k=t*3+b;if(policy.has(k))return policy.get(k);
   let best=[Infinity,0];for(let x=0;x<=Number(b>0);x++){const v=tail(t,x)+nested(t+1,b-x)[0];if(v<best[0])best=[v,x];}
   policy.set(k,best);return best;
  }
  const nestedScore=nested(0,2)[0],nestedPmf=pmf((t,s,b)=>nested(t,b)[1]);
  ok(nestedScore===Math.min(...masks.map(mask=>p.reduce((s,_,t)=>s+tail(t,mask>>t&1),0))),"nested fixed enumeration");
  const fixed=Math.min(...masks.map(mask=>cv(pmf(t=>mask>>t&1))));
  ok(root===cv(committed)&&root===f.exact.cv&&fixed===f.stat.cv&&fixed<=cv(fresh)&&fixed<=cv(nestedPmf),"archived exact and open-loop orders");
  const same=prior[rows.length];ok(same.immediate===root&&same.blind===fixed,"Q169 continuity");
  rows.push({p,h,repair,a,D,root,fixed,fresh:cv(fresh),nestedStatic:cv(nestedPmf),nestedScore,dt:5,committed,freshPmf:fresh,nestedPmf});
 }
 const stat=(k,ref)=>{const v=rows.map(r=>(r[k]-r[ref])/r.D);return {max:Math.max(...v),at1:v.filter(x=>x>=1).length,ties:v.filter(x=>x===0).length}};
 return {rows,summary:{rows:rows.length,freshVsCommit:stat("fresh","root"),nestedVsCommit:stat("nestedStatic","root"),freshVsFixed:stat("fresh","fixed"),nestedVsFixed:stat("nestedStatic","fixed"),training:0,formal:0}};
}
const read=d=>JSON.parse(readFileSync(new URL("../"+d+"/results.json",import.meta.url),"utf8"));
const x=read("Q168-TAIL-RISK-RECOVERY-ALLOCATION"),y=read("Q169-DELAYED-TAIL-RISK-FEEDBACK"),a=run(x,y),b=run(x,y);
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
