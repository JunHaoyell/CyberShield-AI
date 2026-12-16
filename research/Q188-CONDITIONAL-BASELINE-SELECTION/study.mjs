import {readFileSync,writeFileSync} from 'node:fs';
function run(rows){
 const F=["n","bc","dc","g","w","p","q","sum","ratio","step"];
 const labels=["roll1","roll2","roll3","roll4","abd","adb","bad","bda","dab","dba"];
 const metric=(m,a,b)=>m==="worst"?Math.max(a,b):a+b;
 let evaluated=0,checks=0;
 const select=(u,m)=>u.reduce((a,b)=>b.cost<a.cost-1e-12?a===b?a:b:a);
 const all=rows.filter(x=>x.delay===1).map((x,id)=>{
   const f=[x.n,x.bc,x.dc,x.g,x.w,x.p,x.q,x.bc+x.dc,x.w/(x.bc+x.dc),x.g/(x.bc+x.dc)];
   const values=[...x.R,...x.P].map(y=>Math.max(0,y-x.E));
   if(Math.min(...x.R,...x.P)<x.E-1e-9||x.downtime!==.05)throw Error("invalid archived cost");
   return {...x,id,f,values};
 });
 function leaf(R,m){
   const scores=labels.map((name,i)=>({name,i,cost:R.reduce((z,r)=>metric(m,z,r.values[i]),0)}));evaluated+=scores.length;return select(scores,m);
 }
 function tree(R,h,m){
   let best=leaf(R,m);
   if(!h)return best;
   for(let f=0;f<F.length;f++){
    const vals=[...new Set(R.map(x=>x.f[f]))].sort((a,b)=>a-b);
    for(let i=1;i<vals.length;i++){
     const bound=(vals[i-1]+vals[i])/2,left=R.filter(r=>r.f[f]<=bound),right=R.filter(r=>r.f[f]>bound);
     if(left.length<36||right.length<36)continue;
     const L=tree(left,h-1,m),Rr=tree(right,h-1,m),cost=metric(m,L.cost,Rr.cost);
     if(cost<best.cost-1e-12)best={f,feature:F[f],bound,L,R:Rr,cost};
    }
   }return best;
 }
 function predict(x,t){return t.i!=null?t.i:predict(x,x.f[t.f]<=t.bound?t.L:t.R);}
 const grouped=[...new Set(all.map(x=>`${x.p},${x.q}`))].sort();
 const names=["constantMean","constantWorst","stumpMean","stumpWorst","depth2Mean","depth2Worst"];
 const seen=new Set();
 const folds=grouped.map((pair)=>{
  const same=x=>`${x.p},${x.q}`===pair,train=all.filter(x=>!same(x)),test=all.filter(same);
  const models=names.map((_,i)=>tree(train,Math.floor(i/2),i%2?"worst":"mean"));
  for(let i=0;i<models.length;i++){
   const m=i%2?"worst":"mean",direct=train.reduce((z,x)=>metric(m,z,x.values[predict(x,models[i])]),0);
   if(Math.abs(direct-models[i].cost)>1e-8)throw Error("objective check");checks++;
  }
  const rows=test.map(x=>{
    if(seen.has(x.id))throw Error("duplicate held out");seen.add(x.id);checks++;
    return {id:x.id,features:x.f,strategies:models.map(t=>labels[predict(x,t)]),
      gaps:models.map(t=>x.values[predict(x,t)]),oracle:Math.min(...x.values)};
  });
  return {pair,train:train.length,test:test.length,models,rows};
 });
 if(seen.size!==972)throw Error("missing");checks++;
 const stats=names.map((name,i)=>{const a=folds.flatMap(y=>y.rows.map(x=>x.gaps[i]));return {name,mean:a.reduce((a,b)=>a+b,0)/a.length,max:Math.max(...a),hits:a.filter(v=>v>=1-1e-9).length};});
 return {folds,stats,evaluated,checks,features:F,labels};
}
const rows=Array.from({length:18},(_,i)=>JSON.parse(readFileSync(new URL('../Q185-DELAYED-RESTORATION-CERTIFICATE/results-'+(i+1)+'.json',import.meta.url),'utf8'))).flat();
const out=JSON.stringify(run(rows))+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
