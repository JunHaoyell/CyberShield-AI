import {readFileSync} from "node:fs";

const states=Array.from({length:8},(_,i)=>[0,1,2].map(j=>(i>>j)&1));
const prod=a=>a.reduce((s,x)=>s*x,1),sum=a=>a.reduce((s,x)=>s+x,0);
const ck=(x,s)=>{if(!x)throw Error(s);};
const near=(a,b)=>Math.abs(a-b)<1e-9;
const prob=(x,p)=>prod(x.map((v,j)=>v?p[j]:1-p[j]));
const choose=s=>s.reduce((j,x,i)=>x>s[j]+1e-12?i:j,0);
const posterior=(p,z,se,fp)=>{const a=p*(z?se:1-se),b=(1-p)*(z?fp:1-fp);return a/(a+b);};
function replay(S,R){
 const z=R.flatMap(r=>r.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split(",")));
 ck(z.length===S.total&&z.every(x=>+x[7]<=5),"Q045 integrity");
 const M=new Map(z.map(x=>[x.slice(0,5).join(","),[+x[6],+x[7],+x[10]]]));
 ck(M.size===z.length,"Q045 tape keys");
 const vals=new Map();let N=0;
 for(const v of S.fits)if(v.f){
  const {a,b,w}=v.f;
  const x=Array.from({length:40},(_,i)=>{const p=[v.id,v.method,"dev",i].join(","),u=M.get(p+","+a),g=M.get(p+","+b);return [0,1].map(j=>(1-w)*u[j]+w*g[j]);});
  ck(v.dev.every((r,j)=>near(r.mean,sum(x.map(t=>t[j]))/40)),"Q045 selected means");
  vals.set([v.id,v.method,v.target].join(","),x);N++;
 }
 for(const v of S.gaps)if(v.delta){
  const [a,b]=[v.ref,"selective"].map(m=>vals.get([v.id,m,v.target].join(",")));
  ck(v.delta.every((r,j)=>near(r.mean,sum(a.map((x,i)=>x[j]-b[i][j]))/40)),"Q045 delta audit");
 }
 const count=m=>sum(z.filter(x=>x[1]===m&&x[2]==="cal"&&x[5]!=="idle").map(x=>+x[10]));
 ck(["fixed8","selective","fixed16"].every(m=>count(m)===S.nodes[m].nodes),"Q045 node counts");
 return {rows:z.length,mixtures:N,comparisons:S.gaps.filter(x=>x.delta).length,nodes:Object.fromEntries(["fixed8","selective","fixed16"].map(m=>[m,count(m)]))};
}
function study46(previous,raw){
 const history=replay(previous,raw),out=[],records=[];
 const mu=[.32,.37,.23];
 for(const [dep,sign] of [["independent",[1,1,1]],["positive",[1,1,1]],["mixed",[1,-1,1]]])
 for(const rate of [0.25,0.5,0.75])for(const swing of [.10,.22])
 for(const noise of ["same","asymmetric","weak"])
 for(const gain of [[1,.95,1.2],[1,1.2,1.7]]){
  const a=dep==="independent"?0:swing;
  const params=[mu.map((p,i)=>p-rate*a*sign[i]),mu.map((p,i)=>p+(1-rate)*a*sign[i])],weights=[1-rate,rate];
  const [se,fp]=noise==="asymmetric"?[[.88,.62,.76],[.08,.34,.20]]:noise==="weak"?[[.58,.61,.65],[.40,.42,.39]]:[[.78,.78,.78],[.22,.22,.22]];
  ck(params.flat().every(x=>x>0&&x<1),"latent probabilities");
  const marginal=mu.map((_,i)=>sum(params.map((p,l)=>p[i]*weights[l])));
  ck(marginal.every((m,i)=>near(m,mu[i])),"matched marginals");
  let joint=0,factor=0,blind=0,mass=0,changed=0,secondary=0,deltaSum=0;
  const pi=choose(marginal.map((p,i)=>p*gain[i]));
  for(const z of states){
   const L=states.map(x=>prob(z,x.map((v,i)=>v?se[i]:fp[i]))*sum(params.map((p,l)=>weights[l]*prob(x,p))));
   const m=sum(L); mass+=m;
   const item=mu.map((_,i)=>sum(L.map((p,k)=>p*states[k][i]))/m);
   const pm=params.map((p,l)=>weights[l]*prob(z,p.map((v,i)=>v*se[i]+(1-v)*fp[i])));
   const check=mu.map((_,i)=>sum(params.map((p,l)=>pm[l]*posterior(p[i],z[i],se[i],fp[i])))/sum(pm));
   ck(near(m,sum(pm))&&check.every((p,i)=>near(p,item[i])),"independent joint implementation");
   const q=item.map((p,i)=>p*gain[i]);
   const F=choose(marginal.map((v,i)=>posterior(v,z[i],se[i],fp[i])*gain[i])),J=choose(q);
   const log=mu.map((v,i)=>posterior(v,z[i],se[i],fp[i]));
   ck(q[J]>=q[F]-1e-10&&q[J]>=q[pi]-1e-10,"Bayes action optimal");
   if(dep==="independent")ck(log.every((p,i)=>near(p,item[i]))&&near(q[J],q[F]),"factorization when truly independent");
   const reg=m*(q[J]-q[F]);
   joint+=m*q[J];factor+=m*q[F];blind+=m*q[pi];changed+=+(q[J]>q[F]+1e-9);deltaSum+=Math.abs(log[0]-item[0])*m;
   if(q[J]>q[F]+1e-9)secondary+=m;
   records.push([out.length,z.join(""),m,F,J,q[F],q[J],reg,item[0],item[1],item[2]].join(","));
  }
  ck(near(mass,1)&&joint>=factor-1e-10&&joint>=blind-1e-10,"masses");
  out.push({index:out.length,dep,rate,swing,noise,gain:gain.join(":"),blind,factor,joint,improvement:joint-factor,actionChangeMass:secondary,changedPatterns:changed,serviceOnePosteriorError:deltaSum});
 }
 ck(out.length===108&&records.length===864,"counts");
 return {history,out,csv:"config,observation,probability,factor_choice,joint_choice,factor_conditional_benefit,joint_conditional_benefit,weighted_advantage,joint_q1,joint_q2,joint_q3\n"+records.join("\n")+"\n",formal:0,train:0};
}

const input=n=>readFileSync(new URL("../Q045-SELECTIVE-HORIZON/"+n,import.meta.url),"utf8");
const r46=study46(JSON.parse(input("summary.json")),["nominal","sensor_mismatch","process_mismatch"].map(k=>input("raw-"+k+".csv")));console.log(JSON.stringify({...r46,csv:undefined},null,2));console.log(r46.csv.trimEnd());
