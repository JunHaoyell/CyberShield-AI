function run(){
const cfgs=[["stationary",120,[[.85,.68]]],["swap",120,[[.84,.6],[.6,.84]]],["wide_swap",120,[[.92,.54],[.54,.92]]],["fast_swap",24,[[.84,.6],[.6,.84]]],["inversion_stress",120,[[.88,.66],[.26,.79]]]];
const H=600,EPOCHS=48, W=[4,16,48], CHOICES=[.15,.35,.65,1], REG=[0,.002,.02,.1], FIXED=[[.85,.68],[.70,.70],[.78,.68],[.68,.78]], stageSizes=[6,6,12];
const ck=(x,m)=>{if(!x)throw Error(m)}, sum=x=>x.reduce((a,b)=>a+b,0),mean=x=>sum(x)/x.length;
const sigmoid=x=>1/(1+Math.exp(-x)),logit=q=>Math.log(q/(1-q)),clip=x=>Math.max(1e-12,Math.min(1-1e-12,x));
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
function tape(i,j,stage){
 const [cfg,segment,levels]=cfgs[i],out=[],seed=180070003+stage*1000003+i*10007+j*41,draw=rng(seed),offset=Math.floor(draw()*segment);
 for(let t=0;t<H;t++){
   const x=+(draw()>=.5), p=levels[Math.floor((t+offset)/segment)%levels.length];
   out.push({x,signals:p.map(q=>draw()<q?x:1-x),audit:t%4===1,phase:Math.floor((t+offset)/segment)});
 }
 return {cfg,tape:j,stage,seed,out};
}
const input=stageSizes.map((N,k)=>cfgs.flatMap((c,i)=>Array.from({length:N},(_,j)=>tape(i,j,k))));
const seen=new Set(),legacy=new Set();
for(let i=0;i<5;i++)for(let j=0;j<12;j++)legacy.add((69070001+Math.imul(i+1,2654435761)+Math.imul(j+1,1013904243))>>>0);
for(const p of input.flat()){ck(!seen.has(p.seed)&&!legacy.has(p.seed),"split or Q007 seed collision");seen.add(p.seed);}
function encode(R){
 const history=[];let lastAudit=-1;
 return R.map(({x,signals,audit},t)=>{
   ck(lastAudit<t,"labels must follow decisions");
   const signed=signals.map(y=>y?1:-1);
   const features=[1,...signed];
   const experts=W.map(w=>{
     const rows=history.slice(-w),N=rows.length;
     return signed.map((s,i)=>s*logit((sum(rows.map(r=>r[i]))+3)/(N+4)));
   });
   for(const byChannel of experts)features.push(...byChannel);
   const rec={x,audit,features,expertLogits:experts.map(sum),signed};
   if(audit){history.push(signals.map(s=>+(s===x)));if(history.length>48)history.shift();lastAudit=t;}
   return rec;
 });
}
for(const d of input[2].filter(x=>x.tape===0)){
 const t0=197,copy=d.out.map((x,t)=>t<t0?x:{...x,x:1-x.x,signals:x.signals.map(y=>1-y),audit:!x.audit});
 ck(JSON.stringify(encode(d.out).slice(0,t0))===JSON.stringify(encode(copy).slice(0,t0)),"future suffix leak");
 const flip=d.out.map((x,t)=>t===1?{...x,x:1-x.x}:x);
 ck(JSON.stringify(encode(d.out)[1].features)===JSON.stringify(encode(flip)[1].features),"current label leak");
}
const data=input.map(part=>part.map(({out,...x})=>({...x,rows:encode(out)})));
const train=data[0].flatMap(p=>p.rows.filter(x=>x.audit));
ck(train.length===4500&&train.every(x=>x.audit),"training label cap");
function fit(reg){
 let beta=Array(9).fill(0); const obj=[];
 for(let k=0;k<EPOCHS;k++){
   const g=Array(9).fill(0);
   for(const row of train){
     const pred=sigmoid(dot(beta,row.features)),res=pred-row.x;
     row.features.forEach((x,j)=>{g[j]+=x*res;});
   }
   beta=beta.map((x,j)=>x-.24*(g[j]/train.length+(j?reg*x:0)));
   ck(beta.every(Number.isFinite),"finite fit");
   if([0,EPOCHS-1].includes(k))
     obj.push(mean(train.map(row=>ll(sigmoid(dot(beta,row.features)),row.x)))+.5*reg*sum(beta.slice(1).map(b=>b*b)));
 }
 ck(obj[1]<=obj[0]+1e-12,"objective sanity");
 return {weights:beta,objective:obj};
}
function dot(a,b){return sum(a.map((x,i)=>x*b[i]));}
function ll(p,y){const q=clip(p);return -Math.log(y?q:1-q);}
function predict(rows,c){
 let weights=[1/3,1/3,1/3];
 return rows.map(z=>{
   let p;
   if(c.family==="fixed")p=sigmoid(dot(z.signed,c.q.map(logit)));
   else if(c.family==="logistic")p=sigmoid(dot(c.weights,z.features));
   else {
     const ps=z.expertLogits.map(sigmoid);
     p=dot(weights,ps);
     if(z.audit){
       const u=weights.map((v,i)=>Math.max(1e-15,v**.985)*Math.exp(-c.eta*ll(ps[i],z.x)));
       const den=sum(u);weights=u.map(x=>x/den);
       ck(Math.abs(sum(weights)-1)<1e-12,"weight normalization");
     }
   }
   ck(Number.isFinite(p)&&p>0&&p<1,"forecast finite");
   return {risk:+(+(p>=.5)!==z.x),brier:(p-z.x)**2,nll:ll(p,z.x),audit:z.audit,downtime_fraction:1/20};
 });
}
const candidates=[...FIXED.map((q,i)=>({family:"fixed",id:"static"+i,q})),
 ...CHOICES.map(eta=>({family:"multiwindow",id:"mw"+eta,eta})),
 ...REG.map(reg=>({family:"logistic",id:"logit"+reg,reg,...fit(reg)}))];
const metrics=a=>({risk:mean(a.map(x=>x.risk)),brier:mean(a.map(x=>x.brier)),nll:mean(a.map(x=>x.nll)),downtime_fraction:mean(a.map(x=>x.downtime_fraction))});
const val=candidates.map(c=>({id:c.id,family:c.family,...metrics(data[1].flatMap(d=>predict(d.rows,c).filter(x=>x.audit)))}));
const ranking=(a,b)=>a.risk-b.risk||a.brier-b.brier||a.id.localeCompare(b.id);
const best=["fixed","multiwindow","logistic"].map(f=>val.filter(x=>x.family===f).sort(ranking)[0]);
const picked=best.map(x=>candidates.find(y=>y.id===x.id)),raw=[];
for(const d of data[2])for(const c of picked)raw.push({cfg:d.cfg,tape:d.tape,seed:d.seed,id:c.id,family:c.family,...metrics(predict(d.rows,c))});
for(const d of data[2].filter(x=>x.tape===0)){
 const source=input[2].find(x=>x.seed===d.seed).out, cut=197;
 const perturbed=source.map((x,t)=>t<cut?x:{...x,x:1-x.x,signals:x.signals.map(y=>1-y),audit:!x.audit});
 for(const c of picked){
   const p=predict(d.rows,c), q=predict(encode(perturbed),c);
   ck(JSON.stringify(p.slice(0,cut))===JSON.stringify(q.slice(0,cut)),"policy future leak");
 }
}
const summary=["pooled",...cfgs.map(x=>x[0])].map(cfg=>{
 const v=raw.filter(x=>cfg==="pooled"||x.cfg===cfg);
 const values=picked.map(c=>{
   const z=v.filter(x=>x.family===c.family);
   return {id:c.id,family:c.family,n:z.length,...Object.fromEntries(["risk","brier","nll"].map(k=>[k,mean(z.map(x=>x[k]))]))};
 });
 const m=v.filter(x=>x.family==="multiwindow"),l=v.filter(x=>x.family==="logistic");
 ck(m.every((x,i)=>x.seed===l[i].seed),"paired development seeds");
 return {cfg,values,logistic_minus_mw_risk:mean(l.map((x,i)=>x.risk-m[i].risk)),logistic_lower_risk_tapes:l.filter((x,i)=>x.risk<m[i].risk).length};
});
ck(raw.length===180&&data[1].flatMap(x=>x.rows.filter(y=>y.audit)).length===4500,"stage sizes");
return {cfgs,manifest:input.map(part=>part.map(({out,...row})=>row)),candidates,val,picked,raw,summary,H,EPOCHS};
}
console.log(JSON.stringify(run(),null,2));
