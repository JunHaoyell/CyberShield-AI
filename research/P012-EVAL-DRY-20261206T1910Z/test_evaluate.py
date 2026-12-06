import json,tempfile,unittest
from pathlib import Path
import numpy as np
from stage import digest
from evaluate import EvalBank,score,verified
from analyze import adjust,hi_tail,p_less,read_score,run
HOME=Path(__file__).resolve().parent

class TestEvaluation(unittest.TestCase):
    def args(self):
        f,c=HOME/"fit-one",HOME/"cal-one"
        return f,c,digest(f/"seal.json"),digest(c/"seal.json")

    def test_partition_guards(self):
        with self.assertRaises(PermissionError):EvalBank("calibration",True)
        b=EvalBank("id",True)
        with self.assertRaises(PermissionError):b.tape(0,"sensor_drift_v2",8)
        with self.assertRaises(PermissionError):b.rng(0,"nominal","transition",88001)
        with self.assertRaises(PermissionError):b.rng(0,"nominal","actor-action",88009)
        dry=EvalBank("id",True);formal=EvalBank("id",False)
        dry.rng(0,"nominal","initial");formal.rng(0,"nominal","initial")
        self.assertFalse(dry.keys&formal.keys)

    def test_dry_cannot_serve_formal(self):
        with self.assertRaisesRegex(ValueError,"non-precommitted"):verified(*self.args(),False,None)

    def test_refuses_wrong_calibration_token_before_creating_output(self):
        f,c,tf,tc=self.args()
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"not_created"
            with self.assertRaisesRegex(ValueError,"seal digest"):score(out,f,c,tf,"0"*64,True)
            self.assertFalse(out.exists())

    def test_complete_tape_and_dry_analysis(self):
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"eval";r=Path(td)/"result.json"
            score(out,*self.args(),True)
            token=digest(out/"seal.json")
            run(out,r,token)
            s=json.loads(r.read_text())
            self.assertTrue(s["dry"])
            for a in s["Splits"].values():
                self.assertEqual(a["underlying_violations"],0)
                self.assertEqual(a["total_policy_episodes"],1056)
                self.assertTrue(all("p_holm" not in c for c in a["method"].values()))
            with (out/"id.raw.gz").open("ab") as f:f.write(b"junk")
            with self.assertRaisesRegex(ValueError,"scoring checksum"):read_score(out,token)

    def test_math_fixtures(self):
        np.testing.assert_allclose(adjust([.04,.003,.015]),[.04,.009,.03])
        hist=np.zeros(101);hist[80]=2;hist[40]=98
        self.assertAlmostEqual(hi_tail(hist),56)
        self.assertAlmostEqual(hi_tail(hist,.025),72)
        self.assertEqual(p_less(np.zeros(24),.2),1.)
        x=np.linspace(-.02,.02,24)
        self.assertLess(max(p_less(x,.2),p_less(-x,.2)),.0166667)

if __name__=="__main__":unittest.main()
