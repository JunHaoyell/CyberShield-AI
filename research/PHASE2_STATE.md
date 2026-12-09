# CyberShield AI Phase II

Exploratory only; no confirmed RL superiority. [Phase II scope](Q001-HISTORY-CEILING/PHASE2.md) · [Q030](Q030-LOAD-BELIEF-PLANNING/REPORT.md) · [Q031 feasibility audit](Q031-PHASE2-FEASIBILITY-AUDIT/REPORT.md). Audit rechecked all 30 reports and selected raw comparisons; learned pilots worse, stronger delayed recovery planners are nonlearning baselines, and no formal candidate is justified. Next implement a unified 100-tick development benchmark and verifier for delay, service windows, and declared model misspecification, with strong deterministic and distribution-aware same-information planners. Preserve Phase I and untouched confirmation data.


[Q032](Q032-UNIFIED-DEVELOPMENT-BENCHMARK/REPORT.md) ran a common 100-tick/5-tick-cap development benchmark with same nominal information, one-/two-step distribution planners, maximum-duration planner and window rule. 9984 archived simulations; zero cap excesses, seven checks and identical repeat. No RL training/formal input. Next isolate sensor, transition/recovery and duration probability shift on common windows (full factorial); address calibration transfer and compare at matched downtime against distribution_2 before a new learner.

[Q033](Q033-FACTORIAL-CALIBRATION-TRANSFER/REPORT.md) isolated three probability shifts on common windows and common tapes. Compared frozen transfer and downtime-only endpoint reweighting on disjoint inputs; 6 calibration targets unbracketed. 5376 raw runs, identical rerun. Next check multi-endpoint calibration overlap/transfer against strong comparators before training; no formal tests.

[Q034](Q034-CALIBRATION-OVERLAP/REPORT.md) reaudited Q033 and ran an expanded frozen price bank with local, nominal transfer and leave-one-shift-out two-endpoint calibration without risk-based selection. All 24 local targets bracketed; compare residual transfer gaps vs strong baselines before training. 10224 synthetic trials, duplicate replay, no formal samples. Next assess matched-downtime sensitivity and compare two-step against strong maximum-duration baseline.

[Q035](Q035-DOWNTIME-FRONTIER/REPORT.md) compared finite-library risk frontiers at 8 equal targets using Q034 calibration and new paired development input. 51/64 close to the one-step portfolio, 19 meeting the 1-unit improvement screen and 4 the symmetric deterioration screen. Next separate calibration selection uncertainty and matched-downtime sensitivity from learning opportunity; no formal or training data.

[Q036](Q036-CALIBRATION-STABILITY/REPORT.md) audited Q035 and tested nine signals on 80 fresh paired development tapes and 1,024 paired calibration/development resamples. 4/9 retained the directional practical screen with fixed weights, highest joint resample retention 393/1024. Next look for mechanism-level headroom not tied to rankings of these exploratory points; no formal evaluation.

[Q037](Q037-LOOKAHEAD-MECHANISM/REPORT.md) isolated next-alert response from remaining depth while preserving common public state and continuation. 114 forecast-alert changes vs 515 depth-only changes on 48587 sampled decision states. Fixed prices, no equal-downtime claim or formal data. Next study optimism from a full-state continuation approximation or test distinct headroom, rather than tune on Q036.

[Q038](Q038-CONTINUATION-BIAS/REPORT.md) built an exact short-horizon partially observed comparator for 144 diagnostic roots, checking action-value optimism separately from first-action regret. No matched downtime or learning claim. Next test a same-information feasible continuation value in the 100-tick development benchmark rather than tune fragile Q035 signals.

[Q039](Q039-FEASIBLE-SCHEDULE-TAIL/REPORT.md) validated a same-information two-booking calendar continuation analytically then compared it to one-/two-step QMDP in new 100-tick development tapes. 3696 runs, 15 close comparisons; 3/7 and 3/8 met the practical risk screen, no formal or training data. Main independently advanced via PR #4; research branch remains separate.

[Q040](Q040-COMPLETION-RECOURSE/REPORT.md) isolated publicly observable completion-time recourse against fixed schedules and two-step planning. 1/16555 choice changes in the price-4 diagnostic; 3648 comparison and 192 diagnostic runs, no training or formal input. Fixed-tail comparator differences <=0.072 and only one changed price-4 action; stop tuning recourse in this fixture. Next isolate finite booking truncation with an exact small-model comparator before extending the planner.

[Q041](Q041-BOOKING-TRUNCATION/REPORT.md) isolated the two-booking truncation in an exact no-informative-alert model. Deterministic independent schedule enumeration, stochastic Bellman recourse and explicit equal-downtime feasibility were recorded. No formal data or learning. Next consider exact reduced-horizon extra-booking search as a development comparator, not evidence of superiority.

[Q042](Q042-REACHABLE-BOOKING-PRUNING/REPORT.md) verified a reachable booking count cap on 922 public states; exact actions and costs at 108 medium-horizon roots preserved with fewer cached states. Next integrate it into a longer noisy-observation development planner and measure computation and fair outcomes. No training/formal inputs.

[Q043](Q043-NOISY-ROLLING-BOOKING/REPORT.md) validated reachability-pruned jump recursion and compared two vs three planned bookings on the same 8-step forecast in a 100-tick noisy development benchmark. 1584 paths, empirical comparison against strong two-step QMDP; no formal or learning input. Next audit finite rolling horizon and late weighted service windows.

[Q044](Q044-ROLLING-WINDOW-BIAS/REPORT.md) isolated finite booking lookahead with passive cost held fixed. 128 diagnostic roots and 1468 100-tick shadow states; alternate actions not executed. Next justify selective event-window expansion with matched downtime rather than tuning booking count. No training/formal tests.

[Q045](Q045-SELECTIVE-HORIZON/REPORT.md) ran selective public window expansion against fixed short/long horizons and two-step QMDP with independent development tapes and calibrated endpoint mixtures. 2640 paths; no formal data or training. No risk points meet practical screen; stop calendar trigger tuning. Next audit Q032–Q045 evidence and screen a genuinely distinct mechanism before any learner, preserving full-information/planner baselines.

[Q046](Q046-SHARED-REGIME-SCREEN/REPORT.md) audited Q032–Q045 report provenance and Q045 raw means. A matched one-booking correlated risk diagnostic had at most 0.001721 over a per-service factor rule and no learning implication; next check temporal persistence/nonstationarity against exact joint filter and strong history rules.
