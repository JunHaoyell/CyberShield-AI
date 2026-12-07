function study(){
  const eps=1e-10;
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  function hist(s,a){
    const g=Array.from({length:4},()=>({p:0,w:0}));
    for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let u=0;u<2;u++)for(let v=0;v<2;v++){
      const p=.5*(x===y?s:1-s)*(u===x?a:1-a)*(v===y?a:1-a);
      const r=g[2*u+v];r.p+=p;r.w+=p*y;
    }
    check(Math.abs(g.reduce((t,r)=>t+r.p,0)-1)<eps,"normalization");
    return g.filter(r=>r.p>0);
  }
  function greedy(g,b){
    let value=0;
    for(const {p,w} of g.slice().sort((x,y)=>y.w/y.p-x.w/x.p)){
      const z=Math.min(p,b); value+=z*w/p; b-=z;
    }
    return value;
  }
  function vertices(g,b){
    let best=0;
    for(let mask=0;mask<(1<<g.length);mask++){
      let cost=0,val=0;
      g.forEach(({p,w},i)=>{if((mask>>i)&1){cost+=p;val+=w}});
      if(cost>b+eps)continue;
      best=Math.max(best,val);
      g.forEach(({p,w},i)=>{if(!((mask>>i)&1))best=Math.max(best,val+w*Math.min(1,Math.max(0,b-cost)/p))});
    }
    return best;
  }
  const rows=[];
  for(const s of [.5,.6,.8,.95])for(const a of [.5,.6,.8,.95,1])for(const b of [0,.05,.25,.5]){
    const h=hist(s,a);
    // Last-observation groups have marginals 1/2 and posterior P(X2=1|O2) of (1-a,a).
    const single=[{p:.5,w:.5*(1-a)},{p:.5,w:.5*a}];
    const hval=greedy(h,b), sval=greedy(single,b), gap=hval-sval;
    check(Math.abs(hval-vertices(h,b))<eps&&Math.abs(sval-vertices(single,b))<eps,"independent vertex check");
    check(gap>=-eps,"information inclusion");
    if(s===.5||a===.5||a===1||b===0)check(Math.abs(gap)<eps,"expected zero-information-gain boundary");
    rows.push({stay:s,accuracy:a,act_rate:b,mean_downtime_fraction:b/20,history_avoided_risk:hval,last_only_avoided_risk:sval,gap});
  }
  const example=rows.find(x=>x.stay===.8&&x.accuracy===.8&&x.act_rate===.25);
  check(Math.abs(example.gap-(.25*(.8*.68/(.8*.68+.2*.32)-.8)))<eps,"manual fixture");
  return {rows,example,positive:rows.filter(x=>x.gap>eps).length,n:rows.length};
}
console.log(JSON.stringify(study(),null,2));
