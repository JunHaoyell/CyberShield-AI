function run(){
 const EPS=1e-10;
 const ck=(x,m)=>{if(!x)throw Error(m);};
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const priorCases=[
   {name:"independent",prior:[.25,.25,.25,.25]},
   {name:"common",prior:[.44,.06,.06,.44]},
   {name:"exclusive",prior:[.05,.45,.45,.05]},
   {name:"unequal",prior:[.27,.46,.10,.17]},
   {name:"rare_shared",prior:[.76,.04,.04,.16]}
 ];
 const sensors=[
   {name:"blind",acc:[.5,.5]},
   {name:"balanced",acc:[.8,.8]},
   {name:"imbalanced",acc:[.63,.91]},
   {name:"precise",acc:[1,1]}
 ];
 const costs=[0,.01,.035,.07,.14], loads=[[1,1],[1.55,.8]];
 const cfgs=priorCases.flatMap(p=>sensors.flatMap(s=>loads.map((w,i)=>({id:p.name+"/"+s.name+"/w"+i,b:p.prior,a:s.acc,w}))));
 const stop={kind:"stop"};
 function mixing(points,n){
   let best=null;
   for(const l of points)for(const h of points){
     if(l.n>n+EPS||h.n<n-EPS)continue;
     const p=h.n-l.n>EPS?(n-l.n)/(h.n-l.n):0;
     if(p<-EPS||p>1+EPS)continue;
     const risk=l.r*(1-p)+h.r*p;
     if(!best||risk<best.risk)best={risk,low:l.name,high:h.name,weight:p};
   }
   return best;
 }
 function solve(cfg){
   const q=(x,t)=> (x>>t)&1;
   function terminal(b){
     const weighted=[0,1].map(t=>sum(b.map((v,x)=>v*q(x,t)*cfg.w[t])));
     return {r:Math.min(...weighted),n:0,action:weighted[0]>=weighted[1]?0:1};
   }
   function branch(b,t){
     let mass=0;
     const out=[0,1].map(y=>{
       const v=b.map((p,x)=>p*(q(x,t)===y?cfg.a[t]:1-cfg.a[t]));
       const s=sum(v);mass+=s;
       return {p:s,b:s?v.map(x=>x/s):null,y};
     });
     ck(Math.abs(mass-1)<EPS,"posterior mass");
     return out;
   }
   function probe(b,t,fn){
     const f={r:0,n:1};
     for(const z of branch(b,t))if(z.p){
       const v=fn(z.b,z.y);f.r+=z.p*v.r;f.n+=z.p*v.n;
     }
     return f;
   }
   function optimum(b,k,penalty){
     let best=terminal(b);
     if(k)for(const t of [0,1]){
       const v=probe(b,t,z=>optimum(z,k-1,penalty));
       if(v.r+penalty*v.n<best.r+penalty*best.n-EPS)best=v;
     }
     return best;
   }
   function tree(b,p){
     if(p.kind==="stop")return terminal(b);
     return probe(b,p.t,(z,y)=>tree(z,p.child[y]));
   }
   function enumerated(k){
     const a=[stop];
     if(k){const c=enumerated(k-1);
       for(const t of [0,1])for(const l of c)for(const h of c)a.push({kind:"probe",t,child:[l,h]});
     }
     return a;
   }
   function greedy(b,k,tariff){
     const r=terminal(b);
     if(!k)return r;
     const values=[0,1].map(t=>probe(b,t,terminal));
     const t=values[0].r<=values[1].r?0:1;
     if(values[t].r+tariff>=r.r-EPS)return r;
     return probe(b,t,z=>greedy(z,k-1,tariff));
   }
   function fixed(b,seq,tariff,forced){
     if(!seq.length)return terminal(b);
     const option=probe(b,seq[0],z=>fixed(z,seq.slice(1),tariff,forced)), best=terminal(b);
     return forced||option.r+tariff*option.n<best.r-EPS?option:best;
   }
   const seqs=[[],[0],[1],[0,0],[0,1],[1,0],[1,1]];
   const points=seqs.map(seq=>({name:"forced:"+seq.join(""),...fixed(cfg.b,seq,0,true)}));
   for(const tariff of costs){
     points.push({name:"greedy:"+tariff,...greedy(cfg.b,2,tariff)});
     for(const seq of seqs.slice(1))points.push({name:"fixed-stop:"+seq.join("")+":"+tariff,...fixed(cfg.b,seq,tariff,false)});
   }
   const trees=enumerated(2).map(x=>tree(cfg.b,x));
   ck(trees.length===19,"policy tree space");
   ck(points.every(x=>x.n>=0&&x.n<=2+EPS&&x.r>=-EPS),"baseline bounds");
   const rows=[];
   for(const penalty of costs){
     const opt=optimum(cfg.b,2,penalty), all=Math.min(...trees.map(p=>p.r+penalty*p.n));
     ck(Math.abs(opt.r+penalty*opt.n-all)<EPS,"independent policy tree enumeration");
     ck(opt.n>=0&&opt.n<=2+EPS,"optimal sensing cap");
     if(cfg.a.every(x=>x===.5))ck(opt.n===0&&Math.abs(opt.r-terminal(cfg.b).r)<EPS,"uninformative sensor");
     if(cfg.a.every(x=>x===1)&&penalty===0)ck(Math.abs(opt.r-cfg.b[3]*Math.min(...cfg.w))<EPS,"fully observed ceiling");
     const m=mixing(points,opt.n);
     ck(m&&m.risk>=opt.r-EPS,"matched sensing envelope");
     ck(terminal(cfg.b).r>=opt.r-EPS,"DP optionality");
     rows.push({cfg:cfg.id,penalty,unsensed_risk:terminal(cfg.b).r,dp_risk:opt.r,mean_sensing:opt.n,
       mean_recovery_fraction:1/20,matched_rule_risk:m.risk,matched_rule_gap:m.risk-opt.r,mixture:m});
   }
   return {rows,points:points.map(x=>({cfg:cfg.id,...x}))};
 }
 const all=cfgs.map(solve), rows=all.flatMap(x=>x.rows);
 return {cfgs,rows,points:all.flatMap(x=>x.points),optimumVsNoSensing:rows.filter(x=>x.unsensed_risk-x.dp_risk>EPS).length,
   strictlyOverMatchedRules:rows.filter(x=>x.matched_rule_gap>EPS).length,
   maxGap:rows.reduce((p,x)=>p===null||x.matched_rule_gap>p.matched_rule_gap?x:p,null)};
}
console.log(JSON.stringify(run(),null,2));
