import {readFileSync,writeFileSync} from "node:fs";
const H=8,B=5,ALL=(1<<H)-1,ok=(x,m)=>{if(!x)throw Error(m)};
const pop=m=>{let n=0;while(m){m&=m-1;n++}return n};
function formula(T,seen,known,repair){
 const unknown=ALL^seen,free=pop(unknown&(ALL^repair)), fixed=pop(known&(ALL^repair));
 const choices=T.filter(k=>k>=pop(known)&&k<=pop(known)+pop(unknown));
 return choices.length?Math.max(...choices.map(k=>pop(repair)+fixed+Math.min(free,k-pop(known)))):null;
}
function solve(T,cert,M){
 const tapes=Array.from({length:256},(_,i)=>i).filter(m=>T.includes(pop(m)));
 let n=0,safe=0,extra=0,falseNoisy=0,proof=0,witness=null;
 const brute=(a,x)=>Math.max(...a.map(m=>pop(m|x)));
 for(let t=0;t<H;t++){
  const prefix=(1<<(t+1))-1,bit=1<<t,seen=prefix&cert;
  const data=[...new Set(tapes.map(m=>m&seen))];
  for(const z of data){
   const support=tapes.filter(m=>(m&seen)===z);
   for(let a=0;a<bit;a++)if(pop(a)<M){
    const before=formula(T,seen,z,a);
    if(before>B)continue;const inc=a|bit,actual=brute(support,inc),computed=formula(T,seen,z,inc);
    ok(actual===computed,"worst-case algebra");n++;
    const blind=formula(T,0,0,inc);ok(blind>=computed,"certified subset");
    if(computed<=B){safe++;if(blind>B)extra++}
    // Full-support noisy symbols permit every displayed pattern on all compatible tapes.
    // Expose a false permission when an unverified zero is treated as an exact observation.
    if(actual>B&&seen!==prefix){
     let canLie=false;
     for(let f=0;f<=prefix;f++){
      if((f&seen)!==z)continue;
      const pretend=formula(T,prefix,f,inc);
      if(pretend!==null&&pretend<=B){
       const tail=support.find(m=>pop(m|inc)>B);
       if(!witness)witness={t,seen,z,a,display:f,repair:inc,possibleTrue:tail,actual,pretend};
       canLie=true;break;
      }
     }
     falseNoisy+=Number(canLie);
    }
    if(seen===prefix)proof++;
   }
  }
 }
 return {T,cert,M,n,safe,extra,falseNoisy,fullyRevealed:proof,witness};
}
function run(o){
 ok(o.prefixActionChecks===6315,"continuity");
 const rows=[];
 for(const T of [[2],[1,4],[2,4],[2,5]])for(const cert of [0,0b01010101,0b10101010,255])for(const M of [2,3])rows.push(solve(T,cert,M));
 const sum=(r,k)=>r.reduce((s,x)=>s+x[k],0);
 return {rows,summary:{n:rows.length,candidates:sum(rows,"n"),safe:sum(rows,"safe"),extra:sum(rows,"extra"),possibleFalsePermissions:sum(rows,"falseNoisy"),zeroCertified:rows.filter(r=>r.cert===0).every(r=>r.extra===0),fullCertifiedWrong:sum(rows.filter(r=>r.cert===255),"falseNoisy"),formal:0,training:0}};
}
const old=JSON.parse(readFileSync(new URL("../Q160-OUTAGE-SUPPORT-AUDIT/summary.json",import.meta.url),"utf8"));
const a=run(old),b=run(old);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("repeat");
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(a.rows,null,2)+"\n");
process.stdout.write(JSON.stringify(a.summary,null,2)+"\n");
