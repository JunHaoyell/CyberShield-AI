import gzip,json,tempfile,unittest
from pathlib import Path
import numpy as np
from stage import Bank,Ledger,cal,digest,fit,open_seal
from source_sim import Rule,Tape
from rl import episode
from actor import Actor,batch

def tape(t,n):
    return Tape(np.full(n,.7),np.full((t,n),.3),np.full((t,n),.7),np.full((t,n),.7))

class StageTest(unittest.TestCase):
    def test_forbidden_id_ood(self):
        for p in ("fit","cal"):
            for s in ("id","ood"):
                with self.assertRaises(PermissionError):Bank(p,True).rng(s,0,"nominal","initial")

    def test_dry_not_formal(self):
        d=Bank("fit",True);f=Bank("fit",False)
        d.rng("train",0,"nominal","initial",88001)
        f.rng("train",0,"nominal","initial",88001)
        self.assertEqual(set.intersection(d.keys["train"],f.keys["train"]),set())
        self.assertFalse(d.tape("train",0,"nominal",2,88001).alarm.flags.writeable)

    def test_detailed_matches_original_view(self):
        t=Bank("fit",True).tape("train",0,"nominal",128,88001)
        rules=[Rule("never"),Rule("belief",0),Rule("alarm"),Rule("belief",.8,.5)]
        r=(.2,.8,.8,.2)
        for model in rules:
            d=episode(t,r,model,detail=True)
            np.testing.assert_array_equal(d[:,:3],episode(t,r,model))
            assert (d[:,6]+d[:,7]==t.alarm.shape[0]).all()
        actor=Actor.make(np.random.default_rng(71));u=np.random.default_rng(72).random(t.alarm.shape)
        np.testing.assert_array_equal(batch(t,r,actor,u,detail=True)[:,:3],batch(t,r,actor,u))

    def test_zero_risk_and_fully_false_alert(self):
        x=episode(tape(100,2),(0,0,1,1),Rule("never"),detail=True)
        np.testing.assert_array_equal(x,np.array([[0,0,0,0,100,0,100,0]]*2))

    def test_short_horizon_no_downtime(self):
        x=episode(tape(1,4),(0,0,1,1),Rule("belief",0),budget=0,detail=True)
        assert np.all(x[:,1:4]==0)

    def test_dummy_fit_cal_and_tamper(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td); f=p/"fit";c=p/"cal"
            fit(f,True);t=digest(f/"seal.json")
            with self.assertRaisesRegex(ValueError,"stage"):
                open_seal(f,"fit",False,t)
            with self.assertRaisesRegex(ValueError,"seal digest"):
                cal(p/"bad",f,"0"*64,True)
            assert not (p/"bad").exists()
            cal(c,f,t,True)
            self.assertEqual(json.loads((c/"summary.json").read_text())["matches"],6)
            self.assertEqual(open_seal(c,"cal",True,digest(c/"seal.json"))["upstream"],t)
            for stage in (f,c):
                raw=gzip.decompress((stage/"raw.gz").read_bytes())
                events=json.loads((stage/"events.json").read_text())
                n=0
                for e in events:
                    assert e["offset"]==n
                    a=np.frombuffer(raw,dtype=np.uint8,count=e["n"]*e["columns"],offset=n).reshape(e["n"],e["columns"])
                    self.assertEqual(list(a.sum(axis=0)),e["sums"])
                    n+=a.size
                assert n==len(raw)
            (f/"models.gz").write_bytes(b"tampered")
            with self.assertRaisesRegex(ValueError,"artifact hash"):cal(p/"bad2",f,t,True)
            assert not (p/"bad2").exists()
if __name__=="__main__":unittest.main()
