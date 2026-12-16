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

[Q047](Q047-PERSISTENT-REGIME-FILTER/REPORT.md) tested shared persistent latent risk with fixed five recovery windows against a calibrated window filter. 243 exact recursion checks; 768 calibration and 2304 new paired development trajectories. Known-model same-public-history advantage peaked at 0.06289; even revealed-mode average extras stayed below 0.353. No training or formal evidence. Stop tuning fixed-window mode filtering and check distinct persistence of recovery effects or variable timing using exact controlled short models.

[Q048](Q048-TIMING-PROTECTION/REPORT.md) solved 36 finite POMDP stopping fixtures with variable timing and lasting protection at a fixed 5% cost. Replayed 147456 terminal alert paths. Maximum expected exact gain over same-information rolling rule only 0.046002 per 20 ticks, or 0.230 per 100 by arithmetic, no 100-step execution or learning. Next check a distinct identifiability mechanism under controlled synthetic feedback.

[Q049](Q049-CONFIRMATION-VALUE/REPORT.md) exactly compared costly noisy confirmation against strongest fixed/rolling schedules in 108 synthetic constrained models. 8/108 gain at least 1 against no confirmation, 0/108 against either strong comparator (max 0.21047), all paths exactly 5% downtime. Next consider passive recovery-outcome identifiability; no learning/formal runs.

[Q050](Q050-PASSIVE-RECOVERY-FEEDBACK/REPORT.md) measured value of action-dependent passive synthetic recovery labels with exact inference. 90 finite models, 31428 replay leaves; maximum gain over greedy 0.717366, zero over reproducible greedy rollout, 5% downtime pathwise. End static binary feedback tuning and audit Q041–Q050 before a new distinct mechanism.

[Q051](Q051-IDENTIFIABILITY-BOUND/REPORT.md) audited Q041–Q050 reports and derived a two-model coupling lower bound on regret under identical or near-identical feedback. 120 exact fixtures; 52 had >=1 unavoidable risk unit relative to privileged information and zero availability violations. No formal testing/training; next test what distinct calibration data buys under the same information and downtime.

[Q052](Q052-CALIBRATION-TRANSFER/REPORT.md) exactly evaluated separate binary calibration labels under channel skew and reversal (270 configurations). At equal priors with known orientation, majority matches the Bayes bound for a symmetric channel; orientation reversal cancels all worst-case value absent an anchor. Still no formal tests or learner; next quantify labeled calibration anchors and transfer bias.

[Q053](Q053-LABELED-ANCHOR-TRANSFER/REPORT.md) integrated 108 models with independent labeled source anchors and blind target diagnostics. With 128 anchors per source mode, confidence gate still passed 98.58% under reversal and expected risk loss was 6.452 vs 3.25 label-blind. Next isolate labeled target anchors and fair fallback under domain uncertainty. No formal runs or learning.

[Q054](Q054-TARGET-ANCHOR-MINIMAX/REPORT.md) derived an exact minimax orientation selector for two mirrored target channels and integrated 180 labeled-anchor/diagnostic configurations. At 256 diagnostics, 65% correctness reached loss below 1 with 8 labels per target mode; 55% needed 128 on the grid and 52% remained over the line. No formal runs or training. Next audit bounded target-anchor bias/contamination.

[Q055](Q055-TARGET-ANCHOR-CONTAMINATION/REPORT.md) tested 350 exact i.i.d. synthetic contamination models and 35 least-favorable pair enumerations. At 65% accuracy, contamination bound above 23.08% makes the direction nonidentifiable; ignoring such labels gives minimax risk 3.25. End tuning this symmetric label model. Next synthesize the stage and assess costed calibration against fair public-information alternatives. No formal runs or training.

[Q056](Q056-COSTED-CALIBRATION/REPORT.md) audited Q051–Q055 and charged calibration packages to the same 5% downtime. Across 648 fixtures and 20736 fixed schedules, 54 reached 1 unit versus no purchase; zero in early-weight configurations. Known-model optimum is a stronger comparator, not RL evidence or a full adaptive bound. Next isolate adaptive purchase stopping vs strong fixed and rolling alternatives; no formal or learning runs.

[Q057](Q057-ADAPTIVE-CALIBRATION-STOP/REPORT.md) independently re-evaluated 1024 fixed schedules and exact costed stopping in 32 calibrated fixtures. At the same pathwise 5% downtime, optimal stopping gains <=0.357212 vs fixed and zero vs the full rolling fixed-schedule baseline. No training or formal data. Close static symmetric purchase stopping; next examine cross-service restoration complementarity with a new exact diagnostic.

[Q058](Q058-RESTORATION-COMPLEMENTARITY/REPORT.md) tested three abstract services with pair complement/substitution at two fixed recovery opportunities, with 192 exact configurations and 12288 histories. Best same-information exact gain over strong adaptive rolling comparator 0.003697 per 40 ticks, all paths 5% downtime. Stop tuning static two-choice complementarity; only extend to distinct resource-delay effects with exact baselines. No formal runs or training.

[Q059](Q059-SHARED-RESTORATION-RESOURCE/REPORT.md) tested shared non-overlapping repair capacity with complementarity and noisy completion-period signals. 128 exact configurations plus a fixed-one-signal ablation; max 0.441126 vs strong rolling at 5% pathwise downtime, 0/128 practical screens. No learning or formal evidence. Next synthesize and screen genuine resource queue/preemption rather than retune two mandatory repairs.

[Q060](Q060-PREEMPTIBLE-RESTORATION-QUEUE/REPORT.md) introduced uncertain length and preemption under fixed 5% reserved downtime. 96 models and 2400 exact hidden-length replays. Same-action exact advantage over strong rolling <=0.003; large locked-policy gap reflects action access. No formal tests or training. Next audit the evidence by mechanism before pursuing distinct headroom.

[Q061](Q061-MECHANISM-EVIDENCE-AUDIT/REPORT.md) audited ten immutable Q051–Q060 rounds, independently reran Q060 and reconstructed strongest-comparator effects. No learned or formal gain; separate labels, action permissions and reserved-vs-actual downtime. Next screen cross-service shared recovery uncertainty with right-censored observations and fair censor-aware rules.

[Q062](Q062-CENSORED-CROSS-SERVICE-FEEDBACK/REPORT.md) compared local censor likelihood to cross-service sharing in 108 synthetic configurations with 15576 exact public histories. Known coupling gain <=0.215901; positive pooling under actual negative coupling can worsen by 0.254272 at matched 5% downtime. No learning or formal runs; next test costed decision-dependent censor timing rather than tune coupling on these exploratory cases.

[Q063](Q063-COSTED-CENSOR-FOLLOWUP/REPORT.md) allowed paid follow-up of previously censored synthetic recovery records at the same 5% downtime. 36 exact configurations and 3888 hidden-mode/length replays; max gain 0.374085 vs no follow-up and zero vs same-information fixed or rolling plan. No formal runs/training. Close this two-record mechanism and choose distinct learnable structure.

[Q064](Q064-DEPENDENCE-TAIL-RISK/REPORT.md) shifted to dependence-sensitive secondary CVaR at exact 5% downtime: 375 static fixtures, 23 robust vs nominal tail screens, 29 vs mean policy with controlled mean tradeoff. Exact finite synthetic and objective-specific, not learned or confirmation success. Next evaluate marginal estimation and dependence uncertainty on disjoint exploratory inputs without changing the original primary target.

[Q065](Q065-EMPIRICAL-TAIL-ENVELOPE/REPORT.md) calibrated 7200 synthetic batches and verified simultaneous DKW marginal envelopes at a fixed secondary CVaR level. Mean gain vs empirical comonotone 0.05453 at n=32, near zero thereafter; no practical group, all 5% downtime. Next test narrower verified dependence structure rather than tune DKW or primary outcomes. No formal runs or training.

[Q066](Q066-DEPENDENCE-INTERVAL/REPORT.md) exactly integrated 540 calibration models with known marginals and an unknown dependence mixture. One-sided intervals covered >=95%, but worst-risk plug-in advantage was tiny/negative on average and no practical screen passed. Fixed 5% downtime, no formal runs/training. Next isolate adaptive action information for tail risk without changing the primary target.

[Q067](Q067-ADAPTIVE-TAIL-ALLOCATION/REPORT.md) enumerated 19440 two-stage allocations in 540 exact synthetic models; fixed 5% downtime. Global CVaR gained <=0.480 vs same-information conditional CVaR and <=0.921 vs fixed allocation. No practical threshold passed; secondary objective only. Return to primary risk with a distinct development hypothesis rather than tuning tail thresholds. No formal tests or learning.

[Q068](Q068-DOWNTIME-CONSTRAINT-SEMANTICS/REPORT.md) enumerated 8160 finite public-history synthetic repair trees, separating hard cap, expectation cap and chance constraint. Worst studied expectation-optimal policy violated 68.5% despite mean 5%; hard-cap optimum never violated. No change to hard 5% criterion, formal sets or training. Next examine materially different feasible abort/continuation at the hard cap.

[Q069](Q069-CHECKPOINT-CANCELLATION/REPORT.md) evaluated 11648 exact synthetic checkpoint repair trees with hard 5% cap. 113 mean-matched comparisons to same-rights rolling yielded <=.005495 risk advantage; different cancellation rights accounted for a separate 1.343294 gain. No formal tests/training. Close two-point cancellation tuning and audit remaining comparison/shift assumptions.

- Q070-E01 exact two-point duration drift: 113 frozen Q069 same-rights matches, no retraining or recalibration. For ±.05/.10/.20 shifts, mean-downtime match fails at 0/0/1 points, worst deltas .07047/.14731/.32110 ticks, always pathwise ≤5. Largest risk reduction .26491 (not matched), zero practical screens. See `research/Q070-DURATION-SHIFT-CERTIFICATE/REPORT.md`. Next audit Q061–70 and choose a structurally distinct, identifiable mechanism; retain holdouts.

[Q071](Q071-COMPARATOR-LEDGER/REPORT.md) audited the immutable Q061–Q070 reports and independently constrained Q070's 113 frozen comparisons to |mean downtime difference| ≤.20 across ±.20 speed-probability drift. Maximum comparable risk reduction .19406 versus unrestricted .26491 across the frozen pairs, no formal evidence. Next test action-dependent completion feedback in a persistent synthetic operating mode at equal costs, against posterior-greedy and posterior-sampling rules with a short exact bound; no old holdout reuse.

[Q072](Q072-PERSISTENT-SELECTIVE-FEEDBACK/REPORT.md) exactly evaluated 324 synthetic selective-feedback bandits at fixed 5% downtime per block. Maximum same-information short-rollout gap 5.923 across 12 blocks, but <0.494 per 100 ticks; zero practical per-block screens. Compare information-directed and diagnostic-then-stop baselines before any training; frozen formal sets unchanged.

[Q073](Q073-INFORMATION-DIRECTED-COMPARATORS/REPORT.md) recovered all 324 Q072 synthetic fixtures and strengthened comparisons with IDS and diagnose-then-stop. Strongest 12-block advantage shrank from 5.923 to .3673 total (.03061 per 100), no meaningful screen. No training or formal runs. End fixed-mode horizon tuning; next isolate genuine mode switching and compare against resettable same-information diagnosis.

[Q074](Q074-SWITCHING-RECOVERY-MODE/REPORT.md) evaluated 160 exact Markov-switching controlled-sensing models. Same-information rolling, resettable one-diagnosis and fixed-period baselines remove practical gaps; maximum 0.112369 total, 0.017731 per 100, zero breaches at fixed 5%. No learner or holdout data. Close binary switching sweep; screen an explicitly distinct resource-budget allocation mechanism by analytical counterexample and strong same-information comparators.

[Q075](Q075-IRREVERSIBLE-SETUP-RECOURSE/REPORT.md) examined early setup and later reallocation on the same hard 5-tick budget. 648 synthetic fixtures, 911736 exact policy maps. Up to 3.5 vs static, 9.6 vs no setup permission, only .600 vs strong equal-information recourse. Zero practical screens or formal/RL experiments. Next isolate a cheaply solvable conditional allocation baseline before extending temporal setup structure.

[Q076](Q076-MARGINAL-ALLOCATION-BOUNDARY/REPORT.md) validated discrete marginal greedy against DP/enumeration on all 23328 conditional recourse problems from Q075. In a separate 324 threshold diagnostics, greedy lost in 70 (max 5.6) but concavity-guarded integer DP always matched enumeration. Same information, fixed hard budget; this is solver structure, not RL. Use threshold-aware strong rolling DP before any cross-window carried-effort experiments.

[Q077](Q077-CARRIED-THRESHOLD-PROGRESS/REPORT.md) examined threshold completion and carried effort in 144 four-stage 100-tick fixtures. All 11520 paths used 5 ticks. Same-rights rolling with one future signal equaled exact in all fixtures; 5.701 arose only from removing carry ability. No training/formal runs. Diagnose structural horizon/independent-feedback limits rather than tune this family again.

[Q078](Q078-DELAYED-SIGNAL-LIMIT/REPORT.md) replayed all Q077 and ran 192 signal timing/capacity perturbations, 50688 policy paths at exactly 5/100. Delayed reliable signals yield one 1.900 gap vs two-signal rolling, but same-rights three-signal rolling matches there; max residual .21987, no ≥1. Close exogenous signal timing family; keep fixed heldouts and summarize mechanism evidence before selecting any new training fixture.

[Q079](Q079-COMPARATOR-SCOPE-AUDIT/REPORT.md) audited immutable Q069–Q078 reports and verified identical independent Q078 replay (192 rows). Distinguishes permission, weaker static/short-lookahead references, horizon units and drift-matched constraints; no final RL gain or formal/training samples. Close fixed-signal and threshold timing sweeps; next use a falsifiable ambiguity/model-error fixture screened on the original hard budget and same-information strong comparator.

[Q080](Q080-PRIOR-AMBIGUITY-MINIMAX/REPORT.md) solved 648 fixed-5%-downtime ambiguity fixtures with independent primal/dual checks. 53 practical worst-risk cases vs nominal; two vs deterministic robust, both replicated by blind randomized robust policy. Max against stronger deterministic-adaptive / blind-random envelope .8824, zero practical screens. Next evaluate finite calibration uncertainty against the same strong randomized comparator; no formal or training samples.

[Q081](Q081-FINITE-PRIOR-CALIBRATION/REPORT.md) verified all Q080 values, then integrated exact independent labeled calibration counts in 648 settings. CP minimum grid coverage 97.86/96.73/95.35%, yet robust rule increases mean true loss by .373/.088/.019 vs smoothed plug-in. Strong same-information maximum gain .0277, no practical screens, all 5% hard, no training/formal. Next distinguish identifiable vs unidentifiable calibration-target shift without retuning interval levels.

[Q082](Q082-PRIOR-CHANNEL-IDENTIFIABILITY/REPORT.md) constructed 432 positive-orientation model-pair fixtures with exactly equal unlabeled alert distributions. Of 288 distinct pairs, 65 minimax regret bounds ≥1 (max 2.641). Robust policy improves weak nominal regret ≥1 in 11; per-decision signal helps versus blindness in 5, not identification or RL. Next quantify value of finite alert-stratified target anchors with explicit costs. Hard pathwise 5%, no formal/learning samples.

[Q083](Q083-COSTED-STRATIFIED-ANCHORS/REPORT.md) repeated Q082 baseline and integrated fixed or random target labels in 24 selected pairs × three sizes. One-tick charge leaves 24/72 practical gains vs no labels for both designs; fixed stratification adds at most .1912 vs random and can lose. Information gain not RL. Next compare genuinely incremental costed acquisition vs same-information stopping rules; holdouts untouched.

[Q084](Q084-INCREMENTAL-ANCHOR-STOPPING/REPORT.md) solved 24 Q083 model pairs × three costs/caps schedules with two labels per paid tick. Adaptive design maximum net vs no labels 2.321, only .01402 vs randomized fixed or same-information stop rules. All 5/100 by construction and primal/dual checked, no training/formal. Next consider missing/asymmetric label feedback rather than enlarge the same package cap.

[Q085](Q085-ANCHOR-QUALITY-DEGRADATION/REPORT.md) screened 240 costed target-label designs with known erasure, asymmetric flip and informative missingness. Paid gain ≥1 in 16/48 clean vs 12/48 half erased and 10/48 asymmetric. Strong same-information fixed stratification vs random gain <=.2105. No training/formal, fixed 5/100. Stop known-noise tuning and consolidate reportable boundaries; only check structural uncertainty with auditable source assumptions.

[Q086](Q086-UNKNOWN-RETURN-IDENTIFICATION/REPORT.md) derived sharp one-attempt TV for unknown class-specific return floors and finite fixed-strata coupling lower bounds, 1440 pair/floor models. At .25 floor 128/288 indistinguishable pairs, ≥1 lower bound after 8 attempts in 23; at .50 no exact equivalence, 16 certified ≥1 after 2 and 0 after 8. Scope excludes adaptive acquisition and real return guarantees. No formal/training. Consolidate Q080–86 manuscript evidence and decide identifiable independent next fixture.

[Q087](Q087-ADAPTIVE-LABEL-LOWER-BOUND/REPORT.md) independently reproduced all 1440 Q086 rows and extended overlap certificate to adaptive stratum selection/stopping on its fixed witness pairs. At .25 conditional return floor with 8 attempts, 22 pairs still have regret lower bound ≥1 (fixed certificate 23); absence of bound is not sufficiency. English exploratory note is separate from frozen Phase I. Next screen an independently identifiable synthetic fixture before renewed training; no formal/training.

[Q088](Q088-SELECTIVE-LOGGING-SUPPORT/REPORT.md) screened 405 100-tick/5-tick offline contextual models. Zero support yields 50% error regardless of dataset size; meaningful information gain appears with coverage, yet the simple same-log likelihood sign rule attains the symmetric-family bound. No training/formal. Next screen a multi-context identifiable transfer model with equal logged data, strong estimator and frozen formal sets untouched.

[Q089](Q089-CROSS-CONTEXT-TRANSFER/REPORT.md) exact 540-fixture cross-context screen with equal 5/100 pathwise cost. Full pooling helps ≥1 in 24/108 when sharing is exact but harms ≥1 in 15/108 at .75 correlation probability and 37/108 at .5. When .5 is possible, target-only is minimax absent independent paired calibration. No new formal/training. Next screen costed independent paired calibration against strong partial pooling, not frozen tests.

[Q090](Q090-COSTED-PAIRED-CALIBRATION/REPORT.md) extended Q089 with independent paired logs, 720 exact fixtures at 5/100 downtime plus 1 offline risk-equivalent package cost. 33/720 beat both no-purchase baselines by ≥1 (all negative correlation); none also beat same-data plug-in by ≥1, max joint edge 0.194. All 144 groups worst-case net ≤−1 when independence included. No training/formal. Next consolidate Q088–Q090 into an exploratory English note and audit assumptions before a scientifically distinct mechanism.

[Q091](Q091-TRANSFER-CALIBRATION-AUDIT/REPORT.md) independently audited 1665 Q088–Q090 rows and wrote an English exploratory appendix. Added the common-support first-purchase bound: under the null, net excess risk ≥ fee × alternative purchase probability / max likelihood ratio, verified on 48 configurations. Strict threshold reproduced (borderline tolerance audit separate). No training or formal testing. Close tuning on this fixed-cost family; next screen a genuinely different shared free signal or another distinguishable mechanism.

[Q092](Q092-FREE-SCREEN-SUPPORT/REPORT.md) tested 864 independent synthetic fixtures with a free non-directional correlation flag and costed calibration. Under a strict null no-harm constraint, 96/288 at structural zero FPR improve ≥1 on alternatives; both positive FPR slices give 0/288. With 0.02 risk tolerance at null, 2% vs 10% FPR give 96 vs 8/288. Under fixed symmetric prior the flag's max gain over same-fee no-flag Bayes is 0.449, no practical improvement. No formal/training. Next quantify finite validation of an FPR bound; do not equate no observed false alarms to structural zero.

[Q093](Q093-FINITE-FPR-VALIDATION/REPORT.md) replayed all 864 Q092 CSV rows byte-identically and quantified 672 fixed-sample exact validation conditions. Fee 1, null harm cap .02, one-sided 95%: zero errors needs 149 independent cases, 217 per endpoint for four, 437 per endpoint with .01 FPR drift. At true .005, 149 cases pass only .474, versus .967 at 600. All-correlated 149 observations at true .04 pass .96 vs iid .002283. No training/formal. Archive this line; next try a different service-recovery information mechanism and screen against exact same-rights control first.

[Q094](Q094-CORRELATED-SERVICE-RECOVERY/REPORT.md) opened a new synthetic three-service fixture: same marginal failure rates, varied pairwise shared shock and joint business-loss weights, exactly 5/100 spent for each strategy. 1152 exact configurations; joint scoring beats additive-only by ≥1 in 154 but product-projection strong comparator by max .406608, 0 ≥1. Joint rule matches exhaustive state transitions everywhere. No training/formal. Next independently screen two recovery opportunities and intervening feedback against an equal-rights strong rule.

[Q095](Q095-TWO-RECOVERY-FEEDBACK/REPORT.md) evaluated 6,912 exact two-stage fixtures using all Q094 inputs and 27 contingent plans per initial observation. Same-feedback rolling comparator loses at most .176908; feedback value over optimal open-loop at most .522740. Fixed 2+3/100 downtime. No training/formal. Close this static two-step family; consider new fault arrivals influenced by recovery, with matched rights and exact reference.

[Q096](Q096-PROPAGATING-SERVICE-FAILURES/REPORT.md) tested 1152 exact two-slot models with recovery-dependent propagation. 288 zero-propagation rows reproduce Q095; exact improves ≥1 over pre-propagation first-action rule in 215, but 0 over cascade-aware rolling (max .754167). Same pathwise 5/100. No training/formal. Next test recoverability of a misspecified dependence direction with identifiable, shared synthetic feedback and a model-based learner baseline; do not amplify loss weights to manufacture results.

[Q097](Q097-SYNTHETIC-DIRECTION-CALIBRATION/REPORT.md) verified 288 Q096 oracle costs and screened 1728 exact two-direction calibration fixtures. At n=32 per arm and .90 readout, average classification error .001508; 13/144 had ≥1 risk improvement vs no data (max 1.852) before charging data costs. 0/1728 reach 1 vs fair same-data plug-in; posterior max .521. No RL/formal. Next stress independently specified measurement misspecification before closing this mechanism.

[Q098](Q098-BALANCED-MEASUREMENT-DESIGN/REPORT.md) evaluated 1296 exact calibration-design fixtures and matched Q097 prior/oracle for 144. Offset half the latent contrast aliases direction exactly; stronger offset makes fixed-rule errors rise .633→.889 with more samples. Balanced sensor-swap at same n gives .021 error in the aliased case at n=128/arm. This is information design, not same-data RL advantage, and excludes calibration costs. No training/formal. Consider fixed residual-bias/cost bounds before closing the mechanism.

[Q099](Q099-RESIDUAL-BIAS-COST/REPORT.md) checked 3456 exact residual-bias/cost cases and replayed 288 Q098 zero-residual points. Residual equal to half contrast aliases data even with device IDs. At 128 per arm, residual .25 and cost .75, max net gain over not buying is .99164; zero ≥1. No training/formal. Close this calibration branch of inquiry and audit Q094–Q099 in an English note before a distinct mechanism.

[Q100](Q100-RECOVERY-EVIDENCE-AUDIT/REPORT.md) independently audited 15,696 archived Q094–Q099 rows (nested, not independent) with 2,016 cross-run matches. Added English evidence appendix separating optimization, feedback, and data acquisition. No training/formal and no gate advancement. Close this model family; next check whether a distinct multistep recovery mechanism remains after screening earlier work for duplication.

[Q101](Q101-ACTION-DEPENDENT-PROGRESS/REPORT.md) checked Q060/Q077 overlap then isolated action-dependent noisy completion in 216 exact two-job fixtures. Equal-budget 5/100. Blind replacement costs ≥1 in 30; max exact edge over one-feedback rolling .495; two-feedback rolling matches all. No training/formal. Next diagnose structural horizon vs job-count reasons before changing models.

[Q102](Q102-THIRD-RECOVERY-JOB/REPORT.md) reproduced all 216 Q101 numerical cases, screened 432 new three-job variants at fixed 5/100. Two-feedback rolling remains exact, including 162 models with first-slot information. No formal/training. Treat simple job-count change as closed; consider certified policy compression or a non-equivalent mechanism, not more weight tuning.

[Q103](Q103-EXACT-BELIEF-CACHE/REPORT.md) rebuilt exact planning on all 432 Q102 fixtures with gcd-canonical integer belief. 1,296 root action values match; cache reduces action calculations from 1,584,522 to 140,346 (91.14%), merging noninformative branches adds no incremental count savings. No timing, risk improvement, training or formal. Next measure actual cost vs memo and strong short rolling, then close the engineering note.

[Q104](Q104-PLANNING-TIMING/REPORT.md) timed full closed-loop policy evaluation on 432 Q102 fixtures in six counterbalanced V8 blocks. Equal values in every case. Median plain 4568 ms, exact memo 414 ms, cached rolling2 398.5 ms, single-host exploratory only. No training/formal. Close this optimization thread and select an orthogonal mechanism before any new training.

[Q105](Q105-ROLLING-DOWNTIME-CAP/REPORT.md) introduced rolling 20-tick caps in addition to frozen-style 5/100 whole-episode limits in 216 synthetic fully observed fixtures. Exact vs strong conditional-mean rolling max .878906, none ≥1; 213 mean matched. Global-only optimal policy has positive local violation risk in all 216 (different rights). No training/formal. Next assess uncertain durations under identical pathwise release and reserve information.

[Q106](Q106-RANDOM-REPAIR-DURATION/REPORT.md) verified 48 Q105 deterministic fixtures and explored 240 scenarios with revealed 1/2-slot duration under the same worst-case precheck. 25% long duration: 23/96 exceed both deterministic-duration surrogates by ≥1, 20 also have ≥1 over a mean-matched surrogate; largest jointly matched witness 2.230 at 3.672 mean ticks for all. 75% long: none. No training/formal. Next test a truly stochastic short rolling comparator, not only deterministic surrogates.

[Q107](Q107-STOCHASTIC-ROLLING-COMPARATOR/REPORT.md) replayed 240 Q106 fixtures and introduced same-rights stochastic-duration rolling with 0–2 extra demand announcements. Prior 2.230 witness becomes exactly equal to all three. At .25 long-duration slice max mean-matched edge .135605; overall max mean-matched .837815 and zero ≥1. No training/formal. Close known-duration approximation track; only distinct identifiable unknown-law mechanisms merit screening.

[Q108](Q108-UNKNOWN-CONDITIONAL-DURATION/REPORT.md) screened 72 exact fixtures for two unknown, mirrored demand-dependent duration regimes with balanced offline samples and online Bayesian updates. With mean downtime matched in all cases, exact planned learning beats online-updating certainty equivalence by at most .013448/.002890/.001216 at n=0/2/4 per stratum. No training/formal. Close stationary duration mechanism; audit Q105–Q108 in a small evidence appendix.

[Q109](Q109-ROLLING-FEASIBILITY-AUDIT/REPORT.md) audited 768 Q105–Q108 rows and 6,819 full-vs-recent admission extensions. For irreversible contiguous occupancy with positive longest-duration probability, checking that duration is necessary and sufficient at admission; only total use and the prior 19 ticks affect future 20-tick guards. English appendix preserves the vanishing 2.230 apparent signal. No training/formal. Close stationary duration line; screen evidence for a genuinely distinct drift mechanism.

[Q110](Q110-DUPLICATE-RECOVERY-REPORTS/REPORT.md) isolated paired under-reporting in 216 exact synthetic fixtures. Conditional independence identifies true success, but correlation capped .5 admits exact observational equivalences with ≥1 worst-case regret in 26 repeated configurations, max 4. Finite same-data moment vs fixed sensitivity screens show both gains and harm. At fixed 5/100; no training/formal. Next screen sparse synthetic ground truth to distinguish exact aliases under a shared data cost.

[Q111](Q111-COSTED-NEGATIVE-REPORT-AUDIT/REPORT.md) evaluated 528 costed targeted vs random reference-label designs across 33 Q110 endpoint/scale fixtures. Exact minimax on each; label information helps relative to no labels, but targeting double negatives adds max .710 at free scan or .693 at .05 per excess scan, 0 ≥1. Fixed 5/100; no training/formal. Next test how false positives change the informative strata with identical costs and strong comparison.

[Q112](Q112-FALSE-REPORT-AUDIT-DESIGN/REPORT.md) introduced known shared report replacement while preserving two-world observational equivalence. 1386 exact cost and fixed-label allocation fixtures, 99 clean reference matches Q111. Some optimum allocations now sample non-double-negatives, but gain over equal-label random at most .760 free or .698 at .05 scan fee, zero ≥1. No training/formal. Close mechanism and audit Q110–Q112 in an English note.

[Q113](Q113-REPORT-IDENTIFIABILITY-AUDIT/REPORT.md) audited 2130 Q110–Q112 archive rows and 198 cross-run costs. Under common report replacement, an audited random fixed-count experiment is a garbling of its lower-replacement counterpart; 594 adjacent comparisons verify this, not targeted designs. Archived English appendix. No training/formal. Close paired-report tuning and move to a non-equivalent synthetic information mechanism.

[Q114](Q114-CONDITIONAL-SERVICE-RISK/REPORT.md) split aggregate and two service-group conditional error caps at fixed 5/100. 189/324 conditionally feasible (27 require randomization); aggregate-optimal breaks a subgroup cap in 94/189 feasible fixtures. Analytic LP is strong same-rights reference. No training/formal. Next examine uncertainty in alert-rate calibration and conditional feasibility, as a separate sensitivity.

[Q115](Q115-FINITE-CONDITIONAL-CERTIFICATE/REPORT.md) independently verified 36 Q114 feasibility cases then exactly integrated 108 two-group calibration designs. At n=64/group, robust interval certifies 58.92% on truly feasible grid vs nominal 92.71%; max unsafe selected-rule declaration falls 84.11%→3.41%. Safe rejection is not infeasibility; separate fixed 5/100. No training/formal. Next scrutinize less conservative joint confidence while preserving equal safety.

[Q116](Q116-SPLIT-CONDITIONAL-TEST/REPORT.md) replays all 108 Q115 cases and compares independent split IUT and fixed-rule validation under the same total label count. At n=64/group, full simultaneous intervals certify 58.92% vs split-quarter IUT 42.43%, despite control of false certification, and fixed alarm 41.15%. No training/formal. Close split ratio tuning; consider class-imbalanced costed sampling only as a distinct mechanism.

[Q117](Q117-IMBALANCED-CALIBRATION-COST/REPORT.md) integrated 648 conditional certification designs with fixed budget and prevalence mismatch. At budget 64 and p=.05, natural labels certify 4.76% on feasible fixtures vs 42.33% equal-count if class labels cost the same; at p=.20 and 4× premium natural wins. Pay-cost comparable, no RL or formal. Audit Q114–Q117 next, stop tuning allocation or thresholds.

[Q118](Q118-CONDITIONAL-COVERAGE-AUDIT/REPORT.md) independently checked 1,188 Q114–Q117 rows and 324 LP feasibility flags. Added ideal-data certification ceilings for sparse natural labels (64 total, prevalence .05, cap .15 needs ≥21 minority labels even with perfect observations, probability ≤2.41e−12 for the fixed certificate). Archived English appendix. No training/formal. Close conditional-certification sweep; seek a distinct primary-risk mechanism under matched constraints.

[Q119](Q119-RECOVERY-WEAR-LOOKAHEAD/REPORT.md) exact 324 synthetic recovery-wear models, fixed 5/100. Greedy loses ≥1 in 57, largest 5.420, but same-info 1-/2-feedback rolling gaps max .310/.064. No training/formal. Only a genuinely identifiable wear-law mismatch warrants follow-up; do not rescale reward or tune old fixtures.

[Q120](Q120-UNKNOWN-RECOVERY-WEAR/REPORT.md) integrated 108 synthetic two-rate wear calibration and planning fixtures. Same-data exact vs short updater max risk edge .001650/.000618/.000303 with 0/4/16 calibration records; max gain vs ignoring data .661447 before calibration fees. Fixed 5/100. No training/formal. Close short wear family; move to a non-equivalent structural condition rather than adjust scale or sample count.

[Q121](Q121-ANONYMOUS-PAIRED-FEEDBACK/REPORT.md) tested 432 synthetic mirrored-report models. Anonymous totals erase all orientation; same maximum tag count, tag-discordant design vs random tagging improves risk by max 2.033 (6/108) with free accurate tags, drops to 1.016 at .25 flips and zero at .5. This is selective data design, not a same-data RL gain. Fixed 5/100, no formal/training. Next test credible retrieval cost/loss with strong equal-budget alternatives.

[Q122](Q122-COSTED-IDENTITY-RETRIEVAL/REPORT.md) added common erasure and priced identity recovery to Q121. 64 exact baseline pairs audited; 576 fixed-budget cases compare best fixed random against mixed designs. Same price 4/192 ≥1 (max 1.267); 2×/3× premium no ≥1. Availability fixed 5/100; no formal/training. Close price sweeps and summarize scope or seek a distinct mechanism.

[Q123](Q123-IDENTITY-RETRIEVAL-AUDIT/REPORT.md) independently checked 1008 Q121–Q122 records and showed k bulk draws can simulate a targeted attempt whenever its retention rate ≤1−(1−u*r_bulk)^k under shared signal noise. 256/576 Q122 cases meet the sufficient condition, none violates dominance. Archived exploratory English appendix. No formal/training. Close identity-retrieval sweeps.

[Q124](Q124-SHARED-OUTAGE-ACCOUNTING/REPORT.md) 81 exact fixtures distinguish wall-clock union vs summed service outage under overlap. Fixed wall-clock ≤5 with identical-rights forecast rolling matches exact risk; apparent gap versus stricter summed cap (max 5) is budget semantics, not method. No training/formal. Next test whether partial availability changes rights rather than risk algorithm; no formal-set tuning.

[Q125](Q125-PARTIAL-CAPACITY-FLOOR/REPORT.md) checked 243 weighted capacity-loss sensitivity cases, replayed 81 Q124 union references. Apparent 4.625 over deterministic mean rolls becomes max .484375 vs same-rights one-state stochastic rolls; with positive capacity floor max .203125. Five capacity-equivalent ticks are not five wall-clock downtime ticks. No training/formal. Close scope and audit units before a distinct mechanism.

[Q126](Q126-AVAILABILITY-UNITS-AUDIT/REPORT.md) audits 324 Q124–Q125 rows and enumerates 36,864 candidate schedule/weight pairs. Weighted cap does not imply clock cap; 2,153 counterexamples also satisfy an instantaneous service floor. Strong same-rights differences remain <1; English evidence annex, no formal/training. Close availability accounting sensitivity and keep original 5/100 protocol.

[Q127](Q127-CONSECUTIVE-DEGRADATION-LOSS/REPORT.md) tested 72 isolated short-horizon consecutive-degradation loss models with exact hidden-duration filtering. All mean-downtime matched; max exact edge over two-feedback rule .001755, none ≥1. Hard bound 5/100, no training/formal. Close weight edits; seek materially different temporal structure.

[Q128](Q128-FINITE-ALERT-MEMORY/REPORT.md) replays all 72 Q127 configurations and isolates truncation of past alerts at common two-signal lookahead and unchanged action history. Max losses .023694/.001701/0 for retaining 1/2/3 alerts, all mean matched and pathwise ≤5/100. No formal/training. Close short-memory sweep; seek a distinct mechanism or synthesize limitations.

[Q129](Q129-ALERT-COMPRESSION-CERTIFICATE/REPORT.md) reproduced Q127–Q128 risks and evaluated a finite TV/action-gap certificate on 9,072 full-policy histories per retention limit. 99.46% probability-weighted coverage with 3 alerts, no certified disagreements, observed action equality despite posterior TV up to .0943. Offline exploratory English annex only; no training/formal. Close short horizon memory line.

[Q130](Q130-DELAYED-REPAIR-DEADLINES/REPORT.md) tested 72 delayed-effect recovery fixtures under announced demand peaks. All rolling policies match full optimal risk for 1/2-step delays; two-feedback gap max .018915 for zero delay. A single pending job limits useful starts to 3/2, making the 5-tick cap slack in delayed cases. No training/formal. Close single-service calendar; any follow-up should verify real synthetic competition for a binding shared budget before testing.

[Q131](Q131-SHARED-DELAYED-REPAIRS/REPORT.md) evaluated 72 synthetic two-service delay pipelines, shared pathwise 5/100. Cap demonstrably binds in 26 counterfactual relaxations, yet max matched gain over same-info one-state rolling .288, zero ≥1. No formal/training. Close known-delay pipeline sweep and record the distinction before new mechanism selection.

[Q132](Q132-DELAY-FEASIBILITY-AUDIT/REPORT.md) audited 144 Q130–Q131 rows and enumerated 20,067 candidate schedules. Useful starts bounded by 7/3/2 (single) or 7/6/4 (paired delays), distinguishing structural slack from 26 actual binding fixtures. Matched rolling gap remains .288. English appendix archived, no training/formal. Close fixed-delay line and choose a non-equivalent mechanism.

[Q133](Q133-ACTION-DEPENDENT-RISK-PROXY/REPORT.md) screened 192 exact synthetic reward-alignment cases at fixed 2 or 4 downtime ticks per path under the 5/100 cap. Naive alert minimization harms latent risk by at most .149787 while improving measured alerts; exact known-channel correction reproduces latent optimum everywhere. No training/formal. Next test uncertainty in measurement rather than scale reward.

[Q134](Q134-UNCALIBRATED-PROXY-BOUNDS/REPORT.md) added an exact one-decision identifiability sensitivity after Q133. In 108 synthetic cases with known report marginals but uncertain sensitivity, 44 permit opposite optimal actions and 21 have worst-case regret bound ≥1 at matched 5/100. Analytical minimax mixture is a same-information reference, not RL. No training/formal. Consider fixed independent calibration to narrow uncertainty before any further comparisons.

[Q135](Q135-COSTED-PROXY-CALIBRATION/REPORT.md) evaluated 264 exact fixed-budget label allocations for 44 Q134 opposite-action endpoint pairs. Paid labels often help versus no labels, but optimal allocation improves at most .143617 over the stronger equal-count balanced or single-channel design. Fixed 5/100; no training/formal. Audit Q133–Q135 scope, then close fixed endpoint calibration.

[Q136](Q136-PROXY-CALIBRATION-AUDIT/REPORT.md) independently audited 564 Q133–Q135 rows and enumerated 540 coupled-sensitivity cases. Shared sensitivity preserves the single-step rank; at .30 tolerance, 12 unequal-report cases admit opposite rankings. Q135 matched-label gap remains .143617. Exploratory English note; no formal/training. Close this sensitivity line.

[Q137](Q137-SEED-CLUSTER-INFERENCE/REPORT.md) exact 27 clustered paired-win designs; nominal pooled 5% rejection can reach .37231 with 10 independent seeds and 31 correlated evaluations. Cluster and seed-level tests control size in this stipulated model. No actual training/formal; preserve independent seed inference, assess budget allocation separately before any new confirmatory work.

[Q138](Q138-SEED-EVALUATION-BUDGET/REPORT.md) replays Q137 and screens 144 feasible compute-budget designs with at least 10 independent seeds. At a fixed synthetic cost, low versus high cluster dependence favors different workloads; this is illustrative planning, not a final sample size. No training/formal. Close stylized allocation sweep and return to primary cumulative risk.

[Q139](Q139-BACKLOG-CUMULATIVE-RISK/REPORT.md) returned to primary synthetic cumulative risk on 96 backlogged-service fixtures, hard 5/100. Exact versus two-state rolling is mean matched in 94, max .087398, no ≥1. No training/formal. Consider distinct job deadlines or observability, not rescaling this benchmark.

[Q140](Q140-DEADLINE-BACKLOG/REPORT.md) added per-job expiration to Q139’s synthetic queue. Same-rights exact vs two-state rolling: 94/96 matched by downtime, max .134565 and none ≥1, all pathwise ≤5/100. No formal/training. Avoid retuning deadline weights; only a well-defined different observation or complementary structural mechanism warrants more screening.

[Q141](Q141-BACKLOG-FIXTURE-AUDIT/REPORT.md) audited 192 Q139–Q140 rows, discovered and recovered a Q140 duplicate field that omitted the burst parameter, preserved original data, and confirmed 96 inputs via a source replay. A first-five-high-events rule exactly verified 32 deadline-one optimal values. No formal/training. Close the homogeneous deadline/backlog family.

[Q142](Q142-PERMANENT-REPAIR-CHANGE/REPORT.md) tested 96 permanent synthetic changepoint fixtures at fixed 5/100. Exact exceeds no-feedback calendar by max 1.3218 (3 ≥1), but same-feedback short rolling is exact. Action-recoded symmetric reports explain the equality. No training/formal. Only structurally asymmetric feedback warrants follow-up.

[Q143](Q143-ASYMMETRIC-CHANGE-FEEDBACK/REPORT.md) broke action-independent recoding with asymmetric reports in the irreversible repair model. 128 asymmetric cases plus 96 Q142 controls; max exact gain over greedy .2290625 (5 nonzero), over one-report tail .2228125, and over two-report tail 0/128 (zero gap). Matched pathwise 5/100, no training/formal. Close this specified fixture family after synthesis; do not relabel a local bound as general.

[Q144](Q144-INTEGER-FEEDBACK-CERTIFICATE/REPORT.md) independently certified the Q142–Q143 family with integer arithmetic: 320 archive rows, 224 distinct fixtures, 76,384 feasible histories, no strictly suboptimal chosen two-feedback action and exact zero root gaps. Conditional results depend on specified tie-breaking and tested parameters. No formal/training; close this family.

[Q145](Q145-COMPLEMENTARY-RECOVERY/REPORT.md) opened a distinct synthetic contiguous-package mechanism with 120 fixtures (122,880 weighted trace evaluations, not independent samples). Exact vs fixed package-length rolling max .903456, none ≥1. One longer horizon can lose 5 on deterministic boundary; audit terminal treatment. Package action ablation gap 10, not RL superiority. Fixed 5/100; no formal/training.

[Q146](Q146-ROLLING-TIE-AUDIT/REPORT.md) used integer replay of all 120 Q145 fixtures. All eight apparent ≥1 long-window losses exhibited tied delays; prefer earlier progress in ties restores exact deterministic-boundary values. Full-value gap against same-model one-step policy improvement max .37890625. Fixed 5/100, no formal/training. Close this package fixture family.

[Q147](Q147-EXPECTED-VS-PATHWISE-BUDGET/REPORT.md) separated genuinely expected-budget optima from 5/100 pathwise optima in 108 synthetic allocation fixtures. Independent tie soft-price optimum exceeds the cap on 36.97–37.98% of paths despite exact mean 5; universally positive overflow lower bound for any expected-optimal policy in 70 fixtures using the chosen supporting price. Largest relaxed gap 2.076 is not feasible; hard dynamic quantile max gap .8068. No training/formal.

[Q148](Q148-MINIMUM-OVERFLOW-FRONTIER/REPORT.md) computed exact integer convex frontiers for all Q147 fixtures. Even optimal adaptive tie control at expected-optimal reward has unavoidable pathwise overflow in 90/108 vs 70 cheaply certified previously; max minimum .376953125. Zero-price cases separately handle slack. Not a new policy benchmark or relaxation of pathwise cap; no formal/training. Close independent opportunity family.

[Q149](Q149-AVAILABILITY-SEMANTICS-AUDIT/REPORT.md) audited 216 Q147–148 rows (108 unique), independently reproducing hard value and binomial overflow and certifying 18 boundary cases analytically. Exactly 90/108 have both strict expectation-vs-pathwise optimal value gap and unavoidable overflow at expectation-optimal reward; English evidence note archived. This fixed family is closed; no formal/training.

[Q150](Q150-TIMESTAMPED-OBSERVATION/REPORT.md) evaluated 108 out-of-order synthetic timestamp fixtures in a Markov risk process with five fixed maintenance slots. A full filter gains at most .9664 vs treating arrival time as observation time, .80318125 vs latest two timestamped packets and .13696625 vs latest three. Action-independent observation/transition makes the full-filter immediate choice exact here. No formal/training; only useful follow-up is deterministic bounded replay or structurally informative timing.

[Q151](Q151-BOUNDED-DELAY-FILTER/REPORT.md) derives bounded exact replay for exogenous timestamped observations with a known lag bound. One predictive posterior plus at most L+1 report slots matches full replay at 17,280 archive checks and 12,800 long-tape diagnostics. At L=3, stage calls 15,680 vs 161,600 (not runtime); closes known bounded external delay. No formal/training.

[Q152](Q152-INFORMATIVE-REPORT-TIMING/REPORT.md) made one-step report latency depend on the hidden service condition, distinct from erasure and exogenous timestamping. 135 fixtures, 138,105 finite prefixes. Ignoring timing loses up to 5.9783 risk (78 >=1); full vs same-info timed2/timed3 max .71258/.25583, none >=1. Fixed 5/100; no training/formal. Next test whether bounded replay can retain timing likelihood explicitly, without assuming the delay law transfers.

[Q153](Q153-STREAMING-TIMING-LIKELIHOOD/REPORT.md) independently certifies a one-pending-packet streaming exact filter at all 138,105 Q152 history prefixes, storing one posterior and one bit. Counting lateness again upon payload arrival loses up to .53072054 risk, zero ≥1. Fixed 5/100; no formal/training. Close known timing family.

[Q154](Q154-BELIEF-PRECISION-BOUNDARY/REPORT.md) measured recursive belief quantization versus quantizing the exact readout only, on all 135 Q153 fixtures / 138,105 prefixes. Two midpoint levels lose up to 2.60425 (16 ≥1); four lose at most .42863, sixteen .05259. Readout-only even levels are decision-equivalent in risk under the fixed .5 threshold. Matched 5/100, no formal/training; do not generalize four-level sufficiency.

[Q155](Q155-THRESHOLD-ALIGNED-QUANTIZATION/REPORT.md) independently reproduces centered Q154 and diagnoses 270 asymmetric threshold combinations at fixed 5/100. At four levels, maximum loss 1.4063 uniform vs .814079 aligned in recursive storage; aligned readout-only exactly preserves all values. No formal/training; close known-threshold precision family.

[Q156](Q156-SHARED-PRECISION-THRESHOLDS/REPORT.md) independently reproduces Q154/Q155 and tests one shared 4-cell codebook with boundaries .35/.5/.65. Readout-only preserves all tested thresholds, but recursive worst loss 2.711 vs .814 at each edge threshold with dedicated alignment. Equal memory, no formal/training. Close precision family.

[Q157](Q157-COMPARISON-CEILING-AUDIT/REPORT.md) audited 996 archived rows; 471 reported conditional heads across four selected families after joins and precision exclusion. Exact-model ceiling vs nominated equal-rights comparator never reaches 1, while 190 restricted/relaxed headline comparisons do. No formal/training; excludes arbitrary generalization. English evidence note saved.

[Q158](Q158-EXOGENOUS-DOWNTIME-OVERLAP/REPORT.md) separated permission to repair during stochastic background outage from planning ability. Fixed finite exogenous outage count randomly placed, shared crew quota and wall-clock 5/100; 144 fixtures, exact and two-transition rolling values identical. Restricting overlap loses max 7.5408, not a fair algorithm gain. No formal/training.

[Q159](Q159-UNKNOWN-OUTAGE-RESERVE/REPORT.md) allowed uncertain total exogenous outages. Reserve worst supported total after each observation; 36/144 fixtures infeasible even without repair, 108 feasible. Exact and rolling2 equal in risk under mean-matched downtime in 108. Static reserve gap up to 4.8 unmatched or .3502 across three matched rows, not algorithm evidence. No formal/training.

[Q160](Q160-OUTAGE-SUPPORT-AUDIT/REPORT.md) exhaustively certifies the Q159 one-action reserve gate under specified support, on 6,315 candidate decisions across 24 support/crew designs (6 infeasible). Posterior mean incorrectly permits 288 candidates; static bound unnecessarily rejects 2,055. Counts are not outcome probabilities or learned effect; family closed, no formal/training.

[Q161](Q161-PARTIAL-OUTAGE-OBSERVATION/REPORT.md) derived exact worst union under mixed certified/noisy abstract outage observations. 29,129 candidate masks checked; certified evidence permits 15,918 beyond no-observation guard, while hardening noisy bits can incorrectly admit 2,341 candidates for at least one displayed pattern. Counts not operational frequencies. No formal/training.

[Q162](Q162-COSTED-OUTAGE-CERTIFICATION/REPORT.md) priced a perfect two-query pre-decision diagnostic. 135 feasible fixtures all mean-down matched for adaptive and best-fixed query; max gap .278788. vs no-query (different paid information), net ≥1 in 2 and net negative in 78. Hard 5/100; no formal/training. Seeking or certifying perfect advance information is a toy assumption, not a deployed capability.

[Q163](Q163-NOISY-DIAGNOSTIC-SUPPORT/REPORT.md) verifies no hard-budget permission or state-invariant gain from full-support noisy diagnosis at equal fee (1,620 units / 34,830 histories), checks one-sided channels and a safe state-dependent-value counterexample. No formal/training; close outage support and diagnostic family.

[Q164](Q164-COMPLEMENTARY-RECOVERY-SIGNALS/REPORT.md) evaluates complementary synthetic recovery signals under exact matched 5/100, 243 fixtures. Three-step exact beats greedy by max 1.736 (nine ≥1) but best fixed and same-rights rolling2 by max .2268/.44. No formal/training.

[Q165](Q165-MARGINAL-MATCHED-SIGNAL-DEPENDENCE/REPORT.md) keeps each signal's marginal error fixed while changing joint dependence. 243 independent rows reproduced exactly; 972 dependent rows, independent-model misspecification loses up to 3.57 (201 ≥1), matched true-model rolling2 loses at most .434. Fixed 5/100, no formal/training.

[Q166](Q166-PAIRED-ERROR-CALIBRATION/REPORT.md) distinguishes equal-read-budget paired vs independent singleton calibration. Under known marginals and equal priors for λ=0/.5, singleton error .5, best fixed pair at n=24 ranges .100593–.185531 across nine profiles; coflip-only summary loses up to .135752. No operation/holdout/training.

[Q167](Q167-CALIBRATION-POSTERIOR-DECISIONS/REPORT.md) links paired calibration to matched 5/100 recovery risk. 243 fixtures × 3 calibration sizes; after eight pairs posterior decision averaging improves up to .137289 vs hard-model choice, .33 vs same-rights posterior rolling2, .166769 vs prior-only exact. No training/formal; close this known-candidate calibration family.

[Q168](Q168-TAIL-RISK-RECOVERY-ALLOCATION/REPORT.md) starts a new tail-risk family at matched 5/100. 216 fixtures; exact precommitment CVaR improves over optimally fixed CVaR up to 1.327, but same-feedback rolling max .252. Different objective vs mean baseline max 3.79 tail improvement, can increase mean by 3.24. No training/formal.

[Q169](Q169-DELAYED-TAIL-RISK-FEEDBACK/REPORT.md) adds a one-decision delay to Q168 under same 5/100; 216 fixtures, CVaR delay cost max .981, exact vs same-information rolling max .208 (211 ties), vs fixed max 1.024 from different information. No training/formal.

[Q170](Q170-TAIL-RISK-COMMITMENT/REPORT.md) separates static precommitment, repeated conditional CVaR, and nested CVaR under 5/100. Reoptimizing fixed confidence increases ex-ante tail risk by up to 2.2374 (16/216 ≥1); nested uses a different objective. Prior Q168/Q169 values reproduced, no training/formal.

[Q171](Q171-TAIL-RISK-STATE-COMPRESSION/REPORT.md) proves and verifies an exact saturated shortfall state for fixed-threshold nonnegative CVaR under 5/100; 870,672 state/action equalities, 216 archived objectives matched, 68.93% fewer memo entries (not measured speed). No formal/training.

[Q172](Q172-SIGNED-TAIL-RISK-BOUNDARY/REPORT.md) closes tail-state compression: naïve clipping can reverse decisions with signed increments; support-bound linear/zero pruning matches all 91,968 values/actions. Across 81 fixtures max fixed-threshold hinge gap 1.8828125 at unequal downtime and .75 under equal mean downtime; hard 5/100, no training/holdouts, not CVaR optimization or primary risk. Next: a distinct mechanism for primary risk.

[Q173](Q173-FEEDBACK-TIMING-VALUE/REPORT.md) changes to primary cumulative risk: same-feedback fixed time gap max 2.5, first action fixed and flexible suffix max 2, but joint first-decision enumeration plus two best posterior suffixes matches exact in all 360. Hard 5/100, no training/formal. Known-parameter two-action family shows no headroom vs strong rule.

[Q174](Q174-SINGLE-FEEDBACK-MARGINALIZATION/REPORT.md) establishes conditional marginalization equivalence when a shared unknown kernel parameter affects only one actionable feedback. 1,800 configurations / 792,000 candidate policies; incorrect unconditional averaging loses up to 0.6 in 39 correlated cases. Hard 5/100, no training/formal. A two-feedback counterexample invalidates treating the same shared parameter as fresh draws.

[Q175](Q175-SHARED-TWO-FEEDBACK-POSTERIOR/REPORT.md) extends to two actionable feedbacks and three recovery actions at hard 5/100. Count-based sufficient state exactly matches order-aware values/actions in 48,384 nodes and uses 28.57% fewer entries. Redrawing the unknown channel incorrectly loses at most 0.32 in 24/576 configurations. No training/formal; close static unknown feedback family.

[Q176](Q176-TRIAD-RECOVERY-IDENTIFIABILITY/REPORT.md) starts a distinct triad-identification mechanism: pair data are identical across hidden triads, minimax regret γ(1−1/M), perfect targeted offline queries reduce it to γ(1−min(1,(q+1)/M)). 756 rows; runtime hard 5/100; offline info difference, not an equal-rights gain. No training/formal.

[Q177](Q177-BOUNDED-GROUP-CALIBRATION/REPORT.md) derives noiseless bounded-pool F(q)=min(M,F(q−1)+min(K,2^(q−1))). 192 configurations; exact noisy pooled calibration improves max .192 risk vs same-rights posterior balancing, max 1.6 only vs single-item observation. Hard runtime 5/100, no formal/training. Close hidden-triad query family.

[Q178](Q178-RESTORATION-LOAD-FEEDBACK/REPORT.md) screens action-dependent synthetic future pressure. 540 configs under exactly 5/100 reserved downtime. Exact advantage 4.55504 vs passive-tail rolling, only .26545 vs one-step and .08375 vs two-step with conditional optimized fixed suffixes; none ≥1 vs strong rules. No training/formal.

[Q179](Q179-RESTORATION-TRANSITION-OVERLAP/REPORT.md) audits no-overlap action-dependent synthetic transitions: deterministic logs leave equal priors unchanged and up to 1.8 Bayes regret. Matched extra offline data remove most regret; exact adaptive acquisition beats optimized fixed allocation by at most .00336 and one-step allocation by .108. Runtime hard 5/100, no training/formal.

[Q180](Q180-PROMOTION-EVIDENCE-AUDIT/REPORT.md) rescored 3,960 archived policies and audited 4,584 rows across Q173–Q179. Five rounds show ≥1 against restricted or unequal-access comparisons; no round passes the same-rights strong comparison (max .192 across six comparable rounds; Q176 identification theorem N/A). Retrospective only; no new training/formal. Keep negatives and screen a distinct structure.

[Q181](Q181-PAIRED-VARIANCE-SIGN/REPORT.md) verifies a statistical-design boundary under fixed 5/100: common-world pairing leaves marginal effects invariant but increases estimator variance in 27/216 exact synthetic fixtures, max 41.41%; stratification helps in 72/216 vs shared world. No training/formal; do not change pairing after observing held-out results.

[Q182](Q182-PREVALENCE-ROBUST-STRATIFICATION/REPORT.md) restores all 216 Q181 moments and computes 1,296 stratified designs. Under assumed prevalence interval, minimax integer allocation reduces worst variance vs nominal allocation by up to 12.07% and raises nominal-case variance up to 2.73%. Wrong target weights bias estimates by up to 2.24, not a policy effect. No formal/training; separate statistical design from candidate search.

[Q183](Q183-ESTIMATED-STRATUM-WEIGHTS/REPORT.md) adds independent estimation of target weights to Q182: the variance quadratic can peak inside the interval (constructed .065 vs .02596 endpoints), although no such endpoint understatement appeared in the tested allocations. 216 designs, 321,840 integers, 55,560 binomial checks. No training/formal; close weight design line.

- **Q184-E01**：[认证进度解锁的链式恢复](Q184-CERTIFIED-RESTORATION-CHAIN/REPORT.md)。972 个开发配置，同权最优相对事后最强对照最多降低 0.404261 风险单位；565 个贪心大差距未转化为公平的实质差距。全部路径固定 5/100；未训练、未触碰正式集。

- **Q185-E01**：[延迟认证与恢复上界](Q185-DELAYED-RESTORATION-CERTIFICATE/REPORT.md)。2,916 个格点；一／两窗口延迟的同权策略空间仅 0.18414／0.18120 风险单位，而两窗口可使三段链无法恢复。关闭该开发机制，未晋级。

- **Q186-E01**：[老化风险与预知需求](Q186-AGE-ESCALATION/REPORT.md)。972 组固定 5/100、相同信息的配置，最优规划相对最强对照最多低 0.298843 风险单位。关闭该两服务、可观测、五窗家族；未触碰确认性测试。

- **Q187-E01**：[对照选择审计](Q187-BASELINE-SELECTION-AUDIT/REPORT.md)。逐格事后最强对照不能代替事先确定的规则；Q185 一窗延迟留出概率组合后，单一选择规则仍可有 2.877918–3.789108 的最大差距。尚无优于同权组合对照的证据；下一轮用开发格点审查可执行的条件选择规则。正式测试未触碰。

- **Q188-E01**：[按已知场景切换对照](Q188-CONDITIONAL-BASELINE-SELECTION/REPORT.md)。一窗认证开发网格按概率组合留一，二层树相对常量选择缩小最大差距，但按最坏差距拟合仍有 70/972 格差≥1（最大 1.508286）。下一轮审核按已知模型先验评估少数候选的计算和同权边界，未确认算法收益。

- **Q189-E01**：[已知模型下事前评分的基线](Q189-MODEL-SCORED-BASELINE/REPORT.md)。一窗延迟 972 格，三条预设优先规则事前选优与六条同值，最大余量 0.18414，相比精确规划少 61.95% 转移项。关闭该已知模型机制；不晋级。

- **Q190-E01**：[持久恢复成功率依赖](Q190-PERSISTENT-REPAIR-DEPENDENCE/REPORT.md)。432 行，324 个不同配置；学到隐含工况的五步规划相对同信息强对照最大余量 0.563264，不晋级。正式测试与主分支不变。

- **Q191-E01**：[不可识别耦合的最坏遗憾](Q191-UNIDENTIFIABLE-COUPLING-REGRET/REPORT.md)。单动作类型日志无法识别恢复成功率耦合符号，但 108 个有限题例的最坏遗憾上界最多 0.058856，远低于 1；关闭此题例族，不晋级。

- **Q192-E01**：[连续停机前沿](Q192-CONTIGUOUS-OUTAGE-FRONTIER/REPORT.md)。864 组合、52,056 个满足总额的排班实例；同为 5/100，总额可行 684 而双刻连续上限仅 504。区分服务约束和算法比较；正式测试未触碰。

- **Q193-E01**：[未知外生停机下的连续约束](Q193-UNCERTAIN-OUTAGE-STREAK/REPORT.md)。112 个可行开发配置，单约束策略在 92 个中至少一分支违连续上限；相对同权固定计划＋在线安全门及滚动组合，精确规划最大优势恰为 1（4 格），未验证学习收益。

- **Q194-E01**：[实际停机匹配与分支后调度](Q194-MATCHED-OUTAGE-RECOURSE/REPORT.md)。Q193 的四个临界格点确为同实际 5/100，相对最佳固定计划仍差 1；但同观察权限的分支后改排班重现全部 768 个实际停机分层最优档位。没有独立学习改进，关闭两分支已知支持集题例。

- **Q195-E01**：[安全摘要并非马尔可夫状态](Q195-SAFETY-SUMMARY-NONMARKOV/REPORT.md)。12,383 个支持集、544,852 个入门检查，三个最坏统计量可精确判当前可行；不能由三元组和新观测更新下一摘要。风险优化不在本轮验证范围。

- **Q196-E01**：[精确后缀支持图](Q196-EXACT-SUFFIX-SAFETY-DAG/REPORT.md)。同后缀支持合并保留全部已核验安全判断与观测转移；六刻穷举图节点少 25.06%。无权图不保留期望风险，关闭支持图小题，不晋级。

- **Q197-E01**：[备件补货时滞](Q197-SPARE-PARTS-LEAD-TIME/REPORT.md)。144 个固定 5/100 合成格点，同权规划最大余量 0.090314；供货时滞本身最多增加 4.016706，但非算法改进。无需训练或正式评估该机制。

- **Q198-E01**：[随机交期与 ETA 的价值](Q198-DELIVERY-ETA-VALUE/REPORT.md)。384 格；ETA 最大信息价值 0.149704，唯一短前瞻 ≥1 场景被同权四步规则消除。关闭五窗备件族，不晋级。

- **Q199-E01**：[近期候选筛选审计](Q199-RECENT-SCREENING-AUDIT/REPORT.md)。四组共 856 行，弱对照有 184 行达到 1，补足权限、预算和反馈的已核对强对照无一达到。下一轮使用不同机制，正式集未触碰。

- **Q200-E01**：[100 刻稀缺维护分配](Q200-LONG-HORIZON-ALLOCATION/REPORT.md)。162 个同实际 5/100 的长时域开发格点，相同观测的固定阈值最大落后 0.705401，粗时钟阈值组合落后最多 0.197978。不能外推到动作影响未来状态的情形。

- **Q201-E01**：[长时域持久维护效果](Q201-PERSISTENT-PROTECTION/REPORT.md)。270 个固定 5/100 配置；54 个瞬时对照重现 Q200。静态规则有 88 格落后 ≥1，但加入同信息粗时钟阈值后最大仅 0.559283。未达标。

- **Q202-E01**：[保护失效状态的观测价值](Q202-PROTECTION-LIVENESS-INFORMATION/REPORT.md)。96 个固定 5/100 的百刻开发格点，完整状态信息最多降低 1.161389，但强同权时间阈值差距最多仅 0.090293。信息价值不是学习收益。

- **Q203-E01**：[有误差的保护状态遥测](Q203-NOISY-PROTECTION-TELEMETRY/REPORT.md)。32 个配对条件用物理生死状态前向核对；同停机 5/100 下，唯一越线情境的免费遥测在 1% 误差时收益 1.013677，而 2.5% 时降到 0.914160。信息而非算法收益；关闭这一遥测作为确认性算法候选。正式集不变。

- **Q204-E01**：[内生劣化与长时维护](Q204-ENDOGENOUS-DETERIORATION/REPORT.md)。固定实际停机 5/100 的 72 个已知模型开发格点，25 组静态阈值加 4 种同权 rollout 后仍有 19 格规划差距 ≥1，最大 12.183573。尚须补时钟/预算阈值和迭代强对照；不是 RL 或确认性收益。正式集未触碰。

- **Q205-E01**：[时钟/预算阈值与策略改进](Q205-BUDGET-TIME-THRESHOLDS/REPORT.md)。Q204 的 72 格均复核；四轮同权策略改进后最坏差距 0.000841，六轮全格初始值与精确规划相同。69,840 组最优决策符合积压阈值，并给出单调性证明。关闭该已知完全观测机制，不晋级；正式集未触碰。

- **Q206-E01**：[有上限的维护与非单阈值反例](Q206-STATE-LIMITED-MAINTENANCE/REPORT.md)。54 格固定实际 5/100；18 个控制复现 Q205。单阈值投影在 24 个有限维护场景差距 ≥1，但共享最优续接值的区间对照从固定起点恢复最优，其他状态仍有 234 组局部缺口。没有确认性学习收益。

- **Q207-E01**：[区间维护的占用概率核对](Q207-BAND-REACHABILITY-AUDIT/REPORT.md)。234 个局部组并不等同于全期损失；972 个整程起点最大 0.001966，概率加权单步损失与全期风险差一致。反例集中在重置到 1 的版本，优先检查恰好/至多预算区别，不晋级。

- **Q208-E01**：[恰好 5% 与至多 5%](Q208-CAP-VERSUS-QUOTA/REPORT.md)。54 格、18 个历史局部反例正向复核；停机仅设路径上限时原区间缺口消失，固定额度放宽最多减风险 0.233304，实际停机并未匹配，不算学习收益。关闭该机制，不改变正式协议。

- **Q209-E01**：[R008 重跑及 CI 审计](Q209-R008-CI-REPLAY/REPORT.md)。main 既有流程 F824 停在 lint，pytest 未运行。临时副本中做窄范围规则对照、7 项历史 pytest 通过，60 行 pilot SHA 与 R008 原日志相同，90/9/6 行模型失配结果逐列相同。工作流和历史源不改，候选配置未应用。

- **Q210-E01**：[固定分块与滚动窗可用性](Q210-ROLLING-WINDOW-AVAILABILITY/REPORT.md)。144 个合成开发格点，固定分块均可选五次，但 136 个选定日程违反滚动窗；48 格在滚动约束下最多三次。剩余 96 格中 26 格允许少用反而更优。约束性质，不是算法提升；正式集未触碰。main 已在本轮前经 PR #9 合并，未由本轮修改。

- **Q211-E01**：[滚动预算下的日历揭示](Q211-CAUSAL-ROLLING-CALENDAR/REPORT.md)。192 格，提前信息最大 4.5；同揭示时点增强基线后仅一格差 1，实际停机匹配待复核。最大次数贪心可行性不能替代收益分析，正式集未触碰。

- **Q212-E01**：[日历揭示的分支停机匹配](Q212-BRANCH-MATCHED-CALENDAR/REPORT.md)。192 格可匹配实际分支次数；唯一临界格 4%/5% 确认匹配，但其差距被同权前后缀排班消除。关闭此已知模型，正式集不变。main 已在本轮前经 PR #10 合入。

- **Q213-E01**：[日历分支概率不确定与最坏遗憾](Q213-PRIOR-ROBUST-CALENDAR/REPORT.md)。384 组、随机混合较最强确定性规则最多降低 2.496008 遗憾单位，18 格 ≥1；最大格分支实际停机不匹配，不是确认性风险收益。下一轮匹配停机。

- **Q214-E01**：[匹配逐分支停机的概率鲁棒性](Q214-MATCHED-MINIMAX-REGRET/REPORT.md)。384 个原确定性次数对仅 3 格有 ≥1 遗憾改善，最大 1.219048（分支 4%/5%），不是固定概率主风险收益。10,160 个次数对的探索性扫描另外记录。正式集不变。

- **Q215-E01**：[逐分支匹配后对概率区间的敏感性](Q215-PRIOR-WIDTH-SENSITIVITY/REPORT.md)。三条入选开发案例全部重核；126 个区间点，宽度≤0.5 时最大遗憾改善 0.806667，原概率中点混合收益反而降低。保留方法性负面边界，关闭主风险确认候选。

- **Q216-E01**：[可变维护时长与滚动停机](Q216-VARIABLE-DURATION-ROLLING/REPORT.md)。81 个百刻格，360 个小题枚举验证。用最新两个停机刻精确核查每 20 刻最多 2；混合时长下保守开始间隔在同总停机最多少 24 收益，不是算法提升。正式集未触碰。

- **Q217-E01**：[实际维护时长不确定时的滚动安全](Q217-UNCERTAIN-DURATION-SAFE-RECOURSE/REPORT.md)。81 个新合成格，最坏时长对照最大差 21.714844；加同权近似先验后最大仅 0.375，全部平均停机差在 0.20 百分点内。关闭独立时长机制，不晋级。

- Q218-E01：共享隐模式下维护时长相关；324 格同实际停机比较中 2 格达 1 单位，最大 3.262869，集中于 0.05/0.95 强相关设定。探索性；先加强分支感知对照，再考虑候选。
