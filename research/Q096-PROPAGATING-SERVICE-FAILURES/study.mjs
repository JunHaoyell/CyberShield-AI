import {readFileSync,writeFileSync} from "node:fs";
const I=[0,1,2],S=[0,1,2,3,4,5,6,7],B=[0,1],P=[[0,1],[0,2],[1,2]],E=[.72,.9,.86],W=[1.4,1,.8],H=[0,.35,.8,1],F=[.75,1],D=.25;
const ck=(b,m)=>{if(!b)throw Error(m)},bit=(x,j)=>(x>>j)&1, sum=x=>x.reduce((a,b)=>a+b,0),arg=x=>x.indexOf(Math.min(...x));
function fit(r,from,to,h,f){
 const {p,rho,q,J,shock}=r,pb=x=>x?p:1-p,o=I.find(i=>!shock.includes(i));
 const pr=S.map(s=>(1-rho)*I.reduce((v,i)=>v*pb(bit(s,i)),1)+rho*(bit(s,shock[0])===bit(s,shock[1])?pb(bit(s,shock[0]))*pb(bit(s,o)):0));
 const L=S.map(s=>sum(I.map(i=>W[i]*bit(s,i)))+sum(P.map(([i,j],k)=>J[k]*bit(s,i)*bit(s,j))));
 const C=S.map(s=>I.map(i=>(1-E[i])*L[s]+E[i]*L[s&~(1<<i)]));
 let base=0,roll=0,open=0,exact=0,brute=0,tot=0;
 for(const obs of S){
  const a=S.map(s=>pr[s]*I.reduce((v,i)=>v*(bit(s,i)===bit(obs,i)?q:1-q),1));tot+=sum(a);
  const v=I.map(i=>{
   let mid=0,premid=0;const y=[[0,0,0],[0,0,0]];
   for(const s of S)for(const z of B){
    const pz=a[s]*(z?E[i]:1-E[i]),s1=z?s&~(1<<i):s,lat=z*bit(s,i);
    premid+=pz*L[s1];const hc=bit(s1,from)*(1-bit(s1,to))*h;
    for(const is of B){
     const mass=pz*(is?hc:1-hc),s2=is?s1|(1<<to):s1;
     mid+=mass*L[s2];
     for(const b of B)for(const j of I)y[b][j]+=mass*(b===lat?f:1-f)*C[s2][j];
    }
   }
   return {premid,mid,y,dyn:D*mid+Math.min(...y[0])+Math.min(...y[1]),locked:D*mid+Math.min(...I.map(j=>y[0][j]+y[1][j]))};
  });
  base+=v[arg(v.map(a=>a.premid))].dyn;roll+=v[arg(v.map(a=>a.mid))].dyn;open+=Math.min(...v.map(a=>a.locked));exact+=Math.min(...v.map(a=>a.dyn));
  brute+=Math.min(...v.flatMap(a=>I.flatMap(j=>I.map(k=>D*a.mid+a.y[0][j]+a.y[1][k]))));
 }
 ck(Math.abs(tot-1)<1e-10&&Math.abs(brute-exact)<1e-10,"mass and enumeration");
 ck(Math.min(base,roll,open)+1e-10>=exact,"optimality");
 return [base,roll,open,exact,base-exact,roll-exact,open-exact,base-roll];
}
function run(old,archive){
 const rows=[];
 for(let i=0;i<old.length;i++){
  const r=old[i];if(![.25,.45].includes(r.p)||r.rho!==.8||![.7,.9].includes(r.q)||r.k!==24)continue;
  ck(r.downtime===5&&2+3===5,"pathwise");
  for(const from of I)for(const to of I)if(from!==to)for(const h of H)for(const f of F){
   const x=fit(r,from,to,h,f);
   if(!h){const v=archive[f].get(i);ck(v&&[x[0],x[2],x[3]].every((z,k)=>Math.abs(z-v[k])<1e-9),"Q095 reduction");}
   rows.push([i,from,to,h,f,...x]);
  }
 }
 const summaries=H.map(h=>{const a=rows.filter(r=>r[3]===h),max=k=>a.reduce((r,s)=>s[k]>r[k]?s:r),count=k=>a.filter(r=>r[k]>=1).length;return{h,n:a.length,vsBefore:count(9),vsAware:count(10),feedback:count(11),maxBefore:max(9),maxAware:max(10),maxFeedback:max(11)};});
 return {rows,summary:{n:rows.length,config:{H,F,D,slots:[2,3],horizon:100},summaries,training:0,formal:0}};
}
function rows95(s){return new Map(s.trim().split("\n").slice(1).map(l=>l.split(",").map(Number)).filter(r=>r[2]===D).map(r=>[r[0],r.slice(3,6)]));}

const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const out=run(read("../Q094-CORRELATED-SERVICE-RECOVERY/results.jsonl").trim().split("\n").map(JSON.parse),{.75:rows95(read("../Q095-TWO-RECOVERY-FEEDBACK/raw-0.75.csv")),1:rows95(read("../Q095-TWO-RECOVERY-FEEDBACK/raw-1.00.csv"))});
if(process.argv[2])writeFileSync(process.argv[2],"q094_index_0based,source,destination,propagation,feedback_accuracy,pre_cascade_rule,aware_rule,open_loop,exact,pre_cascade_gap,aware_gap,feedback_gap,aware_gain"+"\n"+out.rows.map(r=>r.join(",")).join("\n")+"\n");
process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
