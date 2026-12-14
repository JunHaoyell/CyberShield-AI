import {writeFileSync} from "node:fs";
const N=[64,100,149,200,300,600,1000],KS=[.5,1],M=[1,4],D=[0,.005,.01,.02],F=[0,.002,.005,.01,.02,.04];
const A=(x,m)=>{if(!x)throw Error(m)};
function cdf(n,j,p){
 if(j<0)return 0;if(j>=n||p===0)return 1;if(p===1)return 0;
 let a=Math.exp(n*Math.log1p(-p)),y=a;
 for(let k=0;k<j;k++){a*=((n-k)/(k+1))*(p/(1-p));y+=a;}
 return Math.min(1,y);
}
function cutoff(n,p,a){
 if(p<=0)return -1;
 const x=Math.exp(n*Math.log1p(-p));
 if(x>a)return -1;
 let l=0,r=n;while(r-l>1){const m=(l+r)>>1;if(cdf(n,m,p)<=a)l=m;else r=m;}
 A(cdf(n,l,p)<=a+1e-12&&cdf(n,l+1,p)>a,"exact tail inversion");
 return l;
}
function direct(n,p,j){
 const z=Array(j+1).fill(0);z[0]=1;
 for(let i=0;i<n;i++)for(let k=Math.min(i+1,j);k>=0;k--)z[k]=(1-p)*z[k]+(k?p*z[k-1]:0);
 return z.reduce((s,x)=>s+x,0);
}
function run(){
 const plans=[],rows=[];
 for(const fee of KS)for(const endpoints of M)for(const drift of D){
  const alpha=.05/endpoints, threshold=.02/fee-drift;
  const n0=threshold>0?Math.ceil(Math.log(alpha)/Math.log1p(-threshold)):null;
  if(n0!==null)A(cutoff(n0,threshold,alpha)===0&&cutoff(n0-1,threshold,alpha)===-1,"zero-count minimum");
  plans.push({fee,endpoints,drift,threshold,n0});
  for(const n of N){
   const k=cutoff(n,threshold,alpha);
   if(k>=0)A(Math.abs(cdf(n,k,threshold)-direct(n,threshold,k))<1e-10,"independent Bernoulli convolution");
   for(const f of F){
    const pass=cdf(n,k,f);
    if(k>=0)A(Math.abs(pass-direct(n,f,k))<1e-10,"independent power convolution");
    if(f>=threshold)A(pass<=alpha+1e-12,"unsafe certification probability (per endpoint)");
    rows.push({fee,endpoints,drift,threshold,n,k,f,pass});
   }
  }
 }
 const ex=rows.filter(r=>r.fee===1&&r.endpoints===1&&!r.drift&&[149,300,600].includes(r.n)&&[.005,.01,.02].includes(r.f));
 const iidPass=cdf(149,0,.04),clusterPass=.96;
 return {rows,summary:{n:rows.length,plans,ex,cluster:{n:149,f:.04,iidPass,clusterPass},training:0,formal:0}};
}

const a=run(); if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n"); process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
