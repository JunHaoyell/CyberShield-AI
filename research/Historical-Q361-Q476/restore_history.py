#!/usr/bin/env python3
"""Verify or reconstruct losslessly deduplicated research member files."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

def hash_file(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024), b''):
            h.update(b)
    return h.hexdigest()

def safe_rel(name):
    p=PurePosixPath(name)
    if not name or p.is_absolute() or '..' in p.parts or '\\' in name:
        raise ValueError('Unsafe relative archive member')
    return Path(*p.parts)

ap=argparse.ArgumentParser()
ap.add_argument('--pack',type=Path,required=True,help='Extracted historical data archive directory')
ap.add_argument('--final',type=Path,required=True,help='Extracted Q477/final directory')
ap.add_argument('--archive',help='Archive file name from ARCHIVES.tsv; omit to verify all records')
ap.add_argument('--out',type=Path,help='New directory to reconstruct requested archive member files')
args=ap.parse_args()
index=json.loads((args.pack/'HISTORY_INDEX.json').read_text())
archives=[a for a in index['archived'] if not args.archive or a['archive']==args.archive]
if not archives or (args.out and not args.archive):
    ap.error('Specify one known --archive to reconstruct with --out')
if args.out:
    args.out.mkdir(parents=True,exist_ok=False)
digests=set()
zips={}
records=0
for archive in archives:
    for m in archive['members']:
        records+=1
        digest=m['sha256']
        locator=(m.get('object'),m.get('final_file'),m.get('final_zip'),m.get('member'))
        key=(digest,locator)
        if not args.out and key in digests:
            continue
        if 'object' in m:
            assert m['object']==digest
            file=args.pack/'objects'/safe_rel(digest)
            actual=hash_file(file)
            b=file.read_bytes() if args.out else None
        elif 'final_file' in m:
            file=args.final/safe_rel(m['final_file'])
            actual=hash_file(file)
            b=file.read_bytes() if args.out else None
        else:
            archive_path=args.final/safe_rel(m['final_zip'])
            if archive_path not in zips:zips[archive_path]=ZipFile(archive_path)
            b=zips[archive_path].read(m['member'])
            actual=hashlib.sha256(b).hexdigest()
        if actual!=digest:
            raise SystemExit(f"SHA-256 mismatch: {archive['archive']}:{m['path']}")
        if args.out:
            target=args.out/safe_rel(m['path'])
            target.parent.mkdir(parents=True,exist_ok=True)
            with target.open('xb') as f:f.write(b)
        digests.add(key)
for z in zips.values():z.close()
print(f'PASS: {len(archives)} archive manifests, {records} member records, {len(digests)} unique verified storage references')
