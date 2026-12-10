import {readFileSync} from "node:fs";

const comb=(n,k)=>{let p=1;for(let j=1;j<=k;j++)p*=(n-j+1)/j;return p;};
const bin=(n,p,cs)=>cs.map((c,k)=>c*p**k*(1-p)**(n-k));
const clamp=x=>Math.min(1,Math.max(0,x));
function UP(n,k,cs){
 if(k===n)return 1;
 let lo=0,hi=1;
 for(let r=0;r<48;r++){const p=(lo+hi)/2,tail=sum(bin(n,p,cs).slice(0,k+1));if(tail>.05)lo=p;else hi=p;}
 return (lo+hi)/2;
}
function run66(Q,raw){
 const rowsOld=raw.map(c=>c.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split(",")));
 ck(Q.total===7200&&rowsOld.every(x=>x.length===2400),"Q065 paths");
 for(const [i,x] of rowsOld.entries())ck(near(sum(x.map(z=>+z[12]))/x.length,Q.agg[i].delta),"Q065 previous paired effects");
 const P=D,W=[[1,1],[1,1.7],[1.1,2.5]],ns=[16,64,256],thetas=[0,.2,.4,.6,.8,1],levels=.9,A=[0,1,2,3,4,5],out=[],alpha=.9;
 const ref=ns.map(n=>{const cs=Array.from({length:n+1},(_,k)=>comb(n,k));return {n,cs,up:cs.map((_,k)=>UP(n,k,cs))};});
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){
  const left=cop(P[i],P[j],"independent"),right=cop(P[i],P[j],"positive");
  let split;for(let a=1;a<=5;a++)for(let b=1;b<=5;b++){
   const yes=(r)=>sum(r.filter(x=>x.i>=a&&x.j>=b).map(x=>x.p)),p0=yes(left),p1=yes(right);
   if(!split||p1-p0>split.p1-split.p0+1e-12)split={a,b,p0,p1};
  }
  const gain=split.p1-split.p0;ck(gain>0,"informative pre-specified event");
  const K=t=>left.map((x,j)=>({...x,p:x.p*(1-t)+right[j].p*t}));
  for(const [wi,w] of W.entries()){
   const vals=t=>A.map(a=>loss(a,w,K(t),alpha));
   const judge=arr=>A.reduce((a,b)=>arr[b].tail<arr[a].tail-1e-10||near(arr[b].tail,arr[a].tail)&&arr[b].mean<arr[a].mean-1e-10?b:a,0);
   const fixed=judge(vals(1)),truth=thetas.map(vals);
   for(const {n,cs,up} of ref){
    const est=up.map((u,k)=>{
      const low=clamp((k/n-split.p0)/gain),high=clamp((u-split.p0)/gain),a=vals(low),b=vals(high);
      ck(high+1e-9>=low&&b.every((x,h)=>x.tail+1e-9>=a[h].tail),"tail monotonic in dependence mixture");
      return {low,high,p:judge(a),c:judge(b),bound:b[judge(b)].tail};
    });
    for(const [h,t] of thetas.entries()){
     const k=truth[h],best=judge(k),pm=bin(n,split.p0+gain*t,cs);
     const agg=f=>sum(pm.map((p,i)=>p*f(est[i])));
     const cover=agg(p=>+(p.high>=t-1e-12));ck(near(sum(pm),1)&&cover>=.95-1e-9,"exact CP coverage");
     ck(est.every(x=>x.high<t-1e-12||x.bound+1e-9>=k[x.c].tail),"tail upper certificate");
     const cp=agg(x=>k[x.c].tail),plug=agg(x=>k[x.p].tail),mu=agg(x=>k[x.c].mean-k[x.p].mean);
     out.push({i,j,wi,n,t,split,cover,cp,plug,fixed:k[fixed].tail,oracle:k[best].tail,mu,diff:plug-cp,vsFull:k[fixed].tail-cp});
    }
   }
  }
 }
 const agg=ns.map(n=>{const a=out.filter(x=>x.n===n),f=m=>sum(a.map(v=>v[m]))/a.length;return {n,coverage:f("cover"),vsPlug:f("diff"),vsFull:f("vsFull"),mean:f("mu"),best:Math.max(...a.map(x=>x.diff)),worst:Math.min(...a.map(x=>x.diff)),practical:a.filter(x=>x.diff>=1&&x.mu<=.25).length};});
 return {out,n:out.length,agg,historicalRows:sum(rowsOld.map(x=>x.length)),config:{ns,thetas,W,alpha,horizon:100,slots:5},formal:0,training:0};
}

const get=n=>readFileSync(new URL("../Q065-EMPIRICAL-TAIL-ENVELOPE/"+n,import.meta.url),"utf8");const base=readFileSync(new URL("../Q064-DEPENDENCE-TAIL-RISK/study.mjs",import.meta.url),"utf8").replace(/^import[^\n]+\n/,"").split("\nconst q=")[0];const extra=readFileSync(new URL(import.meta.url),"utf8").split("\nconst get=")[0].replace(/^import[^\n]+\n/,"");const f=new Function("Q","raw",base+extra+"\nreturn run66(Q,raw);");console.log(JSON.stringify(f(JSON.parse(get("summary.json")),[32,128,512].map(n=>get("raw-"+n+".csv"))),null,2));
