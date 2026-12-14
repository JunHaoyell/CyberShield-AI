import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},sum=a=>a.reduce((a,b)=>a+b,0);
function bin(n,p){let a=[1];for(let i=0;i<n;i++){const b=Array(i+2).fill(0);a.forEach((x,j)=>{b[j]+=x*(1-p);b[j+1]+=x*p});a=b;}return a;}
function run(old){
 const ref=new Map(old.map(x=>[[x.d,x.N,x.m,x.flip,x.W].join(),x]));A(ref.size===432,"Q121 archived cases");
 const rows=[];
 for(const d of [.15,.3])for(const N of [8,32])for(const flip of [0,.25])for(const W of [16,24]){
  const q=(.5+d)**2+(.5-d)**2,g=(.5+d)**2/q,p=(1-flip)*g+flip*(1-g),delta=2*d*W,D=bin(N,q);
  const E=Array.from({length:9},(_,n)=>sum(bin(n,p).map((v,i)=>2*i<n?v:2*i===n?v/2:0)));
  for(const n of [1,2,4,8]){
   const z=ref.get([d,N,n,flip,W].join());
   A(z&&Math.abs(z.target-sum(D.map((v,i)=>v*E[Math.min(n,i)])))<1e-9&&Math.abs(z.random-sum(bin(n,q).map((v,i)=>v*E[i])))<1e-9,"clean equal-attempt audit");
  }
  for(const B of [4,8])for(const price of [1,2,3])for(const rt of [.5,.8,1])for(const rb of [.8,1]){
   const bulk=Array.from({length:B+1},(_,b)=>bin(b,q*rb));
   function f(a,b){
    const r=bulk[b],v=Array.from({length:a+1},(_,m)=>bin(m,rt));
    const e=sum(D.map((x,i)=>x*sum(v[Math.min(i,a)].map((y,j)=>y*sum(r.map((z,k)=>z*E[j+k]))))));
    A(e>=0&&e<=.5+1e-9,"likelihood error");
    return {a,b,costUnits:price*a+b,probError:e,net:delta*(.5-e)-.25*(price*a+b)};
   }
   let best=f(0,0),plain=f(0,0);
   for(let a=0;a<=Math.floor(B/price);a++)for(let b=0;b+a*price<=B;b++){
    const x=f(a,b);if(x.net>best.net+1e-12)best=x;if(!a&&x.net>plain.net+1e-12)plain=x;
   }
   A(best.net>=plain.net-1e-10,"random strategy in candidate set");
   rows.push({d,N,flip,W,B,price,rt,rb,best,plain,gain:best.net-plain.net,downtime:5});
  }
 }
 const by=[1,2,3].map(price=>{const set=rows.filter(x=>x.price===price);return {price,n:set.length,at1:set.filter(x=>x.gain>=1).length,chosen:set.filter(x=>x.best.a>0).length,max:set.reduce((a,b)=>a.gain>b.gain?a:b)};});
 return {rows,summary:{n:rows.length,by,training:0,formal:0}};
}

const x=run(JSON.parse(readFileSync(new URL("../Q121-ANONYMOUS-PAIRED-FEEDBACK/results.json",import.meta.url),"utf8")));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
