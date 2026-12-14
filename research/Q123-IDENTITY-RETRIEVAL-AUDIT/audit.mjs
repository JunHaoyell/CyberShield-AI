import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(x,y)=>Math.abs(x-y)<1e-9;
function run(u,v){
 A(u.length===432&&v.length===576,"archive shape");
 for(const x of u)A(near(x.netVsRandom,2*x.d*x.W*(x.random-x.target))&&x.downtime===5&&near(x.anonymous,.5),"Q121 reconstruction");
 const rows=[];
 for(const x of v){
  const q=.5+2*x.d**2,rg=q*x.rb,cap=1-(1-rg)**x.price,dominated=x.rt<=cap+1e-12;
  A(x.best.costUnits<=x.B&&x.plain.costUnits<=x.B&&near(x.best.net-x.plain.net,x.gain)&&x.downtime===5,"Q122 budget and net");
  // When a bulk block can simulate a targeted attempt, a finite target pool cannot overturn the order.
  if(dominated)A(x.gain<1e-9,"bulk block dominance");
  rows.push({d:x.d,N:x.N,W:x.W,flip:x.flip,B:x.B,price:x.price,rt:x.rt,rb:x.rb,rg,cap,dominated,gain:x.gain,downtime:5});
 }
 const by=[1,2,3].map(price=>{const r=rows.filter(x=>x.price===price);return {price,n:r.length,dominated:r.filter(x=>x.dominated).length,advantageWithoutCertificate:r.filter(x=>!x.dominated&&x.gain>1e-9).length,at1:r.filter(x=>x.gain>=1).length,largest:Math.max(...r.map(x=>x.gain))};});
 return {rows,summary:{archived:u.length+v.length,dominated:rows.filter(x=>x.dominated).length,checked:rows.length,by,training:0,formal:0}};
}

const names=["../Q121-ANONYMOUS-PAIRED-FEEDBACK/results.json","../Q122-COSTED-IDENTITY-RETRIEVAL/results.json"];const x=run(...names.map(path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
