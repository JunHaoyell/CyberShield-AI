import {readFileSync,writeFileSync} from "node:fs";
function run(previous){
 const rows=[];let choices=0, proofs=0;
 const near=(a,b,label)=>{if(Math.abs(a-b)>1e-10)throw Error(label+` ${a} ${b}`)};
 const varb=p=>p*(1-p);
 for(const x of previous.rows){
   const pair=previous.maps[x.profile],p=x.p/10;
   const m=pair[0].map((a,i)=>x.wA*a/10-x.wB*pair[1][i]/10);
   const v=pair[0].map((a,i)=>x.wA**2*varb(a/10)+x.wB**2*varb(pair[1][i]/10));
   near((1-p)*v[0]+p*v[1],x.variance.exactStrata,"Q181 scaled strat variance");
   near((1-p)*m[0]+p*m[1],x.effect,"Q181 mean");
   for(const budget of [20,40,60])for(const half of [.1,.2]){
     const lo=Math.max(.02,p-half),hi=Math.min(.98,p+half);
     const risk=(n,p)=>(1-p)**2*v[0]/(budget-n)+p*p*v[1]/n;
     const worst=n=>Math.max(risk(n,lo),risk(n,hi));
     let robust=2,nominal=2;
     for(let n=2;n<=budget-2;n++){
       if(worst(n)<worst(robust))robust=n;
       if(risk(n,p)<risk(nominal,p))nominal=n;
       choices++;
     }
     const natural=Math.max(2,Math.min(budget-2,Math.round(p*budget))), balanced=budget/2;
     if(worst(robust)>Math.min(worst(nominal),worst(natural),worst(balanced))+1e-10)throw Error("minimax");
     for(let i=0;i<=100;i++){
       const j=lo+(hi-lo)*i/100;
       if(risk(robust,j)>worst(robust)+1e-10)throw Error("endpoint proof");
       proofs++;
     }
     const den=worst(nominal), nom=risk(nominal,p);
     const worstFixedWeightBias=Math.max(Math.abs(lo-p),Math.abs(hi-p))*Math.abs(m[1]-m[0]);
     rows.push({profile:x.profile,p,wA:x.wA,wB:x.wB,budget,lo,hi,robust,nominal,natural,balanced,
       worstRobust:worst(robust),worstNominal:den,worstNatural:worst(natural),worstBalanced:worst(balanced),
       overNominal:nom>0?risk(robust,p)/nom:null,vsNominal:den>0?worst(robust)/den:null,
       maxWrongWeightBias:worstFixedWeightBias});
   }
 }
 const defined=rows.filter(x=>x.vsNominal!==null);
 return {summary:{restored:previous.rows.length,designs:rows.length,choices,proofs,robustDifferent:rows.filter(x=>x.robust!==x.nominal).length,
  strongestRobust:defined.reduce((a,b)=>b.vsNominal<a.vsNominal?b:a),
  largestNominalPremium:defined.reduce((a,b)=>b.overNominal>a.overNominal?b:a),
  wronglyWeightedBiasGe1:rows.filter(x=>x.maxWrongWeightBias>=1).length,
  largestWrongWeightBias:Math.max(...rows.map(x=>x.maxWrongWeightBias))},rows};
}
const raw=JSON.parse(readFileSync(new URL("../Q181-PAIRED-VARIANCE-SIGN/results.json",import.meta.url),"utf8"));
const out=JSON.stringify(run(raw))+"\n";
if(process.argv[2])writeFileSync(process.argv[2],out);else process.stdout.write(out);
