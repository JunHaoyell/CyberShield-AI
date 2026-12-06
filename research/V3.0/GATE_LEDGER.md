# V3.0 gate ledger (interim internal audit)

PASS denotes evidence for a named gate, not overall project sign-off. UNVERIFIED denotes an open verification task, not proof that the work failed. IDs below refer to EXPERIMENT_REGISTRY.csv and immutable run reports.

| Gate | Status | Evidence and remaining verification |
|---|---|---|
| G01 | PASS | H001 prespecified hypotheses, thresholds, seed counts and analysis before I001 fit/calibration and J001 test generation; git parent chain preserved. |
| G02 | PASS | A001 exact availability semantics, B001 latent-state/belief equations and H001 100-tick model; distinct hard, soft and expected constraints. |
| G03 | UNVERIFIED | A001/B001/D001/I001 automated fixture evidence, but extend boundary checks for observation noise, zero hazard, and assumption-break cases before final sign-off. |
| G04 | PASS | R008 historic V0.1 training CSV byte-identical; R008 numeric comparison and seven direct fixture test calls recorded; not described as formal Pytest. |
| G05 | PASS | A001 exact hard-budget proof under modeled assumptions, K/I/J complete held-out evidence, no-intervention witness feasible. Not a real-world guarantee. |
| G06 | UNVERIFIED | G001/H001/J001 strong rules, three learning methods and tiny exact planner. Training/probe resource asymmetry is disclosed; articulate the sensitivity and fairness audit centrally. |
| G07 | PASS | I001/J001 24 independent final training IDs per candidate on common evaluation batteries, not only evaluation seeds. |
| G08 | PASS | Distinct dev, final fit, calibration, ID/OOD, I001 seal tamper tests and J001 nonoverlapping actual channel key sets; no retuning after test. |
| G09 | PASS | J001 fixed ID and separate regimes/keys for descriptive OOD; no OOD formal superiority claim. |
| G10 | PASS | J001 verified raw episodes and seed-level means/medians/SDs, absolute and fractional deltas, conditional bootstrap uncertainty and Holm–TOST analysis. |
| G11 | UNVERIFIED | F001 contains mechanism ablation, C001 Pareto, and J001 descriptive OOD. Additional shield/duration/observation sensitivity and failure boundary planned on fresh development namespace. |
| G12 | PASS | J001 strict constraint and excess analysis, zero excess under bounded model plus differentiated downtime-match gate. |
| G13 | PASS | I001 & J001 code, pinned dependencies, immutable config, commands and raw evidence; no external targets, files or credentials required. |
| G14 | PASS | K001 full internal repeatability from committed source object and all formal hashes; no third-party independent replication alleged. |
| G15 | UNVERIFIED | Key current references checked in reports; final-paper bibliography review pending. |
| G16 | UNVERIFIED | Crosswalk in LITERATURE.md; final contribution/novelty audit still required. |
| G17 | UNVERIFIED | English paper needs full draft, not just run reports. |
| G18 | UNVERIFIED | Tables reported inline with tracked values; canonical generators, figures and number cross-checks needed for paper. |
| G19 | PASS | FAILED_EXPERIMENTS.md, LIMITATIONS.md, retained dry failure logs and J001 negative ID evidence; no omitted bad seeds in confirmatory run. |
| G20 | UNVERIFIED | Per-round defensive boundary complied with, but formal final cross-check and safety audit not yet completed. |

This is an internal project ledger. No external peer review, badge or independent laboratory reproduction is claimed.
