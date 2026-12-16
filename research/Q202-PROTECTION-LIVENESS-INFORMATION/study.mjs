import {readFileSync,writeFileSync} from 'node:fs';
function study(input){
 const out=[];let checks=0;
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(`${a} != ${b}`);checks++;};
 for(const z0 of input.filter(z=>z.dur>0&&z.eff===.5&&z.persist!==.75&&z.low!==.04&&z.spread!==3))
 for(const surv of [.55,.8,1]){
  const {persist,high,low,spread,start,dur,eff}=z0;
  const D=[low,high].map(p=>[.55-p/2,.45-p/2,p]),X=[0,1,spread+1],B=5,T=100;
  const tr=[[persist,1-persist],[1-persist,persist]],idx=(z,k,c,a)=>(((z*6+k)*(dur+1)+c)*2+a),N=idx(1,B,dur,1)+1;
  function solve(V){
   const result=Array.from({length:T+1},()=>new Float64Array(N)),rule=Array.from({length:T+1},()=>new Float64Array(N));
   for(let h=1;h<=T;h++)for(let k=0;k<=Math.min(h,B);k++)for(let c=0;c<=dur;c++)for(let z=0;z<2;z++)for(let live=0;live<2;live++){
    const next=c?c-1:0, w=(q,u,p)=>tr[z].reduce((s,m,j)=>s+m*((1-p)*result[h-1][idx(j,q,u,0)]+p*result[h-1][idx(j,q,u,1)]),0);
    const idle=w(k,next,V&&next&&live?surv:0), act=k?w(k-1,dur,V?surv:0):0;
    const active=c?eff*(V?live:surv**(dur-c+1)):0, i=idx(z,k,c,live);
    rule[h][i]=k?idle-act:Infinity;
    result[h][i]=X.reduce((s,x,j)=>s+D[z][j]*(k===0?active*x+idle:h===k?x+act:Math.max(active*x+idle,x+act)),0);
   }
   return {result,rule};
  }
  function score(V,H,step){
   let m=new Float64Array(N);m[idx(start,B,0,0)]=1;let v=0;
   for(let h=T;h>0;h--){
    const n=new Float64Array(N);
    for(let k=0;k<=Math.min(h,B);k++)for(let c=0;c<=dur;c++)for(let z=0;z<2;z++)for(let alive=0;alive<2;alive++){
     const M=m[idx(z,k,c,alive)];if(!M)continue;
     const active=c?eff*(V?alive:surv**(dur-c+1)):0;
     const table=H[Math.max(k+1,Math.min(T,Math.ceil(h/step)*step))][idx(z,k,c,V?alive:0)];
     for(let x=0;x<3;x++){
      const go=Boolean(k&&(h===k||X[x]*(1-active)>=table-1e-12));
      const q=M*D[z][x],u=go?dur:Math.max(0,c-1),p=go||u&&alive?surv:0;
      v+=q*X[x]*(go?1:alive&&c?eff:0);
      for(let j=0;j<2;j++){
       const w=q*tr[z][j],kk=k-Number(go);
       n[idx(j,kk,u,0)]+=w*(1-p);n[idx(j,kk,u,1)]+=w*p;
      }
     }
    }m=n;
   }
   eq(m.reduce((s,x)=>s+x,0),1);
   for(let z=0;z<2;z++)for(let k=1;k<=B;k++)for(let c=0;c<=dur;c++)for(let a=0;a<2;a++)if(m[idx(z,k,c,a)]>1e-9)throw Error("budget");
   return v;
  }
  const opaque=solve(false),tele=solve(true);
  const blind=score(false,opaque.rule,1),visible=score(true,tele.rule,1);
  eq(blind,opaque.result[T][idx(start,B,0,0)]);eq(visible,tele.result[T][idx(start,B,0,0)]);
  if(surv===1){eq(blind,z0.exact);eq(visible,blind);}
  const coarse=[2,5,10].map(step=>score(true,tele.rule,step));
  const coarseBlind=[2,5,10].map(step=>score(false,opaque.rule,step));
  const value=visible-blind,strong=visible-Math.max(...coarse),strongBlind=blind-Math.max(...coarseBlind);
  if(Math.min(value,strong,strongBlind)<-1e-8)throw Error("bound");
  out.push({persist,high,low,spread,dur,eff,surv,blind,visible,coarse,coarseBlind,value,strong,strongBlind,downtime:.05});
 }
 const max=k=>out.reduce((a,b)=>a[k]>=b[k]?a:b);
 return {out,summary:{n:out.length,checks,controls:out.filter(x=>x.surv===1).length,maxValue:max("value"),maxStrong:max("strong"),maxStrongBlind:max("strongBlind"),atLeastOne:out.filter(x=>x.strong>=1-1e-9||x.strongBlind>=1-1e-9).length}};
}
const rows=JSON.parse(readFileSync(new URL('../Q201-PERSISTENT-PROTECTION/results.json',import.meta.url),'utf8'));const out=JSON.stringify(study(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
