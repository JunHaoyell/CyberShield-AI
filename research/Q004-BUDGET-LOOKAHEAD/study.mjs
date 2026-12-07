function run() {
 const EPS=1e-10, H=5, B=2, DEN=40, init=[.25,.25,.25,.25];
 const cfgs=[
  {id:"persistent",stay:.83,acc:[.92,.56],dur:[.2,.8],switch:false},
  {id:"calibration_drift",stay:.83,acc:[.92,.56],dur:[.2,.8],switch:true},
  {id:"independent_known",stay:.5,acc:[.75,.75],dur:[0,0],switch:false},
  {id:"uninformative",stay:.83,acc:[.5,.5],dur:[.2,.8],switch:false}
 ];
 const mechanisms=[[0,0],[.2,.2],[.7,.7],[.1,.85]];
 const base=cfgs.slice();
 cfgs.length=0;
 for(const c of base)for(const [i,clear] of mechanisms.entries())cfgs.push({...c,id:c.id+"/m"+i,scene:c.id,mechanism:i,clear});
 const prices=[0,.1,.2,.35,.5];
 const thresholds=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.01], slopes=[-.10,0,.10], durationWeight=[0,.25,.5];
 function check(x,m){if(!x)throw Error(m)}
 const total=a=>a.reduce((x,y)=>x+y,0);
 const add=(a,b,p=1)=>({r:a.r+b.r*p,d:a.d+b.d*p});
 const zero=()=>({r:0,d:0});
 function cond(b,weights){
   const v=b.map((x,i)=>x*weights[i]), p=total(v);
   return [p,p?v.map(x=>x/p):null];
 }
 const trans=(b,s)=>b.map((x,i)=>s*x+(1-s)*b[i^1]);
 function benefitOfTransition(prior,cfg){
   return prior[1]*cfg.clear[0]+prior[3]*cfg.clear[1];
 }
 function clearAfterTransition(prior,cfg){
   const out=prior.map((v,i)=>(i&1)?v*(1-cfg.clear[i>>1]):v+prior[i+1]*cfg.clear[i>>1]);
   check(Math.abs(total(out)-total(prior))<EPS&&out.every(x=>x>=0),"clear transition probability");
   check(Math.abs((prior[1]+prior[3])-(out[1]+out[3])-benefitOfTransition(prior,cfg))<EPS,"conditional risk reduction");
   return out;
 }
 check(clearAfterTransition([0,1,0,0],{clear:[1,0]})[0]===1,"certain reset case");
 check(clearAfterTransition([0,0,1,0],{clear:[0,1]})[2]===1,"zero risk unchanged");
 function model(cfg,lambda,policy){
   function pre(t,b,rem,lock){
     check(rem>=0,"hard cap");
     if(t===H)return zero();
     const obs=b.map((x,i)=>{
       const z=i>>1, x2=i&1, a=cfg.acc[cfg.switch&&t>=2?z^1:z];
       return x2?a:1-a;
     });
     let v=zero(),mass=0;
     for(const w of [obs,obs.map(x=>1-x)]){
       const [p,post]=cond(b,w);mass+=p;
       if(p)v=add(v,after(t,post,rem,lock),p);
     }
     check(Math.abs(mass-1)<EPS,"observation distribution");
     return v;
   }
   function after(t,b,rem,lock){
     const risk=b[1]+b[3];
     const no=()=>add({r:risk,d:0},pre(t+1,trans(b,cfg.stay),rem,Math.max(0,lock-1)));
     const long=b.map((x,i)=>cfg.dur[i>>1]);
     const max=long.some((x,i)=>x>0&&b[i]>0)?2:1;
     if(lock||rem<max)return no();
     const yes=()=>{
       let v=zero(),mass=0;
       for(const [d,w] of [[1,long.map(x=>1-x)],[2,long]]){
         const [p,post]=cond(b,w);mass+=p;
         if(p)v=add(v,add({r:0,d},pre(t+1,clearAfterTransition(trans(post,cfg.stay),cfg),rem-d,d-1)),p);
       }
       check(Math.abs(mass-1)<EPS,"duration distribution");
       return v;
     };
     if(policy){
       const expected=1+total(b.map((x,i)=>x*long[i]));
       return policy({risk,expected,t,rem,benefit:benefitOfTransition(trans(b,cfg.stay),cfg),belief:b})?yes():no();
     }
     const n=no(),y=yes(),ns=n.r+lambda*n.d,ys=y.r+lambda*y.d;
     if(Math.abs(ys-ns)<EPS)return y.d<n.d?y:n;
     return ys<ns?y:n;
   }
   return pre(0,init,B,0);
 }
 function openRule(cfg,depth,price){
   function plan(b,rem,lock,mask,n){
     if(!n)return zero();
     const risk=b[1]+b[3], future=trans(b,cfg.stay), long=b.map((v,i)=>cfg.dur[i>>1]);
     const max=long.some((p,i)=>p>0&&b[i]>0)?2:1;
     if(lock||rem<max||!(mask&1))
       return add({r:risk,d:0},plan(future,rem,Math.max(0,lock-1),mask>>1,n-1));
     let value=zero();
     for(const [d,w] of [[1,long.map(p=>1-p)],[2,long]]){
       const [p,post]=cond(b,w);
       if(p)value=add(value,add({r:0,d},plan(clearAfterTransition(trans(post,cfg.stay),cfg),rem-d,d-1,mask>>1,n-1)),p);
     }
     return value;
   }
   return ({belief,rem,t})=>{
     const n=Math.min(depth,H-t);
     let best=Infinity, action=0;
     for(let mask=0;mask<(1<<n);mask++){
       const v=plan(belief,rem,0,mask,n), cost=v.r+price*v.d;
       if(cost<best-EPS || (Math.abs(cost-best)<=EPS && !(mask&1))){
         best=cost;action=mask&1;
       }
     }
     return action===1;
   };
 }
 check(openRule({stay:.5,dur:[0,0],clear:[0,0]},1,.5)({belief:[0,1,0,0],rem:1,t:4}),"one-step acts on risk above price");
 check(!openRule({stay:.5,dur:[0,0],clear:[0,0]},1,.5)({belief:[1,0,0,0],rem:1,t:4}),"one-step rejects zero risk");
 check(!openRule({stay:.5,dur:[1,1],clear:[0,0]},1,0)({belief:[0,1,0,0],rem:1,t:4}),"one-step rejects unaffordable recovery");
 function bestRiskAt(d,points){
   let best=Infinity, pair=null;
   for(const a of points)for(const b of points){
     if(a.d>d+EPS||b.d<d-EPS)continue;
     const w=b.d-a.d>EPS?(d-a.d)/(b.d-a.d):0;
     if(w<-EPS||w>1+EPS)continue;
     const r=(1-w)*a.r+w*b.r;
     if(r<best){best=r;pair={lo:a.rule,hi:b.rule,high_weight:w};}
   }
   return pair?{risk:best,pair}:null;
 }
 const rows=[], ruleRows=[], openRows=[];
 for(const cfg of cfgs){
   const points=[];
   for(const th of thresholds)for(const slope of slopes)for(const dw of durationWeight)for(const bw of [0,.5,1]){
     const param={th,slope,dw,bw};
     const {r,d}=model(cfg,0,({risk,expected,t,rem,benefit})=>risk+bw*benefit*(t<H-1?1:0)-dw*(expected-1)>=th+slope*(H-1-t)-EPS);
     check(d>=-EPS&&d<=B+EPS,"rule downtime");
     points.push({r,d,rule:param});
     ruleRows.push({scenario:cfg.id,r,d,...param});
   }
   const old=points.slice();
   for(const depth of [2,H])for(const lambda of [0,.05,.1,.2,.35,.5,.65,.8,1]){
     const {r,d}=model(cfg,0,openRule(cfg,depth,lambda));
     check(d>=-EPS&&d<=B+EPS,"open-loop downtime");
     const point={r,d,rule:{kind:"receding_open_loop",depth,lambda}};
     points.push(point);
     openRows.push({scenario:cfg.id,...point});
   }
   check(Math.abs(model(cfg,0,()=>false).r-H/2)<EPS,"no-action risk manual");
   for(const price of prices){
     const opt=model(cfg,price,null);
     check(opt.d>=-EPS&&opt.d<=B+EPS,"planner downtime");
     const best=Math.min(...points.map(p=>p.r+price*p.d));
     check(opt.r+price*opt.d<=best+EPS,"cost envelope");
     const match=bestRiskAt(opt.d,points);
     const oldMatch=bestRiskAt(opt.d,old);
     const gap=match?match.risk-opt.r:null;
     if(oldMatch)check(match&&match.risk<=oldMatch.risk+EPS,'nesting of rule libraries');
     if(match)check(gap>=-EPS,"matched envelope");
     rows.push({scenario:cfg.id,price,dp_risk:opt.r,dp_downtime:opt.d,downtime_fraction:opt.d/DEN,
       best_rule_price_cost:best,old_gap_at_matched_downtime:oldMatch?oldMatch.risk-opt.r:null,rule_risk_at_dp_downtime:match?.risk??null,gap_at_matched_downtime:gap,mixture:match?.pair??null});
   }
 }
 const ref=Array.from({length:H+1},()=>Array(B+1).fill(0));
 for(let n=1;n<=H;n++)for(let b=0;b<=B;b++){
   ref[n][b]=[.25,.75].reduce((v,r)=>v+.5*(b?Math.min(r+ref[n-1][b],ref[n-1][b-1]):r+ref[n-1][b]),0);
 }
 const expected=rows.find(x=>x.scenario==="independent_known/m0"&&x.price===0);
 check(Math.abs(ref[H][B]-expected.dp_risk)<EPS,"independent scalar recurrence");
 check(rows.length===80&&ruleRows.length===5184&&openRows.length===288,"artifact extent");
 return {horizon_decisions:H,budget_ticks:B,accounting_horizon:DEN,cfgs,rows,ruleRows,openRows,independent_scalar_reference:ref[H][B]};
}
console.log(JSON.stringify(run(),null,2));
