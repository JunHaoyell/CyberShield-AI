# CyberShield AI: Risk–Downtime Matching for Safety-Constrained Reinforcement Learning under Partial Observability

*Private research manuscript v0.2.1 · 7 December 2026 · Not submitted or peer reviewed.*

## 2. Abstract

A policy can appear to reduce risk simply by spending more service downtime. We compare three reinforcement-learning methods with strong rule-based policies in a partially observed, synthetic service-continuity model. An action gate reserves enough time for recovery to enforce a 5% per-episode downtime ceiling under stated assumptions. Each learner is compared against a rule mixture calibrated to its own mean downtime. The updated comparison matches learning and probe calls across methods and uses 24 independent training seeds per method. None of the methods meets the prespecified practical risk-improvement criterion in the first held-out evaluation or on a second, independently generated battery evaluated with the same trained policies. In exploratory stress tests, underdeclaring recovery duration breaks the bound; removing the gate also leads to widespread violations. The contribution is an auditable evaluation design and a scoped negative result, not a deployable network-defense system.

## 3. Keywords

Partially observable decision process; safe reinforcement learning; service availability; matched resource use; reproducibility; negative results.

## 4. Introduction

Interventions that reduce short-term risk can harm availability. Counting interventions alone obscures that cost when recovery lasts different numbers of steps. Even identical hard budgets do not make comparisons fair: one policy can use far more of its allowance than another. We distinguish the pathwise budget, expected downtime, and a separately measured empirical violation rate. We then match comparators at a similar mean operating point and ask whether the learner still improves risk. The project separates a model-specific arithmetic result from a workload-matched empirical test and supporting engineering artifacts.

## 5. Research Questions and Hypotheses

The prespecified primary question is whether learning lowers charged risk by more than one tick relative to a calibrated rule mixture at equivalent mean downtime. For each candidate, let ΔR and ΔD be candidate minus rule-mixture population means conditional on the fixed battery. The risk null is ΔR ≥ −1 versus ΔR < −1. The downtime null is ΔD ≤ −0.20 or ΔD ≥ +0.20 versus the open interval between those bounds. The superiority claim requires rejection of both nulls and zero observed gate violations. Other questions concern sensitivity to false and missed alarms; adaptation without retreating to no intervention; performance on shifted synthetic regimes; and the limits of the gate. Those results are mechanistic or descriptive, not extra confirmatory claims. Advance versus retrospective decisions are documented separately [R10].

## 6. Related Work

Belief states support control under hidden state [R1]. Constrained policy optimization motivates separating return and safety costs, but its expected-cost guarantees are not this study's pathwise duration limit [R2]. Our arithmetic gate is related to shielding only at the level of restricting actions; it does not synthesize temporal-logic shields [R3]. Tabular Q and policy-gradient formulations inform the two learning families [R4–R5]. Convex policy mixtures provide a comparison at a chosen expected resource level [R6]. TOST, step-down error control, and uncertainty reporting motivate but do not determine our project-specific choices [R7–R9]. The study claims neither an unreported literature gap nor a novel general-purpose RL algorithm.

## 7. Mathematical Problem Formulation

At time t ∈ {0,…,99}, the state is (Xₜ,Lₜ,Sₜ,t): hidden binary risk Xₜ, public recovery countdown Lₜ and charged downtime Sₜ. Initially X₀ is Bernoulli(0.25), L₀=S₀=0. The binary alarm Yₜ has probability s when Xₜ=1 and f otherwise. Policies request wait or recovery based only on the alarm, public history and features derived from it; they do not receive Xₜ, future randomness, or the true regime. A recovery is admitted when idle and Sₜ + min(2,100−t) ≤ 5. If admitted, its duration is one or two ticks with equal probability. Denote the admitted action Aₜ. Then rₜ=Xₜ(1−Aₜ), dₜ indicates positive countdown after admission, Sₜ₊₁=Sₜ+dₜ, and the countdown decrements at the end of the tick. The next hidden state is high with probability q if currently high and no recovery starts, and with probability p otherwise. Alarms continue during recovery. There is no background outage and no charge after the horizon.

For public belief, apply Bayes to the nominal alarm rates (0.80,0.20) and predict with the nominal transition pair (0.20,0.80), resetting the next prior to 0.20 on a recovery start. This is a nominal-model belief proxy, not the true posterior under regime shift. The objective is to minimize E[Σrₜ] with discount γ=1 subject to Σdₜ≤5 on each modeled path. Under a separate expected-cost constraint one would bound E[Σdₜ]; under a chance constraint one would bound P(Σdₜ>5). Neither is substituted for the hard gate. A no-action policy is a feasibility witness under this model.

**Gate argument.** No overlapping start is allowed. A newly scheduled recovery consumes at most min(2,100−t) in-window ticks, so its completion leaves the cumulative total no larger than the limit. Starting from zero, induction over recovery intervals bounds the whole episode. Removing the duration assumption or adding unmodeled outages invalidates the argument. A two-tick auxiliary model with one compulsory outage is infeasible at zero budget; it is not the formal model.

## 8. Proposed Methodology

Fixed-cost Q learns a 4,800-entry table with a constant downtime price of 0.25. Greedy-probe Q uses the same table dimensions, but estimates mean downtime with separate greedy rollouts and updates its price toward a soft target of 3.5 ticks, using a 0.25 step and clipping to [0,8]. The shielded actor has eight coefficients and a 0.12 learning rate; it uses a masked likelihood-ratio update with a fixed cost price of 0.50. No learned price replaces the hard gate. Each learner gets 160 calls per batch for 24 batches; only greedy-probe Q spends 96 of the 160 on probes. Matching total simulator calls is not matching gradient or table updates or CPU cost.

## 9. Experimental Design

The tuning search evaluated four settings per family, with 46,080 training-phase calls for each learned family and 9,216 validation calls per family, including the rule family. P009 froze the selected settings, splits, tests, exclusions and stopping conditions. Twenty-four training IDs per learner yield 72 frozen fits. P011 logged 221,184 learning calls and 55,296 probe calls; 110,592 read-only learning-diagnostic calls were separately counted. Calibration used 6,144 calls per policy and 473,088 calls total, including five rules. Four named exogenous streams use separate keys; actor behavior uses a separate seed-specific stream. Policy comparisons share exogenous paths. ID tests use unseen paths in the nominal, noisy, and higher-risk regimes. OOD tests use sensor drift, high hazard, and a joint shift. Each battery has 709,632 policy–episode rows per split. P019 kept the same fits, rules, and distributions but used entirely new, locked evaluation keys, after the expanded preflight passed. It is neither a new model-training cohort nor a replacement for P013.

## 10. Baseline Methods

Available references are no intervention, a fixed belief threshold, the validated budget-sensitive belief rule, alarm-only recovery requests, and always requesting where allowed. Every reference uses the same action gate and public information constraints. At a candidate's validation downtime, choose the two rule points with the least empirical risk among achievable convex mixtures. For endpoint costs d₁≠d₂ and target d*, set w=(d*−d₁)/(d₂−d₁) in [0,1]; handle equal-cost endpoints without division. A linear objective with one mean-resource equality plus normalization needs at most two active mixture weights; exact rational arithmetic and an independent linear-program fixture agreed. All 72 empirical calibration targets had exact mixtures; 34 used adaptive/always and 38 adaptive/never. Mixture weights are not changed on test. The short-horizon exact belief planner is a same-information mathematical reference in a toy model, not a practical 100-step comparator or a clairvoyant oracle.

## 11. Results

### ID contrasts: candidate minus frozen per-seed rule mixture
| Battery | Method | Risk difference [descriptive 95% interval] | Downtime difference [TOST 90% interval] | Holm p |
|---|---|---:|---:|---:|
| P013 | Fixed-cost Q | -0.164 [-0.614, 0.310] | 0.0022 [-0.0009, 0.0054] | 1.000 |
| P013 | Greedy-probe Q | 0.989 [0.611, 1.310] | 0.0024 [-0.0048, 0.0096] | 1.000 |
| P013 | Shielded actor | 1.176 [0.994, 1.370] | -0.0074 [-0.0129, -0.0020] | 1.000 |
| P019 | Fixed-cost Q | -0.182 [-0.635, 0.296] | -0.0028 [-0.0066, 0.0011] | 1.000 |
| P019 | Greedy-probe Q | 0.978 [0.601, 1.293] | -0.0025 [-0.0100, 0.0050] | 1.000 |
| P019 | Shielded actor | 1.182 [0.995, 1.386] | -0.0106 [-0.0145, -0.0068] | 1.000 |

### OOD contrasts: descriptive only
| Battery | Method | Risk difference [descriptive 95% interval] | Downtime difference |
|---|---|---:|---:|
| P013 | Fixed-cost Q | -0.413 [-0.698, -0.113] | 0.041 |
| P013 | Greedy-probe Q | 0.277 [0.053, 0.467] | 0.112 |
| P013 | Shielded actor | 0.547 [0.436, 0.667] | 0.009 |
| P019 | Fixed-cost Q | -0.440 [-0.734, -0.133] | 0.031 |
| P019 | Greedy-probe Q | 0.284 [0.056, 0.475] | 0.096 |
| P019 | Shielded actor | 0.549 [0.438, 0.670] | -0.004 |

![ID risk contrasts and descriptive intervals](../P023-STRICT-MANUSCRIPT-20261207T0610Z/figures/id-risk.svg)

**Figure 1.** Differences are in ticks per 100-step episode. The dashed line at −1 is the prespecified practical threshold, not a null line for ordinary zero-difference testing. Both batteries met the ID matched-mean downtime criterion for each method; neither found a prespecified risk advantage. Across methods the ID risk mean estimates differed by at most 0.018 tick between batteries. Both runs observed zero hard violations. This reflects the shared gate in the modeled environment, not the acquisition of safety by learning.

## 12. Statistical Analysis

The unit of inference is the paired difference for one independent training seed, conditional on the fixed exogenous evaluation path collection; neither episodes nor the two batteries are pooled as independent seeds. The primary risk component is a one-sided t-test; downtime uses both one-sided components and a 90% TOST interval. The maximum component p-value (or 1 if the safety/coverage rule fails) enters a three-method Holm family at α=.05. The fixed seed-level bootstrap provides 95% descriptive intervals. It does not supply a reverse inferiority test. Means, medians, standard deviations, worst risk, and empirical worst-5% tail means are in the archived outputs; rule-mixture tails are calculated from weighted histograms, not averaged constituent tails. An isolated development diagnostic records risk and downtime across 288 checkpoints, but cannot establish convergence or matched sample efficiency. Kernel medians were 7.19 μs (fixed Q), 7.33 μs (probe Q), 18.65 μs (actor), and 7.42 μs (adaptive rule), excluding filtering and I/O. These are not deployment throughput or compute-equivalence claims.

## 13. Ablation Studies

P020 froze existing actor parameters and varied the budget gate and belief signal using 73,728 paired development policy–episodes. With the gate, both belief variants had zero observed violations. Removing the gate while keeping belief produced 14,793 of 18,432 violations (80.26%), with a maximum excess of 95 ticks. In the balanced development condition, mean risk changed from 44.786 to 30.200, while downtime changed from 4.103 to 26.666. Without the belief feature (constant 0.50, with the alarm retained), mean charged risk rose by 0.036–0.481 ticks across gated development regimes, but downtime also changed. Neither contrast is a matched-outcome causal effect of hindsight feature removal; no variant was retrained and extrapolation outside the supported budget range is possible in the no-gate computation. Earlier exploratory F001 isolates the effect of exploration on the dual-price measurement without claiming that the soft target was met.

![Risk and downtime for frozen actor ablations](../P023-STRICT-MANUSCRIPT-20261207T0610Z/figures/actor-ablation.svg)

**Figure 2.** Balanced development condition only; points are mean operating points. The dashed 5-tick line denotes the per-episode budget, not a statistical criterion based on the mean.

## 14. Robustness and Generalization

The OOD rows are conditional observations, not confirmatory generalized superiority or matched mean-downtime claims. Additional development cases vary alert accuracy, underlying risk, recovery duration, and budgets. L001's fixed-rule study demonstrates a boundary case: if true maximum recovery is four ticks and two are declared, 283 of 1,024 trajectories violate the bound; declaring the correct maximum eliminates these violations in that study. The short-horizon convex frontier and longer-window rules represent mathematical and empirical comparisons at different scopes. Full parameter and paired-difference records are archived even for weak results.

## 15. Discussion

In this bounded setup, a carefully calibrated rule can be strongly competitive at the same average availability. This conclusion rests on a fixed experimental question, not on a theorem about reinforcement learning. The earlier v1 run is preserved as a historical negative result but had unequal probe workloads. The updated design corrected that imbalance in episode calls, without pretending it equalized all computation. P019 addressed a preflight timing deficiency by completing the broader tests before an untouched evaluation, not by tuning toward a desired result.

## 16. Threats to Validity

The three learner classes, rule search, six formal regimes, and finite horizon constrain external validity. Nominal-filter mismatch, common fixed paths, training seeds as clusters, and the assumptions of the t-test constrain inference. With a synthetic topology-free benchmark, there are no real correlated failures, traffic, or adversarial adaptation. The exact comparator solves a finite library at the calibration operating point; it does not show global Pareto optimality. Hard and mean constraints do not control every tail property.

## 17. Ethical and Safety Considerations

All observations, transitions, and interventions are locally generated mathematical variables. No real network targets, exploit development, retaliation, telemetry, or deployment is part of the study. The availability bound is a model-specific guard and must not be read as a security guarantee. The evidence branch is private; no external review or publication is asserted.

## 18. Limitations

The no-background-outage and bounded-duration assumptions are strong. The window end truncates service costs and real recoveries may extend beyond it. The declared study scope is 100 ticks; post hoc tests exposed an out-of-scope 32,768-tick counter overflow, and the verified follow-up added an explicit 100-tick input preflight rather than changing frozen historical code. Some early reports were delivered in English and now have dated Chinese supplements, not retroactive compliance. No independent replication with new models or real data has occurred. R008's limited legacy pilot, 10 evaluation batches, and missing separate historical H source are not confused with final training seeds.

## 19. Conclusion

Within a fully specified synthetic service-continuity model, none of three RL methods reached the prespecified practical risk-improvement target against strong downtime-matched rules, in either locked battery. The pathwise gate is effective only within its declared assumptions. The result supports reporting risk and availability jointly, with an explicit cost-matched comparator, auditable workloads, and honest negative results.

## 20. References

- **R1.** Kaelbling, L. P., Littman, M. L., & Cassandra, A. R. (1998). Planning and acting in partially observable stochastic domains. Artificial Intelligence, 101(1–2), 99–134. [Source](https://www.sciencedirect.com/science/article/abs/pii/S000437029800023X) · DOI: 10.1016/S0004-3702(98)00023-X.
- **R2.** Achiam, J., Held, D., Tamar, A., & Abbeel, P. (2017). Constrained Policy Optimization. ICML, PMLR 70, 22–31. [Source](https://proceedings.mlr.press/v70/achiam17a.html).
- **R3.** Alshiekh, M., Bloem, R., Ehlers, R., Könighofer, B., Niekum, S., & Topcu, U. (2018). Safe Reinforcement Learning via Shielding. AAAI. [Source](https://cdn.aaai.org/ojs/11797/11797-13-15325-1-2-20201228.pdf#page=1) · DOI: 10.1609/aaai.v32i1.11797.
- **R4.** Watkins, C. J. C. H., & Dayan, P. (1992). Technical note: Q-learning. Machine Learning, 8, 279–292. [Source](https://doi.org/10.1023/A:1022676722315) · DOI: 10.1023/A:1022676722315.
- **R5.** Sutton, R. S., McAllester, D. A., Singh, S. P., & Mansour, Y. (1999). Policy Gradient Methods for Reinforcement Learning with Function Approximation. Advances in Neural Information Processing Systems 12. [Source](https://proceedings.neurips.cc/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html).
- **R6.** Roijers, D. M., Vamplew, P., Whiteson, S., & Dazeley, R. (2013). A Survey of Multi-Objective Sequential Decision-Making. Journal of Artificial Intelligence Research, 48, 67–113. [Source](https://www.jair.org/index.php/jair/article/download/10836/25862#page=1) · DOI: 10.1613/JAIR.3987.
- **R7.** Schuirmann, D. J. (1987). A comparison of the Two One-Sided Tests Procedure and the Power Approach for assessing the equivalence of average bioavailability. Journal of Pharmacokinetics and Biopharmaceutics, 15, 657–680. [Source](https://link.springer.com/article/10.1007/BF01068419) · DOI: 10.1007/BF01068419.
- **R8.** Holm, S. (1979). A Simple Sequentially Rejective Multiple Test Procedure. Scandinavian Journal of Statistics, 6, 65–70. [Source](https://www.jstor.org/stable/4615733) · DOI: 10.2307/4615733.
- **R9.** Agarwal, R., Schwarzer, M., Castro, P. S., Courville, A. C., & Bellemare, M. G. (2021). Deep Reinforcement Learning at the Edge of the Statistical Precipice. Advances in Neural Information Processing Systems 34. [Source](https://proceedings.neurips.cc/paper_files/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html).
- **R10.** Nosek, B. A., Ebersole, C. R., DeHaven, A. C., & Mellor, D. T. (2018). The preregistration revolution. PNAS, 115(11), 2600–2606. [Source](https://doi.org/10.1073/pnas.1708274114) · DOI: 10.1073/pnas.1708274114.
- **R11.** National Academies of Sciences, Engineering, and Medicine. (2019). Reproducibility and Replicability in Science. National Academies Press. [Source](https://www.nationalacademies.org/read/25303/chapter/3) · DOI: 10.17226/25303.

## 21. Reproducibility Appendix

Use the [private versioned delivery workspace](../V3.0/delivery/README.md) to stage hash-verified code in a clean directory. [P009](../P009-FORMAL-PREREG-20261206T1610Z/PREREGISTRATION.md) fixes the design; [P011](../P011-FIT-CAL-20261206T1810Z/REPORT.md) records the frozen fits, budgets, and calibration. [P013](../P013-FORMAL-RESULTS-20261206T2010Z/REPORT.md) and [P019](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPLAY.md) store full raw arrays, seeds and analysis. [P014](../P014-CLEAN-REPLAY-20261206T2110Z/REPORT.md) rebuilt 22 identical artifacts from the original inputs; this is computational reproducibility, not external replication [R11]. [P020](../P020-ACTOR-DEV-ABLATION-20261207T0310Z/REPORT.md) preserves all ablation raw blocks. [Numeric source list](../P023-STRICT-MANUSCRIPT-20261207T0610Z/artifact-inputs.json), [table/figure renderer](../P023-STRICT-MANUSCRIPT-20261207T0610Z/render.mjs) and [exact plotted values](../P023-STRICT-MANUSCRIPT-20261207T0610Z/derived-values.json) are provided. Analysis and artifact regeneration do not collect a third formal test battery.
