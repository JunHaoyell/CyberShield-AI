import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from staged import Bank,fit,calibrate,evaluate,digest,names

class ExecutorTest(unittest.TestCase):
    def test_wrong_phase_stops_before_tape(self):
        events=set()
        with self.assertRaises(PermissionError):
            Bank("fit",True,events).tape("id",0,"nominal",9)
        self.assertFalse(events)

    def test_end_to_end_and_tamper(self):
        with TemporaryDirectory() as d:
            root=Path(d)/"run"
            with self.assertRaises(FileNotFoundError):
                evaluate(root,True)
            fit(root,True)
            self.assertFalse((root/"id.csv").exists())
            calibrate(root,True)
            seal=digest(root/"calibration-seal.json")
            self.assertFalse((root/"id.csv").exists())
            with self.assertRaises(ValueError):
                evaluate(root,False,seal)
            w=root/"weights.json"
            clean=w.read_bytes()
            w.write_bytes(clean+b" ")
            with self.assertRaises(ValueError):
                evaluate(root,True)
            self.assertFalse((root/"id.csv").exists())
            w.write_bytes(clean)
            evaluate(root,True)
            self.assertEqual(seal,digest(root/"calibration-seal.json"))
            report=json.loads((root/"outcomes.json").read_text())
            self.assertEqual(set(report),{"id","ood"})
            self.assertEqual(len(report["id"]),len(names(True)))
            with self.assertRaises(FileExistsError):
                evaluate(root,True)

    def test_dry_namespace_distinct(self):
        de=set(); re=set()
        Bank("fit",True,de).rng("train",0,"nominal","initial",76001)
        Bank("fit",False,re).rng("train",0,"nominal","initial",76001)
        self.assertFalse(de&re)
