import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-9,sum=x=>x.reduce((a,b)=>a+b,0);
function run(a,b){
 A(a.length===81&&b.length===243,"archive size");
 for(const x of a)A(near(x.a.gain-x.b.gain,x.gap)&&near(x.a.gain-x.c.gain,x.accountingGap)&&x.a.maxWall<=5&&x.b.maxWall<=5,"Q124 arithmetic");
 for(const x of b){
  const {a,b}=x;
  A([a.e,a.r,a.r1,b.e,b.r,b.r1].every(v=>v.maxCap<=5)&&[b.e,b.r,b.r1].every(v=>near(v.pZero,0)),"Q125 budget");
  A(near(a.e.gain-a.r1.gain,x.gap1)&&near(b.e.gain-b.r1.gain,x.floorGap1)&&near(a.e.gain-b.e.gain,x.rights),"Q125 comparison");
 }
 const rows=[];
 for(const shape of [0,1,2])for(const k of [1,2,3]){
  let u=0,c=0,f=0,capNotUnion=0,floorNotUnion=0,peak=0;
  for(let h=0;h<4**6;h++){
   let wall=0,cap=0,floor=true;
   for(let i=0;i<6;i++){
    const a=(h>>(2*i))&3,d0=a&1?1+Number(shape>0&&i%2===1):0,d1=a&2?1+Number(shape>1&&i%3===0):0;
    wall+=Math.max(d0,d1);cap+=k*d0+(4-k)*d1;floor&&=!(d0&&d1);
   }
   A(Math.min(k,4-k)*wall<=cap&&cap<=4*wall,"pointwise integral comparison");
   if(wall<=5){u++;A(cap<=20,"wall implies weighted cap");}
   if(cap<=20){c++;if(wall>5)capNotUnion++;if(floor){f++;if(wall>5)floorNotUnion++;peak=Math.max(peak,wall);}}
  }
  rows.push({shape,k,union:u,capacity:c,withFloor:f,capNotUnion,floorNotUnion,peak});
 }
 const max=(a,k)=>Math.max(...a.map(x=>x[k])),matched=b.filter(x=>x.matched1),matchedFloor=b.filter(x=>x.floorMatched1);
 return{rows,summary:{archive:a.length+b.length,schedules:rows.length*4**6,capNotUnion:sum(rows.map(x=>x.capNotUnion)),floorNotUnion:sum(rows.map(x=>x.floorNotUnion)),maxFloorWall:max(rows,"peak"),sameRightsGap:max(matched,"gap1"),floorSameRightsGap:max(matchedFloor,"floorGap1"),formal:0,training:0}};
}

const names=["../Q124-SHARED-OUTAGE-ACCOUNTING/results.json","../Q125-PARTIAL-CAPACITY-FLOOR/results.json"];const x=run(...names.map(path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(x.rows,null,2)+"\n");process.stdout.write(JSON.stringify(x.summary,null,2)+"\n");
