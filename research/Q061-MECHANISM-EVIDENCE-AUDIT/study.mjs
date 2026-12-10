import {readFileSync} from "node:fs";

const ck=(x,s)=>{if(!x)throw Error(s);},near=(a,b)=>Math.abs(a-b)<1e-9,M=(a,f)=>Math.max(...a.map(f));
function screen(Q){
 const [a,b,c,d,e,f,g,h,i,j]=["051","052","053","054","055","056","057","058","059","060"].map(k=>Q[k]);
 ck(Object.values(Q).every(q=>(q.formal??q.config?.formal)===0&&(q.training??q.config?.training)===0),"all archived scope markers");
 const q51=a.rows.filter(x=>x.floor>=1).length;
 const q52=b.rows.filter(x=>x.p===.5&&x.p0===.35&&x.p1===.65&&x.known<=1)[0].n;
 const q53=c.examples.find(x=>x.name==="reversed");
 const q54=d.rows.find(x=>x.p===.65&&x.n===256&&x.targetAnchored<=1);
 const q55=e.out.find(x=>x.p===.65&&x.m===32&&x.n===256&&x.eps===.35);
 const q56=f.rows.filter(x=>x.best.v-x.no>=1).length;
 const q57=M(g.out,x=>x.exact-x.roll);
 const q58=M(h.rows,x=>x.ret.dyn-x.ret.roll);
 const q59=M(i.out,x=>x.res.dynamic-x.res.roll);
 const q60=M(j.rows,x=>x.regimes.full.value-x.regimes.roll.value);
 ck(q51===a.above&&q52===16&&near(q53.gateRate,.9858290479487906)&&q54.m===8&&near(q55.robust,3.25)&&q56===f.reaches,"source crosschecks Q051-Q056");
 ck([q57,q58,q59,q60].every((x,i)=>near(x,[g.maxRoll.vsRoll,h.maxRoll.vsRoll,i59(Q),j.maxRoll.vsRoll][i])),"policy crosschecks Q057-Q060");
 return {rows:[
  ["Q051","identifiability","privileged mode",a.rows.length,q51,"count only","fixed five actions"],
  ["Q052","external calibration sensitivity","prior vs symmetric modeled channel",b.rows.length,q52,"smallest tested sample grid cell","external labels not charged"],
  ["Q053","source to target transfer","source gate failure under reversed target",c.n,q53.gateRate,"wrong-direction pass probability","external labels not charged"],
  ["Q054","target anchor direction","two-orientation Bayes lower bound",d.n,q54.m,"labels per mode, tested grid","external labels not charged"],
  ["Q055","robust contamination","least favorable matched orientation",e.n,q55.robust,"worst-case loss","external labels not charged"],
  ["Q056","costed calibration","no paid calibration",f.n,q56,"cases with gain at least one","five both-purpose slots"],
  ["Q057","adaptive stopping","same-information rolling recalibration",g.n,q57,"max risk difference","five both-purpose slots"],
  ["Q058","complementarity","best pair with rolling reselection",h.n,q58,"max risk difference","2/40 fixed actual"],
  ["Q059","serial restoration","same-information rolling reselection",i.n,q59,"max risk difference","5/100 actual serial busy"],
  ["Q060","preemption","same-action rolling queue",j.n,q60,"max risk difference","5/100 reserved, usage varies"]],
 contrasts:{Q056_free_not_comparable:true,Q057_fixed:M(g.out,x=>x.exact-x.fixed0),Q058_fixed:M(h.rows,x=>x.ret.dyn-x.ret.fix),Q059_fixed:M(i.out,x=>x.res.dynamic-x.res.fixed),Q060_action_set:M(j.rows,x=>x.regimes.full.value-x.regimes.locked.value)},
 matchedComparatorAudits:4,passedNewFormal:0,training:0,formal:0};
}
const i59=Q=>Q["059"].maxRoll.rollGain;

const dirs=[["051","Q051-IDENTIFIABILITY-BOUND/"],["052","Q052-CALIBRATION-TRANSFER/"],["053","Q053-LABELED-ANCHOR-TRANSFER/"],["054","Q054-TARGET-ANCHOR-MINIMAX/"],["055","Q055-TARGET-ANCHOR-CONTAMINATION/"],["056","Q056-COSTED-CALIBRATION/"],["057","Q057-ADAPTIVE-CALIBRATION-STOP/"],["058","Q058-RESTORATION-COMPLEMENTARITY/"],["059","Q059-SHARED-RESTORATION-RESOURCE/"],["060","Q060-PREEMPTIBLE-RESTORATION-QUEUE/"]];const read=(d,f)=>readFileSync(new URL("../"+d+f,import.meta.url),"utf8");const Q=Object.fromEntries(dirs.map(([i,d])=>[i,JSON.parse(read(d,"summary.json"))]));const source=read(dirs.at(-1)[1],"study.mjs").replace(/^import[^\n]+\n/,"").split("\nconst dirs=")[0];const fn=new Function("Q",source+"\nreturn run60(Q);");if(JSON.stringify(fn(Q))!==JSON.stringify(Q["060"]))throw Error("Q060 archive differs");console.log(JSON.stringify(screen(Q),null,2));
