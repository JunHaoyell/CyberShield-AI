# CyberShield AI V3.0 · Frozen research delivery

**Internal quality gates: 20/20, for the bounded synthetic model only.**

The three tested learning methods did not achieve the preregistered in-distribution risk improvement over a downtime-calibrated rule mixture. Under almost matched availability, the shielded actor had 1.817 more charged high-risk ticks and 0.012 fewer downtime ticks per 100-tick run. A bounded-duration hard gate prevented observed over-budget trajectories, but did not when the duration limit was understated in stress testing. The negative result is retained, not tuned away.

| Deliverable | Where to start |
|---|---|
| English paper draft, 21 elements | [Private manuscript v0.1](../N001-MANUSCRIPT-20261206T0610Z/MANUSCRIPT.md) |
| Formal results, raw data, per-seed and per-regime analysis | [J001 result and raw reconstruction instructions](../J001-FINAL-EVAL-20261206T0210Z/REPORT.md) · [analyzed data](../J001-FINAL-EVAL-20261206T0210Z/analyzed.json) |
| Preregistration, executable simulator, trained tables and calibration | [H001 plan](../H001-CONFIRM-20261206T0010Z/PREREGISTRATION.md) · [I001 sealed code/models](../I001-STAGED-20261206T0110Z/REPORT.md) |
| Reproducibility | [K001 clean rerun](../K001-CLEAN-REPLAY-20261206T0310Z/REPORT.md) · [cumulative guide](REPRODUCIBILITY.md) |
| Stress tests, ablations and failures | [L001 sensitivity](../L001-STRESS-20261206T0410Z/REPORT.md) · [F001 mechanism ablation](../F001-DUAL-20261205T2210Z/REPORT.md) · [failed/negative experiments](FAILED_EXPERIMENTS.md) |
| Figures, data behind figures and baseline fairness | [M001 figure package](../M001-FIGURES-20261206T0510Z/REPORT.md) · [fairness](../M001-FIGURES-20261206T0510Z/FAIRNESS.md) |
| References | [Manuscript source manifest](../N001-MANUSCRIPT-20261206T0610Z/references.json) · [literature crosswalk](LITERATURE.md) |
| Final independent role checks within the project | [Internal report](../O001-FINAL-AUDIT-20261206T0710Z/REPORT.md) · [20-gate ledger](GATE_LEDGER.md) |

The proof assumes no background outage, nonoverlapping recovery and a valid duration bound. Neither publisher submission, outside replication, real-world deployment nor a security certification has occurred. The repository remains private, with all final evidence indexed on the research branch and main unchanged.
