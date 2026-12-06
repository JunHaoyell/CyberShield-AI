# V3.0 defense research state

Latest [I001 staged confirmation training/calibration freeze](../I001-STAGED-20261206T0110Z/REPORT.md); [H001](../H001-CONFIRM-20261206T0010Z/PREREGISTRATION.md) is preregistration. 72 models completed, 24 independent train IDs per method; models, calibration weights, and raw audit artifacts frozen. No formal ID/OOD tapes or results exist. Main untouched; historical H source unverified.

Next: use exact I001 runner and frozen assets. Verify calibration seal SHA-256 `cbf6d54e44667c2c831431b491c440c33c0b3ecd28d1fdb7c8dca88dc3c376aa` against GitHub and artifacts, then explicitly run `python staged.py evaluate frozen --seal <SHA>` in a copied workspace after checking evaluation was never attempted. Save all independent ID/OOD traces, outputs, statistics, and evidence without changing the preregistration. No refit before first formal evaluation. See I001 report and plan.
