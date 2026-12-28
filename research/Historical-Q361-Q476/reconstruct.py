#!/usr/bin/env python3
"""Join and verify the exact, public archival copy; do not overwrite outputs."""
import hashlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
PARTS = HERE / 'archive-parts'
EXPECTED, OUTPUT = (HERE / 'ARCHIVE.sha256').read_text().strip().split(None, 1)
OUTPUT = HERE / OUTPUT.strip()
if OUTPUT.exists():
    raise SystemExit(f'Output already exists: {OUTPUT.name}')
parts = []
for line in (PARTS / 'SHA256SUMS').read_text().splitlines():
    digest, name = line.split(None, 1)
    p = PARTS / name.strip()
    if p.parent != PARTS or not p.name.startswith('CyberShield-Historical-Data-public.zip.part-'):
        raise SystemExit('Invalid manifest member')
    if hashlib.sha256(p.read_bytes()).hexdigest() != digest:
        raise SystemExit(f'Invalid part: {p.name}')
    parts.append(p)
assert parts and parts == sorted(set(parts))
h = hashlib.sha256()
tmp = OUTPUT.with_suffix('.zip.partial')
try:
    with tmp.open('xb') as f:
        for p in parts:
            b = p.read_bytes()
            f.write(b)
            h.update(b)
    if h.hexdigest() != EXPECTED:
        raise SystemExit('Combined archive SHA-256 mismatch')
    tmp.rename(OUTPUT)
finally:
    if tmp.exists():
        tmp.unlink()
print('Verified reconstructed archive:', OUTPUT.name, h.hexdigest())
