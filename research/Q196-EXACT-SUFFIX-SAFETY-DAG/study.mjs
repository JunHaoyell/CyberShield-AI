import {writeFileSync} from 'node:fs';
function run(){
 const b=(x,t)=>(x>>t)&1;
 const scan=(x,n,c=0)=>{let count=0,lead=0,run=c,max=c,head=true;for(let i=0;i<n;i++){const a=b(x,i);count+=a;if(head&&a)lead++;else head=false;run=a?run+1:0;max=Math.max(max,run);}return [count,lead,max];};
 const out=[];let transitions=0,checks=0;
 function one(H,M){
  const intern=new Map(),nodes=[];let trie=0;
  function build(n,S){
   trie++;
   const C=n?[0,1].map(o=>{const u=S.filter(x=>b(x,0)===o).map(x=>x>>1);return u.length?build(n-1,u):-1;}):[-1,-1];
   const key=n+":"+C.join(",");if(intern.has(key))return intern.get(key);
   const max=[0,0,0];
   for(let i=0;i<2;i++)if(C[i]>=0){
    const [num,lead,run]=nodes[C[i]].max;
    max[0]=Math.max(max[0],i+num);
    max[1]=Math.max(max[1],i?lead+1:0);
    max[2]=Math.max(max[2],i?Math.max(run,lead+1):run);
   }
   const id=nodes.length;nodes.push({C,max});intern.set(key,id);return id;
  }
  const root=build(H,M);
  function verify(n,S,id){
   const {C,max:[R,L,V]}=nodes[id];
   for(const cap of [1,2,3])for(let k=0;k<=5;k++)for(let c=0;c<=Math.min(k,cap);c++){
    const direct=S.every(m=>{const [num,,run]=scan(m,n,c);return k+num<=5&&run<=cap;});
    if(direct!==(k+R<=5&&Math.max(V,c+L)<=cap))throw Error("safety disagreement");checks++;
   }
   if(!n)return;
   for(let i=0;i<2;i++){
    const u=S.filter(x=>b(x,0)===i).map(x=>x>>1);transitions++;
    if((C[i]>=0)!==Boolean(u.length))throw Error("invalid observation transition");
    if(u.length)verify(n-1,u,C[i]);
   }
  }
  verify(H,M,root);
  out.push({H,M,trie,dag:nodes.length});
 }
 const old=Array.from({length:64},(_,i)=>i).filter(x=>scan(x,6)[0]<=3);
 for(let i=0;i<old.length;i++){one(6,[old[i]]);for(let j=i+1;j<old.length;j++){one(6,[old[i],old[j]]);for(let k=j+1;k<old.length;k++)one(6,[old[i],old[j],old[k]]);}}
 let seed=195;
 const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 for(const H of [8,10])for(const m of [4,8,16])for(let i=0;i<48;i++){
    const u=new Set();while(u.size<m){const x=(next()>>>12)&((1<<H)-1);if(scan(x,H)[0]<=4)u.add(x);}
    one(H,[...u].sort((a,b)=>a-b));
 }
 const summary=[6,8,10].map(H=>{
  const a=out.filter(x=>x.H===H),sum=k=>a.reduce((s,x)=>s+x[k],0),trie=sum("trie"),dag=sum("dag");
  return {H,sets:a.length,trie,dag,fractionSaved:1-dag/trie,maxSave:Math.max(...a.map(x=>1-x.dag/x.trie))};
 });
 return {summary,checks,transitions,samples:out.filter(x=>x.H>6),
         weightedCounterexample:{M:[0,1],expectedFutureOutage:[.1,.9],supportUnchanged:true}};
}
const out=JSON.stringify(run())+'\n';if(process.argv[2])writeFileSync(process.argv[2],out);else console.log(out);
