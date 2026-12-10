import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m)},eps=1e-9;
const best=(x,fn)=>x.reduce((a,b)=>fn(a)>=fn(b)-1e-12?a:b);
function solve(D,p,acc,s,m,early,w){
 const z=[0,1],prior=[1-p,p],py=(i,y)=>i===y?acc:1-acc;
 const P=y=>prior.map((v,i)=>v*py(i,y));
 const d=i=>i===0?[D,0]:[0,D],expect=(f,pr)=>pr[0]*f(0)+pr[1]*f(1);
 const rows=[];let enumerated=0;
 for(let mask=0;mask<4;mask++)for(let e=0;e<=5;e++){
  const spent=e+s*((mask&1)+(mask>>1)),b=5-spent;if(b<0)continue;
  const L=[];for(let i=0;i<=b;i++)for(let j=0;j<=b-i;j++)L.push([i,j,b-i-j]);
  const pay=(l,d)=>e*early+.05*l[2]+w[0]*Math.min(d[0],l[0]*(mask&1?m:1))+w[1]*Math.min(d[1],l[1]*(mask&2?m:1));
  const risk=(l,P)=>expect(i=>pay(l,d(i)),P);
  const mean=(l,P)=>pay(l,P.map(x=>D*x));
  const choose=(y,plugin)=>{
   const pr=P(y),mass=pr[0]+pr[1];
   return mass>eps?best(L,l=>(plugin?mean:risk)(l,pr.map(x=>x/mass))):L[0];
  };
  const replay=(plan)=>expect(i=>z.reduce((a,y)=>a+py(i,y)*pay(plan[y],d(i)),0),prior);
  const ex=z.map(y=>choose(y,false)),pl=z.map(y=>choose(y,true)),st=best(L,l=>risk(l,prior)),ce=best(L,l=>mean(l,prior));
  const ev=replay(ex);let check=-Infinity;
  for(const i of L)for(const j of L){ck([i,j].every(l=>l.reduce((a,b)=>a+b,0)+spent===5),"hard cap");check=Math.max(check,replay([i,j]));enumerated++;}
  ck(Math.abs(ev-check)<eps,"independent enumeration");
  rows.push({mask,e,spent,ex,pl,st,ce,ev,pv:replay(pl),sv:replay([st,st]),cv:mean(ce,prior)});
 }
 const ex=best(rows,x=>x.ev),st=best(rows,x=>x.sv),ce=best(rows,x=>x.cv),fit=best(rows,x=>x.pv),no=best(rows.filter(x=>x.mask===0),x=>x.ev);
 const strong=Math.max(st.sv,ce.ev,fit.pv),gap=ex.ev-strong;
 ck(gap>=-eps&&ex.ev+eps>=no.ev,"bounds");
 if(acc===.5)ck(Math.abs(ex.ev-st.sv)<eps,"no observation");
 if(m===1)ck(Math.abs(ex.ev-no.ev)<eps,"no setup effect");
 return {D,p,acc,s,m,early,w,ex,st,ce,fit,no,n:rows.length,enumerated,gap,staticGap:ex.ev-st.sv,permissionGap:ex.ev-no.ev};
}
function run75(q){
 ck(q.n===160&&Math.abs(q.maxAbsolute.gap-.1123688271604939)<eps,"Q074 evidence");
 // Perfect signal, equal D=5 and two one-tick setups: allocate two to active
 // service and one to fallback. With one setup the two outcomes are 5.10/4.
 // With no setup both are 5. Two setups attain the overall upper bound 5.05.
 const hand=solve(5,.5,1,1,3,0,[1,1]);ck(Math.abs(hand.ex.ev-5.05)<eps&&hand.ex.mask===3,"hand case");
 const rows=[];
 for(const D of [4,8,12])for(const p of [.2,.5,.8])for(const acc of [.5,.7,.9])
 for(const s of [1,2])for(const m of [1,3,5])for(const early of [.15,1.2])for(const w of [[1,1],[1,1.5]])
  rows.push(solve(D,p,acc,s,m,early,w));
 const top=k=>best(rows,x=>x[k]);
 return {n:rows.length,enumerated:rows.reduce((s,x)=>s+x.enumerated,0),rows,hand,top:top("gap"),topStatic:top("staticGap"),topPermission:top("permissionGap"),
  screen:rows.filter(x=>x.gap>=1-eps).length,staticScreen:rows.filter(x=>x.staticGap>=1-eps).length,training:0,formal:0};
}

const q=JSON.parse(readFileSync(new URL("../Q074-SWITCHING-RECOVERY-MODE/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run75(q),null,2));
