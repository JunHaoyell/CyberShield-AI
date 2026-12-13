import {readFileSync,writeFileSync} from "node:fs";
const A=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-8;
function poly(l,u,v,w,d){
 const cs=[[-1,0,-l],[1,0,u],[0,-1,-v],[0,1,w],[1,-1,d],[-1,1,d]],out=[];
 for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){
  const [a,b,c]=cs[i],[e,f,g]=cs[j],D=a*f-b*e;if(!D)continue;
  const x=(c*f-b*g)/D,y=(a*g-c*e)/D;
  if(cs.every(([a,b,c])=>a*x+b*y<=c+1e-10))out.push([x,y]);
 }return out;
}
function run(a,b,c){
 A([a,b,c].map(x=>x.length).join()==="192,108,264","archive lengths");
 A(a.every(x=>near(x.fix[0],x.opt[0])&&near(x.bias,x.bad[0]-x.opt[0])),"Q133 risks");
 for(const x of c){const p=b[x.id];A(p&&near(p.z,x.prior)&&near(x.net,x.prior-x.best-x.n*x.fee)&&near(x.vsStrong,Math.min(x.balanced,x.single)-x.best),"Q135 cost audit");}
 const rows=[];
 for(const delta of [0,.05,.15,.30,1])for(const [i,x] of b.entries()){
  const f=.12,[a,b]=x.m,v=poly(Math.max(a,x.s0[0]),x.s0[1],Math.max(b,x.s1[0]),x.s1[1],delta);
  const z=v.map(([s0,s1])=>(a-f)*(s1-f)-(b-f)*(s0-f)),flip=z.some(y=>y>1e-10)&&z.some(y=>y< -1e-10);
  if(delta===1)A(flip===x.ambiguity,"Q134 unconstrained comparison");
  if(delta===0)A(!flip,"shared sensitivity ranking");
  rows.push({i,delta,feasible:!!v.length,flip,min:z.length?Math.min(...z):null,max:z.length?Math.max(...z):null});
 }
 return {rows,summary:{archive:a.length+b.length+c.length,by:[0,.05,.15,.30,1].map(delta=>{const r=rows.filter(x=>x.delta===delta);return {delta,n:r.length,feasible:r.filter(x=>x.feasible).length,flip:r.filter(x=>x.flip).length,unequalFlip:r.filter(x=>x.flip&&b[x.i].m[0]!==b[x.i].m[1]).length};}),maxCalibrationVsStrong:Math.max(...c.map(x=>x.vsStrong)),training:0,formal:0}};
}

const names=["../Q133-ACTION-DEPENDENT-RISK-PROXY/results.json","../Q134-UNCALIBRATED-PROXY-BOUNDS/results.json","../Q135-COSTED-PROXY-CALIBRATION/results.json"];const r=run(...names.map(p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"))));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(r.rows,null,2)+"\n");process.stdout.write(JSON.stringify(r.summary,null,2)+"\n");
