# Exact audit inputs

Materialize the following paths from private commit `855329e8bb4b764abdad3d1cee8a38b867e45cfe`, preserving bytes. Copy the block below into a mapping or use an authenticated Git clone's `git show COMMIT:PATH` to write an empty scratch folder.

| Local audit filename | Repository pathname |
|---|---|
| ledger.md | research/V3.0/GATE_LEDGER.md (pre-final parent object, intentionally 19 PASS and G20 open) |
| MANUSCRIPT.md | research/N001-MANUSCRIPT-20261206T0610Z/MANUSCRIPT.md |
| analyzed.json | research/J001-FINAL-EVAL-20261206T0210Z/analyzed.json |
| plan.json | research/H001-CONFIRM-20261206T0010Z/plan.json |
| calibration-seal.json | research/I001-STAGED-20261206T0110Z/frozen/calibration-seal.json |
| fit-seal.json | research/I001-STAGED-20261206T0110Z/frozen/fit-seal.json |
| manuscript-audit.json | research/N001-MANUSCRIPT-20261206T0610Z/audit.json |
| replay.log | research/K001-CLEAN-REPLAY-20261206T0310Z/replay.log |
| stress.json | research/L001-STRESS-20261206T0410Z/summary.json |

Under `source/`, place each entry from `source-manifest.json`, taking original code from repository path `research/<path>` at the same pinned parent. Run `python final_audit.py` and compare with the saved JSON. For repeating original experiments instead of this static review, follow K001 and L001 instructions from the frozen delivery index.
