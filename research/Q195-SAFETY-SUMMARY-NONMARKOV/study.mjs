import {writeFileSync} from 'node:fs';
function study(){
 const H=6, masks=[...Array(1<<H).keys()], b=(m,t)=>(m>>t)&1;
 const all=(m,len,c0=0)=>{let count=0,c=c0,max=c0,lead=0,leading=true;for(let t=0;t<len;t++){const d=b(m,t);count+=d;if(d&&leading)lead++;else leading=false;c=d?c+1:0;max=Math.max(c,max);}return [count,lead,max];};
 const sum=(M,len)=>M.map(x=>all(x,len)).reduce((z,a)=>z.map((v,i)=>Math.max(v,a[i])),[0,0,0]);
 const valid=masks.filter(m=>all(m,H)[0]<=3);
 const G=[],by={},witness={},classes=new Map();
 let checks=0,inductive=0,history=0,validation=0;
 function visit(M){
  const [R,L,V]=sum(M,H), key=M.length+":"+[R,L,V].join(","),base=by[M.length]??={supports:0,checks:0,totalFalse:0,noBoundaryFalse:0,wrongAfter0:0};
  base.supports++;
  for(const C of [1,2,3])for(let k=0;k<=5;k++)for(let c=0;c<=Math.min(C,k);c++){
   const exact=M.every(m=>{const [n,,u]=all(m,H,c);return k+n<=5&&u<=C;});
   const compact=k+R<=5&&Math.max(V,c+L)<=C;
   if(exact!==compact)throw Error("unsafe compression");
   checks++;base.checks++;
   if(k+R<=5&&!exact)base.totalFalse++;
   if(k+R<=5&&V<=C&&!exact){
    base.noBoundaryFalse++;
    if(!witness.noBoundary)witness.noBoundary={M,R,L,V,C,k,c};
   }
  }
  const children=[0,1].map(o=>M.filter(m=>b(m,0)===o).map(m=>m>>1));
  const s=children[0].length?sum(children[0],H-1):null;
  if(s){
   if(!classes.has(key))classes.set(key,{M,s});
   const before=classes.get(key);
   if(before.s.join(",")!==s.join(",")){
    base.wrongAfter0++;
    if(!witness.update)witness.update={parent:[R,L,V],support1:before.M,support2:M,child1:before.s,child2:s};
   }
  }
  // Recompute compressed summaries from the public observation prefix and compare
  // independent forward checks of the remaining suffix at every resulting node.
  for(let t=1;t<H;t++){
   const full=new Map();
   for(const m of M){const key=m&((1<<t)-1);if(!full.has(key))full.set(key,[]);full.get(key).push(m>>t);}
   for(const [prefix,S] of full){
    history++;
    const [a,l,v]=sum(S,H-t);
    let c0=0;for(let i=t-1;i>=0&&b(prefix,i);i--)c0++;
    const k0=all(prefix,t)[0];
    for(const C of [1,2,3]){
     if(c0>C||k0>5)continue;
     const plain=S.every(m=>{const [n,,u]=all(m,H-t,c0);return k0+n<=5&&u<=C;});
     const compressed=k0+a<=5&&Math.max(v,c0+l)<=C;inductive++;
     if(plain!==compressed)throw Error("child equivalence");
    }
   }
  }
 }
 for(let i=0;i<valid.length;i++){visit([valid[i]]);for(let j=i+1;j<valid.length;j++){visit([valid[i],valid[j]]);for(let k=j+1;k<valid.length;k++)visit([valid[i],valid[j],valid[k]]);}}
 if(!witness.update||!witness.noBoundary)throw Error("missing witnesses");
 return {H,by,witness,checks,inductive,history,classes:classes.size};
}
const out=JSON.stringify(study())+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
