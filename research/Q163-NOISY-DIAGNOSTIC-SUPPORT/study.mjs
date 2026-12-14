import {readFileSync, writeFileSync} from "node:fs";
function run(input){
 const ok=(b,m)=>{if(!b)throw Error(m)},pc=x=>x.toString(2).replaceAll("0","").length, all=Array.from({length:64},(_,i)=>i), out=[];
 ok(input.length===135,"archive length");
 for(const [id,f] of input.entries()){
  const {K,tilt,mode,shape,fee}=f;
  const worlds=all.filter(x=>K.includes(pc(x))), menu=[0,1,2,4,8,16,32,...(shape===0?all.filter(x=>pc(x)===2):shape===1?[3,12,48,7,56,25]:[3,6,12,24,48,33,21,42])];
  const gain=a=>[0,1,2,3,4,5].reduce((s,i)=>s+((a>>i)&1)*(mode===0?6:mode===1?2*(i+1):i%2?12:3),0), w=x=>BigInt(1+tilt*pc(x&7));
  const z=worlds.reduce((s,x)=>s+w(x),0n);
  const leaf=(xs,c)=>menu.filter(a=>xs.every(x=>pc(x|a)+c<=5)).reduce((a,b)=>gain(a)>=gain(b)?a:b);
  const paid=leaf(worlds,fee), free=leaf(worlds,0);
  ok(worlds.length===f.nWorlds&&Math.abs(gain(paid)/6-f.paidBlind)<1e-9&&Math.abs(gain(free)/6-f.noCert)<1e-9,"archive blind check");
  for(const [fp,fn] of [[0,0],[0,10],[10,0],[1,1],[10,10],[499,499]])for(const n of [1,2,4,6]){
   let value=0n, mass=0n, ticks=0n, opened=0, possible=0;
   for(let y=0;y<(1<<n);y++){
    const pairs=worlds.map(x=>{
     let v=w(x), previous=0;
     for(let t=0;t<n;t++){
      const i=(t+previous)%6, bit=y>>t&1, on=x>>i&1;
      v*=BigInt(on?(bit?1000-fn:fn):(bit?fp:1000-fp));previous+=bit;
     }return [x,v];
    }).filter(p=>p[1]>0n);
    if(!pairs.length)continue;
    possible++;
    const xs=pairs.map(p=>p[0]), a=leaf(xs,fee);
    if(fp&&fn)ok(xs.length===worlds.length&&a===paid,"full-support identity");
    if(menu.some(b=>!worlds.every(x=>pc(x|b)+fee<=5)&&xs.every(x=>pc(x|b)+fee<=5)))opened++;
    for(const [x,v] of pairs){
     const d=pc(x|a)+fee;ok(d<=5,"forward cap");
     value+=BigInt(gain(a))*v;mass+=v;ticks+=BigInt(d)*v;
    }
   }
   ok(mass===z*1000n**BigInt(n),"exact probability mass");
   if(fp&&fn)ok(value===BigInt(gain(paid))*mass&&gain(paid)<=gain(free)&&opened===0,"equal paid value and free dominance");
   out.push({id,K,tilt,mode,shape,fee,fpPer1000:fp,fnPer1000:fn,n,possible,opened,riskBenefitNumerator:value.toString(),riskBenefitDenominator:(6n*mass).toString(),downtimeNumerator:ticks.toString(),downtimeDenominator:mass.toString(),gainOverPaidBlind:Number(value)/(6*Number(mass))-gain(paid)/6,netOverFree:Number(value)/(6*Number(mass))-gain(free)/6});
  }
 }
 const stat=rows=>({rows:rows.length,histories:rows.reduce((s,r)=>s+r.possible,0),openingHistories:rows.reduce((s,r)=>s+r.opened,0),maxGain:Math.max(...rows.map(r=>r.gainOverPaidBlind)),maxNet:Math.max(...rows.map(r=>r.netOverFree)),netWorse:rows.filter(r=>r.netOverFree< -1e-10).length});
 const c=()=>{let v=0;for(const x of [0,1])for(const y of [0,1]){ok(pc(x|(1<<y))+1<=5,"counterexample safe");if(x===y)v+=9;}return v/20;};
 ok(c()===.9,"counterexample");
 const groups={perfect:stat(out.filter(r=>!r.fpPer1000&&!r.fnPer1000)),oneSided:stat(out.filter(r=>Boolean(r.fpPer1000)!==Boolean(r.fnPer1000))),fullSupport:stat(out.filter(r=>r.fpPer1000&&r.fnPer1000))};
 return {out,summary:{archiveFixtures:input.length,configurations:out.length,groups,stateDependentCounterexample:{freeOrPaidBlind:.5,paidNoisy:.9},formal:0,training:0}};
}
const input=JSON.parse(readFileSync(new URL("../Q162-COSTED-OUTAGE-CERTIFICATION/results.json", import.meta.url),"utf8"));
const a=run(input),b=run(input);
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
const keys=Object.keys(a.out[0]);
if(process.argv[2])writeFileSync(process.argv[2], keys.join("\t")+"\n"+a.out.map(r=>keys.map(k=>r[k]).join("\t")).join("\n")+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
