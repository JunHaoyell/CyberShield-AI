import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from materialize import build,git_blob

class Verification(unittest.TestCase):
    def fixture(self,root):
        source=b"fixture\n"; commit="a"*40
        f=root/"snap"/commit/"original"
        f.parent.mkdir(parents=True);f.write_bytes(source)
        m=root/"manifest.json"
        item=dict(commit=commit,blob=git_blob(source),sha256=hashlib.sha256(source).hexdigest(),
                  source="original",target="nested/copied")
        spec={"schema":"cybershield-strict-delivery-v1","files":[item]}
        m.write_text(json.dumps(spec)); return m,f,spec

    def test_snapshot_and_existing_output(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);m,_,_=self.fixture(p)
            self.assertEqual(build(m,p/"out",snapshot=p/"snap"),{"verified_files":1,"bytes":8})
            self.assertEqual((p/"out/nested/copied").read_bytes(),b"fixture\n")
            with self.assertRaises(FileExistsError):build(m,p/"out",snapshot=p/"snap")

    def test_tamper_rejected_without_output(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);m,f,_=self.fixture(p);f.write_bytes(b"strange\n")
            with self.assertRaisesRegex(ValueError,"hash mismatch"):build(m,p/"out",snapshot=p/"snap")
            self.assertFalse((p/"out").exists())

    def test_paths_and_duplicates(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);m,f,s=self.fixture(p);a=s["files"][0];a["target"]="../not-allowed"
            m.write_text(json.dumps(s))
            with self.assertRaises(ValueError):build(m,p/"out",snapshot=p/"snap")
            a["target"]="allowed";s["files"].append(a);m.write_text(json.dumps(s))
            with self.assertRaisesRegex(ValueError,"duplicate"):build(m,p/"out",snapshot=p/"snap")

    @unittest.skipUnless(shutil.which("git"),"git unavailable")
    def test_git_commit_reader(self):
        def git(tree,*args):
            return subprocess.run(["git","-C",str(tree),*args],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);m,f,s=self.fixture(p);tree=p/"git";tree.mkdir()
            git(tree,"init","-q");(tree/"original").write_bytes(f.read_bytes())
            git(tree,"add","original")
            git(tree,"-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-qm","Fixture")
            s["files"][0]["commit"]=git(tree,"rev-parse","HEAD").decode().strip();m.write_text(json.dumps(s))
            self.assertEqual(build(m,p/"out",tree=tree)["verified_files"],1)
