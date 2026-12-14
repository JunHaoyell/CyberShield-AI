import {readFileSync,writeFileSync} from "node:fs";
function run(cal,raw){
 const ok=(v,m)=>{if(!v)throw Error(m)}, R=n=>Array.from({length:n},(_,i)=>i), I=R(5), W=R(8), U=R(32), B=(x,i)=>x>>i&1, pow=I.map(i=>3**i);
 const digits=R(243).map(s=>I.map(i=>Math.floor(s/pow[i])%3)), valid=digits.map(ds=>U.filter(z=>ds.every((d,i)=>!d||d===1+B(z,i)))), avail=digits.map(ds=>I.filter(i=>!ds[i]));
 const combos=[1];for(let i=1;i<=8;i++)combos[i]=combos[i-1]*i;
 function posterior(u,v,n){
  const o=[];for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++)for(let k=0;k<=n-i-j;k++){
   const a=[i,j,k,n-i-j-k], factor=combos[n]/a.reduce((s,x)=>s*combos[x],1);
   const l=[u,v].map(w=>a.reduce((s,c,i)=>s*(w[i]/1000)**c,factor));
   o.push(l);
  }
  ok(o.every(l=>l[0]+l[1]>0)&&[0,1].every(i=>Math.abs(o.reduce((a,b)=>a+b[i],0)-1)<1e-12),"calibration normalized");
  return o;
 }
 const cals={};
 for(const c of cal.best)if(c.n===4||c.n===8)cals[[c.e,c.d,c.n]]=posterior(c.u,c.v,c.n);
 const rows=[];
 for(const f of raw.filter(f=>f.lambda===5)){
  const {p,q,m,e,d}=f, err=[e,e,e,d,e+1], Y=W.map(x=>m===0?B(x,0)^B(x,1)^B(x,2):m===1?(B(x,2)?B(x,1):B(x,0)):Number(B(x,0)+B(x,1)+B(x,2)>=2));
  const P=W.map(x=>(B(x,0)?p:10-p)*(B(x,1)?q:10-q)*5), H=W.map(x=>x|(Y[x]<<3)|((B(x,0)^B(x,1))<<4));
  const ind=U.map(z=>I.reduce((a,i)=>a*(B(z,i)?err[i]:10-err[i]),1)), com=U.map(z=>R(10).filter(t=>I.every(i=>B(z,i)===Number(t<err[i]))).length*10000);
  const laws=[ind.map(x=>10*x),ind.map((x,i)=>5*(x+com[i]))], mass=[[],[]];
  for(const s of R(243)){for(let l=0;l<2;l++){
   const t=[0,0];for(const x of W)for(const z of valid[s])t[Y[x]]+=P[x]*laws[l][z^H[x]];mass[l][s]=t;
  }}
  const val=(v,w)=>v[0]*(1-w)+v[1]*w, add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
  function solve(w,depth){
   const mem=R(4).map(()=>[]), rec=(s,k)=>{
    if(!k){const a=[mass[0][s][1],mass[1][s][1]],b=[mass[0][s][0],mass[1][s][0]];return val(a,w)<=val(b,w)?a:b;}
    if(mem[k][s])return mem[k][s];let best;
    for(const i of avail[s]){const z=add(rec(s+pow[i],k-1),rec(s+2*pow[i],k-1));if(!best||val(z,w)<val(best,w)-1e-7)best=z;}
    return mem[k][s]=best;
   };
   if(depth===3)return rec(0,3);
   const roll=(s,k)=>{
    if(!k)return rec(s,0);
    const h=Math.min(k,depth);let ix=-1,opt;
    for(const i of avail[s]){const z=add(rec(s+pow[i],h-1),rec(s+2*pow[i],h-1));if(!opt||val(z,w)<val(opt,w)-1e-7){opt=z;ix=i;}}
    ok(ix>=0,"feasible query");
    return add(roll(s+pow[ix],k-1),roll(s+2*pow[ix],k-1));
   };
   return roll(0,3);
  }
  const or0=solve(0,3),or1=solve(1,3),prior=solve(.5,3), oracle=(or0[0]+or1[1])/2e8;
  ok(f.exact===or1[1]&&f.miss===or0[1]&&or0[0]<=or1[0],"archive replay");
  for(const n of [0,4,8]){
   const C=n?cals[[e,d,n]]:[[1,1]], out=Object.fromEntries(["mix","hard","rolling2","prior"].map(k=>[k,[0,0]]));
   for(const [l0,l1] of C){
    const w=l1/(l0+l1), mix=solve(w,3), roll=solve(w,2), hard=l1>l0?or1:or0;
    ok(val(mix,w)<=Math.min(val(hard,w),val(roll,w),val(prior,w))+1e-6,"conditional envelope");
    for(const [k,v] of [["mix",mix],["hard",hard],["rolling2",roll],["prior",prior]]){out[k][0]+=l0*v[0]/1e8;out[k][1]+=l1*v[1]/1e8;}
   }
   const avg=k=>(out[k][0]+out[k][1])/2;
   ok(Math.abs(avg("prior")-val(prior,.5)/1e8)<1e-10&&oracle<=avg("mix")+1e-10,"prior mass and oracle lower bound");
   rows.push({p,q,m,e,d,n,oracle,out,mean:{mix:avg("mix"),hard:avg("hard"),rolling2:avg("rolling2"),prior:avg("prior")},dt:5});
  }
 }
 const S=n=>{const rr=rows.filter(r=>r.n===n);return Object.fromEntries(["hard","rolling2","prior"].map(k=>{const a=rr.map(r=>r.mean[k]-r.mean.mix);return [k,{max:Math.max(...a),mean:a.reduce((s,x)=>s+x,0)/a.length,at1:a.filter(x=>x>=1).length}]}));};
 return {rows,summary:{fixtures:rows.length/3,rows:rows.length,byN:[0,4,8].map(n=>({n,...S(n)})),formal:0,training:0}};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const cal=read("../Q166-PAIRED-ERROR-CALIBRATION/results.json"), raw=read("../Q165-MARGINAL-MATCHED-SIGNAL-DEPENDENCE/results.json");
const a=run(cal,raw),b=run(cal,raw);
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
