import {readFileSync,writeFileSync} from "node:fs";
const H=6,B=5,E=1e-9, all=Array.from({length:64},(_,i)=>i);
const pc=n=>{let k=0;while(n){n&=n-1;k++}return k},ok=(v,m)=>{if(!v)throw Error(m)};
function solve(K,tilt,mode,shape,fee){
 const tapes=all.filter(x=>K.includes(pc(x))).map(x=>({x,w:1+tilt*pc(7&x)})),mass=a=>a.reduce((z,r)=>z+r.w,0), Z=mass(tapes);
 const menu=[0,...Array.from({length:6},(_,i)=>1<<i),...(shape===0?all.filter(x=>pc(x)===2):shape===1?[3,12,48,7,56,25]:[3,6,12,24,48,33,21,42])];
 const gain=a=>Array.from({length:6},(_,i)=>a&(1<<i)?(mode===0?1:mode===1?(i+1)/3:((i%2)?2:.5)):0).reduce((s,x)=>s+x,0);
 const leaf=(a,cost)=>{
   const open=menu.filter(q=>a.every(r=>pc(r.x|q)+cost<=B));
   const q=open.reduce((x,y)=>gain(y)>gain(x)+E?y:x);
   return {q,v:mass(a)*gain(q),dt:a.reduce((v,r)=>v+r.w*(pc(r.x|q)+cost),0)};
 };
 const split=(a,i)=>[a.filter(r=>!(r.x&(1<<i))),a.filter(r=>r.x&(1<<i))];
 const best=(a)=>a.reduce((x,y)=>y.v>x.v+E?y:x);
 const fixed=[];
 for(let i=0;i<H;i++)for(let j=i+1;j<H;j++){
   const leaves=split(tapes,i).flatMap(a=>split(a,j)).filter(a=>a.length).map(a=>leaf(a,fee));
   fixed.push({i,j,v:leaves.reduce((s,x)=>s+x.v,0),dt:leaves.reduce((s,x)=>s+x.dt,0)});
 }
 const adaptive=[];
 for(let i=0;i<H;i++){
  const branches=split(tapes,i).map(a=>{
   if(!a.length)return {j:-1,v:0,dt:0};
   return best(Array.from({length:H},(_,j)=>j).filter(j=>j!==i).map(j=>{
    const ls=split(a,j).filter(x=>x.length).map(x=>leaf(x,fee));
    return {j,v:ls.reduce((s,x)=>s+x.v,0),dt:ls.reduce((s,x)=>s+x.dt,0)};
   }));
  });
  adaptive.push({i,js:branches.map(x=>x.j),v:branches.reduce((s,x)=>s+x.v,0),dt:branches.reduce((s,x)=>s+x.dt,0)});
 }
 const a=best(adaptive),f=best(fixed),n=leaf(tapes,0), paid=leaf(tapes,fee);
 let mv=0,md=0;
 for(const r of tapes){
  const y=Number(!!(r.x&(1<<a.i))),j=a.js[y], z=Number(!!(r.x&(1<<j)));
  const group=split(split(tapes,a.i)[y],j)[z],q=leaf(group,fee).q;
  const dt=pc(r.x|q)+fee;ok(dt<=B,"cap");mv+=r.w*gain(q);md+=r.w*dt;
 }
 ok(Math.abs(mv-a.v)<E&&Math.abs(md-a.dt)<E&&a.v+E>=f.v&&f.v+E>=paid.v,"comparison");
 return {K,tilt,mode,shape,fee,nWorlds:tapes.length,adaptive:a.v/Z,fixed:f.v/Z,paidBlind:paid.v/Z,noCert:n.v/Z,gapAdaptive:(a.v-f.v)/Z,net:(a.v-n.v)/Z,blindGap:(a.v-paid.v)/Z,dtAdaptive:a.dt/Z,dtFixed:f.dt/Z,dtNoCert:n.dt/Z,matched:Math.abs(a.dt-f.dt)/Z<=.2+E};
}
function run(old){
 ok(old.candidates===29129,"continuity");const rows=[];
 for(const K of [[1,3],[2,3],[2,4]])for(const tilt of [0,1,3])for(const mode of [0,1,2])for(const shape of [0,1,2])for(const fee of [1,2])if(K.at(-1)+fee<=5)rows.push(solve(K,tilt,mode,shape,fee));
 const a=rows.filter(r=>r.matched);
 return {rows,summary:{n:rows.length,matched:a.length,adaptiveMax:Math.max(...a.map(r=>r.gapAdaptive)),adaptiveAllMax:Math.max(...rows.map(r=>r.gapAdaptive)),adaptiveAt1:a.filter(r=>r.gapAdaptive>=1).length,netAt1:rows.filter(r=>r.net>=1).length,netWorse:rows.filter(r=>r.net< -E).length,netMax:Math.max(...rows.map(r=>r.net)),paidBlindMax:Math.max(...rows.map(r=>r.blindGap)),training:0,formal:0}};
}
const old=JSON.parse(readFileSync(new URL("../Q161-PARTIAL-OUTAGE-OBSERVATION/summary.json",import.meta.url),"utf8"));
const a=run(old),b=run(old);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
