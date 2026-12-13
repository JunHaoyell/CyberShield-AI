import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},H=8,near=(a,b)=>Math.abs(a-b)<1e-9;
function run(a,b){
 A(a.length===96&&b.length===96,"archives");
 for(const x of a)A(x.b.every((y,k)=>near(y.total-x.a.total,x.gap[k])&&y.max<=5)&&x.a.max<=5,"Q139 costs");
 const rows=[],recovered=[];
 for(const [id,x] of b.entries()){
  // Recover the omitted input from the exact nested generation order in archived Q140.
  const burst=[2,4][Math.floor(id/12)%2];
  A(Array.isArray(x.b)&&x.p===[.25,.60][Math.floor(id/48)]&&x.r===[0,.6][Math.floor(id/24)%2]&&x.short===(1+Math.floor(id/4)%3)&&x.c===[1,3][Math.floor(id/2)%2]&&x.late===[1,4][id%2],"Q140 input order");
  recovered.push({id,burst});
  A(x.b.every((y,k)=>near(y[0]-x.a[0],x.gaps[k])&&y[1]<=5+1e-9),"Q140 costs");
  if(x.short!==1)continue;
  let risk=0,mass=0;
  for(let i=0;i<(1<<H);i++){
   let prev=0,p=1,n=0;
   for(let t=0;t<H;t++){const y=(i>>t)&1,r=t?x.p+x.r*(prev-x.p):x.p;p*=y?r:1-r;prev=y;n+=y;}
   const high=burst-1,after=Math.max(0,burst-1-x.c),k=Math.min(n,5);
   mass+=p;risk+=p*x.late*((n-k)*high+k*after);
  }
  A(near(mass,1)&&near(risk,x.a[0]),"one-tick deadline closed form");rows.push({id,burst,risk,oracle:x.a[0]});
 }
 const max=(rows,k,match,gap)=>Math.max(...rows.filter(x=>x[match][k]).map(x=>x[gap][k]));
 return {rows,recovered,summary:{archive:a.length+b.length,exactDeadline:rows.length,recoveredBurst:recovered.length,backlogMaxMatched:max(a,2,"match","gap"),deadlineMaxMatched:max(b,2,"match","gaps"),training:0,formal:0}};
}

const files=["../Q139-BACKLOG-CUMULATIVE-RISK/results.json","../Q140-DEADLINE-BACKLOG/results.json"];const a=run(...files.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a,null,2)+"\n");process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
