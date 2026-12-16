import {readFileSync} from 'node:fs';
function study(input){
const T=100,B=5,rows=[],errors=[0,.01,.025,.05,.1,.2,.35,.5];
let checks=0;
function eq(a,b){if(Math.abs(a-b)>1e-8)throw Error([a,b]);checks++;}
for(const q of input)for(const e of errors){
 const {persist,high,low,spread,dur,eff,surv}=q;
 const D=[low,high].map(p=>[.55-p/2,.45-p/2,p]), X=[0,1,spread+1];
 const K=1<<(dur+1), p=new Float64Array(K), W=new Float64Array(K), child=new Int16Array(K);
 // State 1 has no protection. Other indices are binary histories with leading sentinel 1.
 for(let i=2;i<K;i++){
   const prior=i<4?surv:p[i>>1]*surv;
   const a=i&1?1-e:e, b=i&1?e:1-e;
   W[i]=prior*a+(1-prior)*b;
   p[i]=W[i]?prior*a/W[i]:0;
 }
 for(let i=2;i<K;i++)child[i]=2*i<K?2*i:1;
 child[1]=1;
 const key=(z,k,i)=>(z*6+k)*K+i, N=12*K;
 const v=Array.from({length:T+1},()=>new Float64Array(N));
 const a=Array.from({length:T+1},()=>new Uint8Array(N*3));
 for(let h=1;h<=T;h++)for(let k=0;k<=Math.min(B,h);k++)for(let z=0;z<2;z++){
   const future=(b,j)=>{
     const next=(ii)=>persist*v[h-1][key(z,b,ii)]+(1-persist)*v[h-1][key(1-z,b,ii)];
     return j===1?next(1):W[j]*next(j)+W[j+1]*next(j+1);
   };
   const action=k?future(k-1,2):0;
   for(let i=1;i<K;i++){
     const id=key(z,k,i), idle=future(k,child[i]);
     for(let x=0;x<3;x++){
       const stay=eff*p[i]*X[x]+idle, go=X[x]+action;
       const use=k>0&&(h===k||go>=stay);
       a[h][id*3+x]=+use;
       v[h][id]+=D[z][x]*(use?go:stay);
     }
   }
 }
 // Distinct validator: propagate joint probability over physical liveness and reports.
 let m=new Float64Array(N*2);m[2*key(0,B,1)]=1;let earned=0;
 for(let h=T;h>0;h--){
   const next=new Float64Array(N*2);
   for(let k=0;k<=Math.min(h,B);k++)for(let z=0;z<2;z++)for(let i=1;i<K;i++)for(let live=0;live<2;live++){
     const id=key(z,k,i), mass=m[2*id+live]; if(!mass)continue;
     for(let x=0;x<3;x++){
       const use=a[h][id*3+x],u=use?2:child[i], w=mass*D[z][x];
       earned+=w*X[x]*(use?1:live*eff);
       const alive=u>1&&(use||live)?surv:0;
       for(let z1=0;z1<2;z1++){
         const t=w*(z===z1?persist:1-persist);
         if(u===1){next[2*key(z1,k-use,1)]+=t;continue;}
         for(let l=0;l<2;l++)for(let y=0;y<2;y++)next[2*key(z1,k-use,u+y)+l]+=t*(l?alive:1-alive)*(l===y?1-e:e);
       }
     }
   }m=next;
 }
 let total=0,left=0;
 for(let z=0;z<2;z++)for(let k=0;k<=B;k++)for(let i=1;i<K;i++){
   const mass=m[2*key(z,k,i)]+m[2*key(z,k,i)+1];total+=mass;if(k)left+=mass;
 }
 const best=v[T][key(0,B,1)],gain=best-q.blind;
 eq(total,1);eq(left,0);eq(best,earned);
 if(e===0)eq(best,q.visible);
 if(e===.5)eq(best,q.blind);
 if(e>0&&best>rows.at(-1).best+1e-8)throw Error('nonmonotone');
 rows.push({persist,high,low,spread,dur,eff,surv,error:e,best,forward:earned,gain,downtime:.05});
}
const byError=errors.map(e=>{const m=rows.filter(x=>x.error===e);return {e,count:m.filter(x=>x.gain>=1-1e-9).length,max:m.reduce((a,b)=>a.gain>=b.gain?a:b)}});
return {rows,summary:{rows:rows.length,checks,byError}};
}
const inputs=JSON.parse(readFileSync(new URL('../Q202-PROTECTION-LIVENESS-INFORMATION/results.json',import.meta.url),'utf8')); console.log(JSON.stringify(study([...inputs].sort((a,b)=>b.value-a.value).slice(0,4))));
