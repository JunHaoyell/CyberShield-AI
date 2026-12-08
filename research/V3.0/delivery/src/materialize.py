"""Materialize verified project inputs from immutable Git commits; no network."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess

def relative(value):
    q=PurePosixPath(value)
    if q.as_posix()!=value or q.is_absolute() or not q.parts or any(x in (".","..") for x in q.parts):
        raise ValueError("manifest path must be a normalized relative POSIX path")
    return value

def git_blob(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()

def build(manifest, output, *, tree=None, snapshot=None):
    if (tree is None)==(snapshot is None):raise ValueError("provide one source mode")
    spec=json.loads(manifest.read_text())
    if spec["schema"]!="cybershield-strict-delivery-v1":
        raise ValueError("unsupported manifest version")
    seen=set(); loaded=[]
    for item in spec["files"]:
        src,dst=map(relative,(item["source"],item["target"]))
        if not re.fullmatch(r"[a-f0-9]{40}",item["commit"]) or not re.fullmatch(r"[a-f0-9]{40}",item["blob"]):
            raise ValueError("invalid Git reference")
        if dst in seen: raise ValueError("duplicate output")
        seen.add(dst)
        if snapshot is None:
            blob=subprocess.run(["git","-C",str(tree),"show",item["commit"]+":"+src],
                stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout
        else:
            base=snapshot.resolve()
            f=(base/item["commit"]/src).resolve()
            if not f.is_relative_to(base):raise ValueError("snapshot entry escapes source")
            blob=f.read_bytes()
        if item["blob"]!=git_blob(blob) or hashlib.sha256(blob).hexdigest()!=item["sha256"]:
            raise ValueError("hash mismatch: "+src)
        loaded.append((dst,blob))
    output.mkdir()
    try:
        for dst,blob in loaded:
            p=output/dst;p.parent.mkdir(exist_ok=True,parents=True)
            p.write_bytes(blob)
    except Exception:
        shutil.rmtree(output)
        raise
    return {"verified_files":len(loaded),"bytes":sum(len(b) for _,b in loaded)}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("manifest",type=Path);p.add_argument("output",type=Path)
    mode=p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--tree",type=Path);mode.add_argument("--snapshot",type=Path)
    a=p.parse_args()
    print(json.dumps(build(a.manifest,a.output,tree=a.tree,snapshot=a.snapshot),sort_keys=True))
