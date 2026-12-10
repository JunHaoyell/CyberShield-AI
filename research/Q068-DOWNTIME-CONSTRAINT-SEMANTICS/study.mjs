import {readFileSync} from "node:fs";

const ck=(x,m)=>{if(!x)throw Error(m);},near=(a,b)=>Math.abs(a-b)<1e-9,sum=a=>a.reduce((s,x)=>s+x,0),H=100,B=5;
const Ds=[[[1,.8],[4,.2]],[[1,.55],[4,.45]],[[2,.68],[5,.32]],[[1,.35],[5,.65]]];
const W=[[1,1,1],[.5,1,2],[2,1,.5],[1,2,1]];
function fixed(D,w,mode){
 const carry=mode==="early"?[0,.55,1.6]:[0,.75,1.85];
 function acts(t){
  return [[[0,1,0]],[[1,1,w[t]*carry[1]]],D.map(([d,p])=>[d,p,w[t]*carry[2]*(mode==="early"&&d===5?.70:1)])];
 }
 const make=(t,c)=>{
  if(t===3)return [{id:"",d:c,v:+(c>B),x:Math.max(0,c-B),g:0}];
  const out=[];
  for(const [i,A] of acts(t).entries()){
   let bank=[{id:"",d:0,v:0,x:0,g:0}];
   for(const [d,p,g] of A){
    const sub=make(t+1,c+d);
    bank=bank.flatMap(a=>sub.map(b=>({id:a.id+","+b.id,d:a.d+p*b.d,v:a.v+p*b.v,x:a.x+p*b.x,g:a.g+p*(b.g+g)})));
   }for(const b of bank)out.push({...b,id:i+"("+b.id.slice(1)+")"});
  }return out;
 };
 const rows=make(0,0);
 const revis=(id)=>{
  let k=0,es={d:0,v:0,x:0,g:0,m:0,max:0};
  const parse=t=>{
   if(t===3)return null;
   const act=+id[k++],A=acts(t)[act];ck(id[k++]==="(","tree opening");
   const nodes=A.map((_,i)=>{if(i)ck(id[k++]===",","tree branch");return parse(t+1);});
   ck(id[k++]===")","tree closing");return {A,nodes};
  };const root=parse(0);ck(k===id.length,"whole tree");
  const go=(b,c,g,p)=>{
   if(!b){es.d+=p*c;es.v+=p*+(c>B);es.x+=p*Math.max(0,c-B);es.g+=p*g;es.m+=p;es.max=Math.max(es.max,c);return;}
   b.A.forEach(([d,w,r],i)=>go(b.nodes[i],c+d,g+r,p*w));
  };go(root,0,0,1);return es;
 };
 for(const v of rows){const z=revis(v.id);ck(near(z.m,1)&&["d","v","x","g"].every(k=>near(v[k],z[k])),"exact independent tree replay");}
 function optimize(key,cap,mix){
  let best=null;
  const accept=(a,b,w)=>{
   const z=Object.fromEntries(["d","v","x","g"].map(k=>[k,(1-w)*a[k]+w*b[k]]));
   if(!best||z.g>best.g+1e-10||near(z.g,best.g)&&z.v<best.v-1e-10)best={...z,a:a.id,b:b.id,w};
  };
  const safe=rows.filter(x=>x[key]<=cap+1e-10),bad=rows.filter(x=>x[key]>cap+1e-10);
  safe.forEach(x=>accept(x,x,0));
  if(mix)for(const a of safe)for(const b of bad)accept(a,b,(cap-a[key])/(b[key]-a[key]));
  ck(best[key]<=cap+1e-8,"optimizer constraint");
  if(key==="v"&&!cap)ck(revis(best.a).max<=5&&revis(best.b).max<=5,"every reachable path safe");
  return best;
 }
 const hard=optimize("v",0,true),expect=optimize("d",5,true),chance=optimize("v",.10,true),expectDet=optimize("d",5,false),chanceDet=optimize("v",.10,false);
 ck(hard.g<=expect.g+1e-9&&hard.g<=chance.g+1e-9&&expect.g>=expectDet.g-1e-9&&chance.g>=chanceDet.g-1e-9,"relaxation and randomization");
 return {hard,expect,chance,expectDet,chanceDet,n:rows.length,D,w,mode};
}
function run68(Q){
 ck(Q.n===540&&Q.enumerated===19440&&Q.screen===0,"Q067 archive");
 const rows=[];for(const D of Ds)for(const w of W)for(const mode of ["early","same"])rows.push(fixed(D,w,mode));
 const mp=k=>rows.reduce((a,b)=>k(a)>=k(b)?a:b);
 return {rows,n:rows.length,policies:sum(rows.map(x=>x.n)),worstExpect:mp(x=>x.expect.v),maxGap:mp(x=>x.expect.g-x.hard.g),config:{Ds,W,H,B},formal:0,training:0};
}

const q=JSON.parse(readFileSync(new URL("../Q067-ADAPTIVE-TAIL-ALLOCATION/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run68(q),null,2));
