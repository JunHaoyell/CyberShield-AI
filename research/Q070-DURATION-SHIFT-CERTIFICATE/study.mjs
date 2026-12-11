import {readFileSync} from "node:fs";

const ck=(b,m)=>{if(!b)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-8;
function parse(s){
  let i=0;
  function rec(){
    const a=/^[a-z]+/.exec(s.slice(i))?.[0]??"";i+=a.length;
    ck(["idle","short","complete","cancel",""].includes(a),"action");
    const kids=[];
    while(s[i]==="{"){i++;kids.push(rec());ck(s[i++]==="}","tag close");}
    ck(kids.length===(a===""?0:a==="idle"||a==="short"?1:2),"arity");
    return {a,kids};
  }
  const r=rec();ck(i===s.length,"trailing tag");return r;
}
function replay(v,t,b,x,mask){
  if(t===3){ck(v.a==="","terminal");return [0,0];}
  const {a,kids}=v,[L]=x.D,G=x.w[t],fast=(mask>>t)&1;
  ck(a!=="","nonterminal");
  const long=a==="complete"||a==="cancel";
  const worst=a==="idle"?0:a==="short"?1:a==="complete"?L:1+x.c;
  ck(worst<=b,"path reservation");
  const d=long&&fast?1:worst,g=a==="short"?.55*G:a==="complete"||a==="cancel"&&fast?1.65*G:0;
  const y=replay(kids[long?1-fast:0],t+1,b-d,x,mask);
  return [d+y[0],g+y[1]];
}
function mix(m,x){
  ck(m.w>=0&&m.w<=1,"mixture");
  const a=parse(m.a.tag),b=parse(m.b.tag),paths=[];
  let max=0;
  for(let v=0;v<8;v++){
    const u=replay(a,0,5,x,v),z=replay(b,0,5,x,v);ck(u[0]<=5&&z[0]<=5,"hard cap");
    max=Math.max(max,u[0],z[0]);
    paths.push(u.map((k,i)=>(1-m.w)*k+m.w*z[i]));
  }
  return {max,paths};
}
const hw=n=>(n&1)+((n>>1)&1)+((n>>2)&1);
function coeff(paths,j){
  const c=[0,0,0,0],choose=[[1],[1,1],[1,2,1],[1,3,3,1]];
  paths.forEach((a,i)=>{const k=hw(i);for(let l=0;l<=3-k;l++)c[k+l]+=a[j]*choose[3-k][l]*(-1)**l;});
  return c;
}
const ev=(c,p)=>((c[3]*p+c[2])*p+c[1])*p+c[0];
function extent(c,lo,hi){
  const [a,b,d]=[3*c[3],2*c[2],c[1]],disc=b*b-4*a*d;
  const roots=Math.abs(a)<1e-10?(Math.abs(b)<1e-10?[]:[-d/b]):disc<0?[]:[(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)];
  const options=[lo,hi,...roots.filter(p=>p>lo&&p<hi)].map(p=>({p,v:ev(c,p)}));
  return {min:options.reduce((a,b)=>a.v<=b.v?a:b),max:options.reduce((a,b)=>a.v>=b.v?a:b)};
}
function run70(q){
  ck(q.n===32&&q.rollN===113,"input recovery");
  const out=[];
  for(const x of q.out)for(const y of x.compare)if(y.exact&&y.roll){
    const p0=x.D[1],l=mix(y.exact,x),r=mix(y.roll,x);
    const c=[l.paths,r.paths].map(p=>[coeff(p,0),coeff(p,1)]);
    for(let i=0;i<2;i++){
      const src=[y.exact,y.roll][i];
      ck(near(ev(c[i][0],p0),y.t)&&near(ev(c[i][1],p0),src.g),"nominal reproduction");
      for(const p of [0,.13,p0,.67,1])for(let j=0;j<2;j++){
        const direct=[l,r][i].paths.reduce((s,a,k)=>s+a[j]*p**hw(k)*(1-p)**(3-hw(k)),0);
        ck(near(direct,ev(c[i][j],p)),"direct expectation");
      }
    }
    const d=c[0][0].map((z,i)=>z-c[1][0][i]),g=c[0][1].map((z,i)=>z-c[1][1][i]),drifts=[];
    for(const radius of [.05,.10,.20]){
      const lo=p0-radius,hi=p0+radius,D=extent(d,lo,hi),G=extent(g,lo,hi);
      for(let i=0;i<=100;i++){const p=lo+(hi-lo)*i/100;ck(ev(d,p)>=D.min.v-1e-8&&ev(d,p)<=D.max.v+1e-8&&ev(g,p)>=G.min.v-1e-8&&ev(g,p)<=G.max.v+1e-8,"grid confirms bounds");}
      const peak=Math.max(Math.abs(D.min.v),Math.abs(D.max.v)),edge=Math.max(Math.abs(ev(d,lo)),Math.abs(ev(d,hi)));
      drifts.push({radius,lo,hi,D,G,peak,edge,breaks:peak>.20+1e-8,maybeRisk:G.max.v>=1});
    }
    out.push({D:x.D,w:x.w,c:x.c,t:y.t,polynomial:c,max:[l.max,r.max],drifts});
  }
  const recap=[0,1,2].map(i=>{
    const list=out.map(y=>({...y.drifts[i],fixture:[y.D,y.w,y.c,y.t]}));
    const max=(k)=>list.reduce((a,b)=>k(a)>=k(b)?a:b);
    return {radius:list[0].radius,breaks:list.filter(x=>x.breaks).length,risk:list.filter(x=>x.maybeRisk).length,
      worstDowntime:max(x=>x.peak),largestRiskDelta:max(x=>x.G.max.v),worstRiskDelta:max(x=>-x.G.min.v),
      interior:list.filter(x=>x.peak>x.edge+1e-8).length};
  });
  ck(out.length===113,"match count");return {n:out.length,formal:0,training:0,recap,out};
}

const q=JSON.parse(readFileSync(new URL("../Q069-CHECKPOINT-CANCELLATION/summary.json",import.meta.url),"utf8"));console.log(JSON.stringify(run70(q),null,2));
