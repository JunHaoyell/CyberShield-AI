import {readFileSync,writeFileSync} from "node:fs";
const I=[0,1,2],S=[0,1,2,3,4,5,6,7],B=[0,1],P=[[0,1],[0,2],[1,2]],E=[.72,.9,.86],W=[1.4,1,.8],Q=[.5,.75,1],D=[.25,1],bit=(s,i)=>(s>>i)&1;
const ck=(b,m)=>{if(!b)throw Error(m)};
const sum=a=>a.reduce((x,y)=>x+y,0),arg=a=>a.indexOf(Math.min(...a));
function fixture(r,f,d){
 const {p,rho,q,J,shock}=r,pb=x=>x?p:1-p,o=I.find(i=>!shock.includes(i));
 const pr=S.map(s=>(1-rho)*I.reduce((v,i)=>v*pb(bit(s,i)),1)+rho*(bit(s,shock[0])===bit(s,shock[1])?pb(bit(s,shock[0]))*pb(bit(s,o)):0));
 const L=s=>sum(I.map(i=>W[i]*bit(s,i)))+sum(P.map(([i,j],k)=>J[k]*bit(s,i)*bit(s,j)));
 const L2=(s,j)=>(1-E[j])*L(s)+E[j]*L(s&~(1<<j));
 let exact=0,open=0,greedy=0,initial=0,changed=0;
 for(const obs of S){
  const a=S.map(s=>pr[s]*I.reduce((v,i)=>v*(bit(s,i)===bit(obs,i)?q:1-q),1)),px=sum(a);
  const x=I.map(i=>{
   let mid=0;const y=B.map(()=>I.map(()=>0));
   for(const s of S)for(const z of B){
    const pz=a[s]*(z?E[i]:1-E[i]),lat=z*bit(s,i),s1=z?s&~(1<<i):s;
    mid+=pz*L(s1);
    for(const b of B)for(const j of I)y[b][j]+=pz*(b===lat?f:1-f)*L2(s1,j);
   }
   const locked=I.map(j=>d*mid+y[0][j]+y[1][j]),pre=d*mid;
   const brute=Math.min(...I.flatMap(j=>I.map(k=>pre+y[0][j]+y[1][k])));
   const policy=pre+Math.min(...y[0])+Math.min(...y[1]);
   ck(Math.abs(brute-policy)<1e-10,"enumerated plans");
   return {mid,locked:Math.min(...locked),policy};
  });
  const e=Math.min(...x.map(a=>a.policy)),g=x[arg(x.map(a=>a.mid))].policy;
  exact+=e;greedy+=g;open+=Math.min(...x.map(a=>a.locked));initial+=Math.min(...x.map(a=>a.mid));if(g-e>1e-10)changed+=px;
 }
 ck(Math.abs(initial-r.brute)<1e-9,"Q094 exact first stage crosscheck");
 ck(exact<=greedy+1e-9&&exact<=open+1e-9,"exact optimal order");
 if(f===.5)ck(Math.abs(open-exact)<1e-9,"uninformative feedback");
 return [greedy,open,exact,greedy-exact,open-exact,changed];
}
function run(old){
 ck(old.length===1152,"Q094 rows");const rows=[];
 for(let i=0;i<old.length;i++)for(const f of Q)for(const d of D){
  const r=old[i];ck(r.downtime===5&&2+3===5,"pathwise count");rows.push([i,f,d,...fixture(r,f,d)]);
 }
 const by=Q.map(f=>{
  const a=rows.filter(r=>r[1]===f),max=k=>a.reduce((r,s)=>r[k]>s[k]?r:s);
  return {f,n:a.length,at1FirstOrder:a.filter(r=>r[6]>=1).length,at1Feedback:a.filter(r=>r[7]>=1).length,maxFirstOrder:max(6),maxFeedback:max(7)};
 });
 return {rows,summary:{n:rows.length,by,config:{feedback:Q,interimWeight:D,recoverySlots:[2,3],horizon:100,risk:"weighted interim plus final loss"},formal:0,training:0}};
}

const raw=readFileSync(new URL("../Q094-CORRELATED-SERVICE-RECOVERY/results.jsonl",import.meta.url),"utf8");const out=run(raw.trim().split("\n").map(JSON.parse));if(process.argv[2])for(const f of Q)writeFileSync(process.argv[2]+"-"+f.toFixed(2)+".csv","q094_index_0based,feedback_accuracy,interim_weight,greedy,open_loop,exact,greedy_gap,no_feedback_gap,strict_decision_change_mass"+"\n"+out.rows.filter(r=>r[1]===f).map(r=>r.join(",")).join("\n")+"\n");process.stdout.write(JSON.stringify(out.summary,null,2)+"\n");
