function run(){
const E=1e-10,H=3,penalties=[0,.01,.025,.05,.10,.20],LOOK=[1,2];
const ck=(x,m)=>{if(!x)throw Error(m)}, sum=x=>x.reduce((s,v)=>s+v,0);
const specs=[
 {id:"blind",acc:[[.5,.5],[.5,.5]],cal:.5,z:.5},
 {id:"quality_known",acc:[[.91,.55],[.55,.91]],cal:.95,z:1},
 {id:"cross_quality",acc:[[.91,.55],[.55,.91]],cal:.95,z:.5},
 {id:"soft_cross_quality",acc:[[.82,.63],[.63,.82]],cal:.78,z:.5},
 {id:"asymmetric_quality",acc:[[.97,.56],[.59,.84]],cal:.9,z:.67}
];
const cfgs=specs.flatMap(c=>[.64,.88,.98].flatMap(stay=>[0,.012].map(delay=>({...c,stay,delay,case:c.id+"/"+stay+"/"+delay}))));
function solve(c){
 const init=[(1-c.z)/2,(1-c.z)/2,c.z/2,c.z/2], w=[1,1.15], stop=3;
 const obs=(i,a)=>a<2?((i&1)===a?c.acc[i>>1][a]:1-c.acc[i>>1][a]):(i>>1?c.cal:1-c.cal);
 const next=b=>b.map((p,i)=>c.stay*p+(1-c.stay)*b[i^1]);
 const halt=b=>({r:Math.min((b[0]+b[2])*w[0],(b[1]+b[3])*w[1]),n:0,terminal:true,first:stop});
 function step(b,a,continuation){
   const value={r:c.delay,n:1,terminal:false,first:a};let mass=0;
   for(const y of [0,1]){
     const v=b.map((p,i)=>p*(y?obs(i,a):1-obs(i,a)));
     const p=sum(v);mass+=p;
     if(p>E){
       const posterior=v.map(x=>x/p), predicted=next(posterior);
       ck(Math.abs(sum(predicted)-1)<E&&predicted.every(x=>x>=0),"state prediction");
       const f=continuation(predicted,y);
       value.r+=p*f.r; value.n+=p*f.n;
     }
   }
   ck(Math.abs(mass-1)<E,"sensor law");
   return value;
 }
 const score=(x,p)=>x.r+x.n*p;
 function plan(b,k,p){
   let best=halt(b);
   if(k)for(const a of [0,1,2]){
     const f=step(b,a,z=>plan(z,k-1,p));
     if(score(f,p)<score(best,p)-E)best=f;
   }
   return best;
 }
 function rolling(b,k,p,d){
   if(!k)return halt(b);
   const f=plan(b,Math.min(d,k),p);
   return f.terminal?halt(b):step(b,f.first,z=>rolling(z,k-1,p,d));
 }
 function fixed(b,seq,p,forced){
   const base=halt(b);
   if(!seq.length)return base;
   const f=step(b,seq[0],z=>fixed(z,seq.slice(1),p,forced));
   return forced||score(f,p)<score(base,p)-E?f:base;
 }
 function diagnostic(b,k,penalty,threshold,forceCalibration){
   const base=halt(b);
   if(!k)return base;
   const confidence=Math.max(b[0]+b[1],b[2]+b[3]);
   const exp=[0,1].map(a=>(b[0]+b[1])*c.acc[0][a]+(b[2]+b[3])*c.acc[1][a]);
   const chosen=exp[0]>=exp[1]?0:1;
   const a=forceCalibration&&confidence<threshold&&k>=2?2:chosen;
   const f=step(b,a,z=>diagnostic(z,k-1,penalty,threshold,false));
   return score(f,penalty)<score(base,penalty)-E?f:base;
 }
 function trees(k){
   const a=[{a:3}];
   if(k){const ts=trees(k-1);for(let j=0;j<3;j++)for(const l of ts)for(const h of ts)a.push({a:j,child:[l,h]});}
   return a;
 }
 function evaluate(b,x){return x.a===stop?halt(b):step(b,x.a,(z,y)=>evaluate(z,x.child[y]));}
 function seqs(k){return k===0?[[]]:[[],...[0,1,2].flatMap(a=>seqs(k-1).map(x=>[a,...x]))];}
 const sequences=seqs(H), S=sequences.map(seq=>({name:"forced_"+seq.join(""),...fixed(init,seq,0,true)}));
 for(const p of penalties){
   for(const seq of sequences.slice(1))S.push({name:"fixed_"+seq.join("")+"_"+p,...fixed(init,seq,p,false)});
   for(const d of LOOK)S.push({name:"rolling_"+d+"_"+p,...rolling(init,H,p,d)});
   for(const t of [.6,.8,1.01])S.push({name:"calibrate_"+t+"_"+p,...diagnostic(init,H,p,t,true)});
 }
 ck(S.every(x=>x.n>=-E&&x.n<=H+E&&x.r>=-E),"admissibility");
 ck(S.length===304,"rule counts");
 function mix(target){
   let best=null;
   for(const a of S)if(a.n<=target+E)for(const b of S)if(b.n>=target-E){
     const t=(b.n-a.n)>E?(target-a.n)/(b.n-a.n):0;
     if(t<-E||t>1+E)continue;
     const r=(1-t)*a.r+t*b.r;
     if(!best||r<best.r)best={r,lo:a.name,hi:b.name,w:t};
   }
   return best;
 }
 const fixture=c.case==="cross_quality/0.98/0";
 const enumerated=fixture?trees(H).map(t=>evaluate(init,t)):null;
 if(fixture)ck(enumerated.length===7204,"complete depth-three policy tree count");
 const rows=penalties.map(p=>{
   const d=plan(init,H,p), m=mix(d.n);
   ck(d.n<=H+E&&d.n>=0&&m&&m.r>=d.r-E,"matched constrained envelope");
   ck(score(d,p)<=Math.min(...S.map(x=>score(x,p)))+E,"planner scalar optimum");
   if(enumerated)ck(Math.abs(score(d,p)-Math.min(...enumerated.map(x=>score(x,p))))<E,"independent tree enumeration");
   if(c.id==="blind")ck(d.n===0&&Math.abs(d.r-.5)<E,"no information");
   if(c.id==="quality_known")ck(d.first!==2,"calibration of known quality is unnecessary");
   return {cfg:c.case,penalty:p,mean_probes:d.n,recovery_fraction:.05,dp_risk_cost:d.r,rule_risk_cost:m.r,gap:m.r-d.r,first:d.first,mix:m};
 });
 return {rows,rule:S.map(x=>({cfg:c.case,...x})),enumerated:enumerated?.length??0};
}
const all=cfgs.map(solve),rows=all.flatMap(x=>x.rows);
return {cfgs,rows,rule:all.flatMap(x=>x.rule),enumerated:all.map(x=>x.enumerated).reduce((a,b)=>a+b,0),positive:rows.filter(x=>x.gap>E).length,max:rows.reduce((a,b)=>a.gap>=b.gap?a:b)};
}
console.log(JSON.stringify(run(),null,2));
