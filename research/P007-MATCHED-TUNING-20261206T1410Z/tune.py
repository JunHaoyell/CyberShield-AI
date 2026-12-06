"""Measured model selection for the prospective synthetic offline study."""
import csv, gzip, hashlib, json, sys, time
from collections import Counter
from pathlib import Path
import numpy as np
from source_sim import Tape, Rule, REGIMES, T, B
from rl import Agent, episode, SOFT
from actor import Actor, batch

ARMS={"fixed_q":(160,0),"greedy_probe_q":(64,96),"shielded_actor":(160,0)}
GRID={"fixed_q":(.25,.50,1.,2.),"greedy_probe_q":(.125,.25,.50,1.),"shielded_actor":(.015,.03,.06,.12)}
RULES=tuple(Rule("belief",z,p) for z in (.70,.80) for p in (.25,.50))
ENVS=tuple(REGIMES)
NS={"dry":"p007-dry-no-confirmation","tune":"study-v2-tuning"}
TUNE_SEEDS=(87001,87002,87003)

class Study:
    def __init__(self,mode):
        self.mode=mode
        self.events=[]
        self.timings=[]
        self.keys={}
        self.raw=bytearray()
    def rng(self,split,env,block,ch,seed=None):
        if split not in {"learn","probe","val"} or env not in ENVS:
            raise ValueError("unregistered tuning draw")
        if split=="val" and seed is not None and ch!="actor-action":
            raise ValueError("validation env paths may not vary by seed")
        msg=json.dumps([NS[self.mode],split,env,block,ch,seed],separators=(",",":")).encode()
        token=hashlib.sha256(msg).hexdigest()
        self.keys.setdefault(split,set()).add(token)
        return np.random.default_rng(int(token,16))
    def tape(self,split,env,block,n,seed=None):
        dims=((n,),)+( (T,n),)*3
        a=[self.rng(split,env,block,ch,seed).random(sh) for ch,sh in
             zip(("init","alarm","transition","duration"),dims,strict=True)]
        for x in a:x.flags.writeable=False
        return Tape(*a)
    def record(self,split,method,config,seed,env,block,tape,call):
        t=time.perf_counter_ns()
        out=call()
        self.timings.append(time.perf_counter_ns()-t)
        n=tape.alarm.shape[1]
        if out.shape!=(n,3) or np.any(out<0) or np.any(out[:,0]>T) or np.any(out[:,1]>B):
            raise ValueError("invalid trajectory results")
        self.raw.extend(out.astype(np.uint8).tobytes())
        self.events.append([split,method,config,seed,env,block,n,*[int(x) for x in out.sum(axis=0)]])
        return out
    def fit(self,method,config,seed,nb):
        learn,probe=ARMS[method]
        if method=="shielded_actor":
            model=Actor.make(self.rng("learn",ENVS[0],0,"actor-init",seed))
            baseline=np.zeros(T)
        else:
            model=Agent.make("adaptive" if probe else "fixed")
            if not probe:model.dual=config
        for block in range(nb):
            env=ENVS[block%len(ENVS)]; rates=REGIMES[env]
            t=self.tape("learn",env,block,learn,seed)
            if probe:
                p=self.tape("probe",env,block,probe,seed)
                diag=self.record("probe",method,config,seed,env,block,p,lambda:episode(p,rates,model))
            if method=="shielded_actor":
                u=self.rng("learn",env,block,"actor-action",seed).random((T,learn))
                def actor_step():
                    nonlocal baseline
                    out,baseline,_=batch(t,rates,model,u,baseline,lr=config)
                    return out
                self.record("learn",method,config,seed,env,block,t,actor_step)
            else:
                r=self.rng("learn",env,block,"q-explore",seed)
                eps=max(.1,.65-.55*block/max(1,nb-1))
                self.record("learn",method,config,seed,env,block,t,lambda:episode(t,rates,model,rng=r,epsilon=eps))
                if probe:model.dual=float(np.clip(model.dual+config*(diag[:,1].mean()-SOFT),0,8))
        return model
    def validate(self,method,config,seed,model,rep,n):
        d=r=0
        for i,env in enumerate(ENVS):
            t=self.tape("val",env,rep,n)
            if method=="shielded_actor":
                u=self.rng("val",env,rep,"actor-action",seed).random((T,n))
                call=lambda:batch(t,REGIMES[env],model,u)
            else:call=lambda:episode(t,REGIMES[env],model)
            out=self.record("val",method,config,seed,env,rep,t,call)
            r+=int(out[:,0].sum()); d+=int(out[:,1].sum())
        return r,d
    def run(self,root):
        root.mkdir(exist_ok=False)
        nb,n=(3,32) if self.mode=="dry" else (24,256)
        scores={}
        for method,gg in GRID.items():
            vals=[]
            for j,param in enumerate(gg):
                pairs=[self.validate(method,param,seed,self.fit(method,param,seed,nb),rep,n)
                       for rep,seed in enumerate(TUNE_SEEDS)]
                vals.append([sum(a for a,b in pairs),sum(b for a,b in pairs),j,param])
            scores[method]=vals
        scores["adaptive_rules"]=[]
        for j,rule in enumerate(RULES):
            pairs=[self.validate("adaptive_rules",rule.label,0,rule,rep,n) for rep in range(len(TUNE_SEEDS))]
            scores["adaptive_rules"].append([sum(a for a,b in pairs),sum(b for a,b in pairs),j,rule.label])
        selected={k:min(v)[-1] for k,v in scores.items()}
        counts=Counter()
        per=Counter()
        for stage,m,c,s,e,b,nr,*vals in self.events:
            counts[m,stage]+=nr
            per[m,c,s,stage]+=nr
        for m,(l,p) in ARMS.items():
            for c in GRID[m]:
                for s in TUNE_SEEDS:
                    assert per[m,c,s,"learn"]==nb*l and per[m,c,s,"probe"]==nb*p
                    assert per[m,c,s,"val"]==3*n
        assert all(counts[m,"val"]==4*3*3*n for m in scores)
        assert all(not(self.keys[k]&self.keys[j]) for k,j in (("learn","probe"),("learn","val"),("probe","val")))
        assert len(self.raw)==3*sum(counts.values())
        try:self.rng("id",ENVS[0],0,"alarm")
        except ValueError:pass
        else:raise AssertionError("test access")
        log={"mode":self.mode,"scores_risk_down_index_param":scores,"selected":selected,
             "counts":{m:{s:counts[m,s] for s in ("learn","probe","val")} for m in scores},
             "rng_keys":{k:len(v) for k,v in self.keys.items()},"batches":nb,"validation_per_block":n,
             "trajectory_rows":len(self.raw)//3}
        for name,v in (("summary.json",log),("events.json",self.events),("keys.json",{k:sorted(v) for k,v in self.keys.items()})):
            (root/name).write_text(json.dumps(v,sort_keys=True,indent=2)+"\n")
        (root/"raw.u8.gz").write_bytes(gzip.compress(self.raw,mtime=0))
        with (root/"times.csv").open("w",newline="") as f: csv.writer(f).writerows([[i,ns] for i,ns in enumerate(self.timings)])
        print(json.dumps(log,sort_keys=True))
if __name__=="__main__": Study(sys.argv[1]).run(Path(sys.argv[2]))
