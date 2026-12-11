import {readFileSync,writeFileSync} from "node:fs";
const check=(x,m)=>{if(!x)throw Error(m)},H=5;
function study(old){
 check(old.archivedRows===15696,"Q100 provenance");
 const rows=[];
 for(const theta of [[2,3,3,2],[2,4,4,2],[3,4,4,2]])for(const w of [[5,5],[5,9],[9,5]])for(const decay of [0,1])for(const q of [.5,.7,.9,1])for(const p of [.25,.5,.75]){
  const modes=[theta.slice(0,2),theta.slice(2)],start=[0,0,0,0];
  const done=(s,m,j)=>s[2*m+j]>=modes[m][j];
  const reward=(s,m)=>w[0]*Number(done(s,m,0))+w[1]*Number(done(s,m,1));
  const move=(s,a)=>s.map((v,i)=>{
   const m=i>>1,j=i%2;if(done(s,m,j))return v;
   return j===a?v+1:Math.max(0,v-decay);
  });
  const sProb=(s,a,m)=>done(s,m,a)?q:1-q;
  function branches(s,a,p){
   const u=sProb(s,a,1),v=sProb(s,a,0),r=p*u+(1-p)*v;
   return [r>0?[r,p*u/r]:[0,0],r<1?[1-r,p*(1-u)/(1-r)]:[0,0]];
  }
  const vt=(s,p)=>(1-p)*reward(s,0)+p*reward(s,1);
  function action(s,p,t,k,a){
   const sn=move(s,a);
   if(t===1)return vt(sn,p);
   if(!k)return value(sn,p,t-1,0);
   return branches(sn,a,p).reduce((v,[m,r])=>m===0?v:v+m*value(sn,r,t-1,k-1),0);
  }
  function value(s,p,t,k){if(!t)return vt(s,p);return Math.max(action(s,p,t,k,0),action(s,p,t,k,1));}
  function evalRule(s,p,t,k){
   if(!t)return vt(s,p);
   const l=action(s,p,t,Math.min(k,t-1),0),r=action(s,p,t,Math.min(k,t-1),1);
   const a=Number(r>l+1e-12),sn=move(s,a);
   return branches(sn,a,p).reduce((v,[m,x])=>m===0?v:v+m*evalRule(sn,x,t-1,k),0);
  }
  function physical(s,b,t,k,m){
   if(!t)return reward(s,m);
   const l=action(s,b,t,Math.min(k,t-1),0),r=action(s,b,t,Math.min(k,t-1),1);
   const a=Number(r>l+1e-12),sn=move(s,a),bp=branches(sn,a,b),q1=sProb(sn,a,m);
   return (q1? q1*physical(sn,bp[0][1],t-1,k,m):0)+(q1<1?(1-q1)*physical(sn,bp[1][1],t-1,k,m):0);
  }
  const all=value(start,p,H,4),g=[0,1,2,4].map(k=>evalRule(start,p,H,k)),blind=value(start,p,H,0);
  check(Math.abs(g[3]-all)<1e-9&&Math.max(...g,blind)<=all+1e-9,"exact policy replay");
  check([0,1,2,4].every((k,i)=>Math.abs((1-p)*physical(start,p,H,k,0)+p*physical(start,p,H,k,1)-g[i])<1e-9),'forward hidden-mode replay');
  if(q===.5)check(Math.abs(blind-all)<1e-9&&g.every(x=>Math.abs(x-all)<1e-9),"uninformative signal");
  rows.push({theta,w,decay,q,p,downtime:H,blind,rolling0:g[0],rolling1:g[1],rolling2:g[2],exact:all,oneGap:all-g[1],twoGap:all-g[2],blindGap:all-blind});
 }
 const max=k=>rows.reduce((a,b)=>b[k]>a[k]?b:a),count=k=>rows.filter(x=>x[k]>=1).length;
 return {rows,summary:{n:rows.length,one:count("oneGap"),two:count("twoGap"),blind:count("blindGap"),maxOne:max("oneGap"),maxTwo:max("twoGap"),maxBlind:max("blindGap"),training:0,formal:0}};
}

const v=study(JSON.parse(readFileSync(new URL("../Q100-RECOVERY-EVIDENCE-AUDIT/summary.json",import.meta.url),"utf8")));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(v.rows,null,2)+"\n");process.stdout.write(JSON.stringify(v.summary,null,2)+"\n");
