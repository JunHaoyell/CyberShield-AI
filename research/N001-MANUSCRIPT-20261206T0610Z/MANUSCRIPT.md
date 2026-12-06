# CyberShield AI: Risk–Downtime Matching for Safety-Constrained Reinforcement Learning under Partial Observability

*Research manuscript v0.1 · 6 December 2026 · Private draft; not peer reviewed or submitted.*

## 2. Abstract

A defense policy can appear to reduce risk simply by using more service downtime. We test three reinforcement learning methods in a bounded, partially observed simulation in which a recovery action can keep a service unavailable for more than one simulation step. A duration-aware action gate imposes a 5% per-episode downtime limit under stated assumptions. For each trained policy we use independent calibration data to construct a strong rule-based reference with approximately the same mean downtime. We compare fixed-cost tabular Q-learning, adaptive-penalty Q-learning, and a masked policy-gradient learner across **24 independent training seeds per method**. None meets the preregistered in-distribution superiority criterion. The candidate with the closest mean downtime match, masked policy gradient, has **1.817 more expected high-risk ticks** and **0.012 fewer downtime ticks** than its reference. A separate development stress test shows that the gate loses its guarantee if the recovery duration bound is understated. The contribution is an auditable evaluation method and a bounded negative result, not a deployable security system.

## 3. Keywords

Partially observable decision processes; safe reinforcement learning; service availability; matched resource use; synthetic evaluation; negative results.

## 4. Introduction

Availability is a resource in many defensive workflows: a precautionary recovery action can lower immediate risk and still disrupt a service. If each action is counted as one unit of downtime, the metric can be wrong even when every log entry is accurate. If competing policies share a maximum downtime but use different amounts on average, observed risk differences can likewise be misleading.

CyberShield AI separates three questions: what actually counts as unavailable time, whether each trajectory fits a hard budget, and whether learning improves risk at a comparable mean resource level. The experiments use abstract risk states, synthetic alarms, and service-recovery actions. We make no claim about actual attacks, service incidents, or production readiness.

## 5. Research Questions and Hypotheses

The primary question was whether any frozen learning method provides a practically meaningful reduction in expected cumulative high-risk ticks at equivalent average downtime under a shared hard limit. Define each contrast as candidate minus its calibrated rule reference. For each candidate the risk null was mean contrast at least −1 tick; the superiority alternative was strictly below −1 tick. Downtime equivalence required the contrast to be strictly within ±0.20 tick, and each underlying trajectory had to respect the five-tick cap. These criteria were fixed before final data generation ([H001 preregistration](../H001-CONFIRM-20261206T0010Z/PREREGISTRATION.md)). Secondary developmental questions asked how noisy alarms, unequal downtime and an incorrect duration bound affect interpretation. The out-of-distribution comparisons were prespecified as descriptive only.

## 6. Related Work

Belief-state formulations compress observation histories in correctly specified partially observed problems [R1]. We use a nominal Bayesian filter; its output under mismatch is an input feature, not the true conditional probability. Constrained policy optimization studies expected cost constraints [R2]; that is different from checking a hard budget on every episode. Shielding work derives restrictions from temporal specifications and model abstractions [R3]; our simpler reservation rule uses only the remaining clock, downtime allowance and an upper duration bound.

Tabular Q-learning and policy gradients provide the learning baselines [R4, R5]. The convergence assumptions in those sources do not directly apply to our fixed-step tabular learners with discretized belief or the clipped masked actor. Convex coverage in multi-objective decision making motivates the exact toy frontier [R6]. Equivalence testing and familywise correction are drawn from [R7, R8]. Established RL evaluation work stresses reporting uncertainty over training runs [R9]. This work does not claim priority for any of those techniques.

## 7. Mathematical Problem Formulation

The simulation state consists of a binary latent risk $X_t$, a recovery countdown $L_t$, accumulated unavailable ticks $S_t$, and time $t$. The observation is a binary alarm plus the public countdown and clock; the true risk state is not part of the policy input. Initially $t=0$, $L_0=S_0=0$ and $P(X_0=1)=0.25$. With rate tuple $(p,q,u,v)$, the alert probabilities conditional on high and low risk are respectively $u$ and $v$. The next high-risk probability is $p$ after starting recovery or when the pre-action state is low, and $q$ otherwise. The risk cost is $X_t$ when waiting and zero when starting recovery; even during ongoing downtime, risk and alerts can evolve. A recovery takes one or two ticks with equal probability in the formal model. No concurrent recoveries or background outages occur. The modeled costs end at $T=100$ with no residual terminal loss. The undiscounted risk total is the number of high-risk ticks charged under this definition.

If recovery of realized duration $d$ starts at tick $t$, service is unavailable on $[t,min(t+d,T))$. Actual downtime is the number of covered ticks, not the number of interventions. The gate allows a start only while the service is up and $S_t+min(d_{max},T-t)le B$, with $B=5$. For any duration at most $d_{max}$ the additional within-window cost is at most the reservation. Because a new recovery cannot overlap an existing one, induction over starts proves $S_Tle B$ in this model. The zero-action policy is a feasibility witness. No such guarantee follows if there is undisclosed carryover, spontaneous outage, overlap, or a duration beyond the declared support. A soft expected target of 3.5 ticks for one learner is separate from this per-episode constraint.

For belief updating, the nominal predicted high-risk probability and the two alarm likelihoods give a Bayes posterior at each decision. Under nominal dynamics the next predicted probability is 0.20 after recovery starts, and $0.20+0.60b_t$ if waiting. Zero marginal probability for the received alarm is excluded in the exact correctly specified model; the development stress harness checks degenerate and misspecified edge cases separately.

## 8. Proposed Methodology

We use the duration gate for all formal methods. Fixed-cost Q and greedy-probe Q share a tabular representation of public time, budget, recovery status, current alarm and discretized nominal belief. The per-tick reward is negative risk minus a downtime penalty. The fixed penalty is 0.50. The greedy-probe variant changes the penalty by a projected step proportional to independently probed greedy downtime minus 3.5; those probes do not train the table. An earlier development comparison measured both exploratory and greedy behavior on the same frozen table and common tapes ([F001](../F001-DUAL-20261205T2210Z/REPORT.md)).

The masked actor is a linear Bernoulli policy over eight public features/interactions. A batch likelihood-ratio update uses a moving baseline and gradient clipping. The action probability for starting is not used when the gate forbids it; those entries contribute no score gradient. Measurements under exploration, greedy evaluation and the masked actor's stochastic evaluation have different meanings and are not pooled.

## 9. Experimental Design

Development screening selected a strong belief-threshold rule with pressure based on remaining service budget. The confirmation plan fixed three synthetic in-distribution regimes and three shifted regimes. The in-distribution regime tuples were nominal (0.20, 0.80, 0.80, 0.20), noisy (0.20, 0.80, 0.60, 0.40) and higher risk (0.35, 0.90, 0.80, 0.20); the shifted tuples are enumerated in the [frozen plan](../I001-STAGED-20261206T0110Z/plan.json). Disjoint keyed partitions isolate final training, dual probes, calibration, and ID/OOD scoring. Common exogenous draws are keyed by tick and channel, not advanced in the order that policy actions happen.

Each learning method used 1,536 learning trajectories per seed; greedy-probe Q additionally consumed 2,304 probe trajectories. This controls learning exposure and information, not total simulator calls or compute. After training, we fit one mixture weight per model using calibration only. It is the ratio of candidate to strong-rule mean downtime clipped to [0,1]. We compare the candidate against the expectation over the strong rule and never-intervene constituents using that fixed weight. Evaluating the mixture analytically avoids extra coin-flip noise, and each constituent obeys the hard limit. We still measure any leftover mismatch; calibration alone does not confer equivalence. For each fixed battery, seed-level paired contrasts are the inferential unit. The maximum of three one-sided p-values implements the joint risk and two-sided downtime rule; Holm adjustment covers the three candidate contrasts at 0.05 [R7, R8]. Descriptive 95% intervals bootstrap seed contrasts, not individual shared trajectories.

## 10. Baseline Methods

The primary reference mixes a tuned adaptive belief rule with no intervention. Raw alert, fixed belief threshold, unmodified adaptive rule, and never-intervene are also retained descriptively. The tiny exact planner uses rational Bayesian updates and dynamic programming. It knows the model parameters and solves a four-tick problem; it is an analytical reference, not a formal competitor or an oracle that reads true risk. The mixed-policy frontier is supported by exact weighted-risk-plus-downtime solutions and independent forward enumeration. Under one informative noisy toy regime, the alert rule is already on the frontier at its own mean downtime. That is an example of why controlling for actual downtime can change a ranking.

## 11. Results

### Table 1. Formal in-distribution contrasts

| Method | Mean risk difference | Descriptive 95% bootstrap interval | Mean downtime difference | Adjusted joint p |
|---|---:|---:|---:|---:|
| Fixed-cost Q | +1.324 | [1.173, 1.483] | +0.143 | 1.000 |
| Greedy-probe Q | +1.330 | [1.180, 1.505] | +0.073 | 1.000 |
| Shielded policy gradient | +1.817 | [1.706, 1.927] | −0.012 | 1.000 |

Positive risk difference means higher observed risk under learning. None of the three meets the preregistered criterion. Across 1,400,832 recorded policy–episode rows in both partitions there were zero hard-cap violations under the bounded model and mask. These are paired evaluations of different policies on shared exogenous inputs, not 1,400,832 independently trained units. No separate timing benchmark supports an inference-latency claim. Actual per-seed results and episode-level tail summaries are in [J001](../J001-FINAL-EVAL-20261206T0210Z/REPORT.md). Figure 1 shows the risk differences against the predeclared target.

![Figure 1. ID risk contrasts and descriptive bootstrap intervals.](../M001-FIGURES-20261206T0510Z/figures/id_risk.svg)

## 12. Statistical Analysis

The matched reference uses calibration, while the final equivalent-use decision depends on evaluation data. The raw equivalence interval for fixed Q has an upper endpoint just below 0.20 before rounding; this does not establish joint success. The near-zero mean downtime difference of the masked actor is especially informative about the limits of interpreting raw resource use, but positive effects and intervals are descriptive with respect to reverse-direction inferiority: the preregistered alternative was in the opposite direction. No negative-result statement is generalized beyond the prespecified model and fixed batteries. The assumed 24-seed power calculation is for the risk component alone and gives no assurance about the joint test. Approximate seed-level t assumptions and generalization across scenario batteries remain limitations.

## 13. Ablation Studies

Independent pairwise probe diagnostics found exploration increased downtime on frozen Q tables in the tested late batches; substituting greedy probes eliminated saturation in the six development seeds but did not satisfy the auxiliary soft target. This explains how measuring the behavior policy can change the penalty update, not why every learning policy failed.

In a separate fixed-rule stress experiment the adaptive rule exceeded budget **953/1,024** times under a count-only gate and **979/1,024** without a resource gate, versus zero with the correctly specified time gate in the reference regime. When true recoveries could last four ticks but the gate assumed at most two, **283/1,024** trajectories violated the budget. With the correct four-tick bound, none did. The time gate's conditional nature matters more than claiming zero violations in any particular run. No formal ID/OOD data were reused for these stress tests.

![Figure 2. Resource-gate and recovery-duration stress.](../M001-FIGURES-20261206T0510Z/figures/shield_stress.svg)

## 14. Robustness and Generalization

OOD descriptive risk differences were +0.410, +0.432 and +0.842 ticks for fixed Q, greedy-probe Q and the actor, respectively. Corresponding downtime differences were +0.260, +0.170 and +0.008 ticks. Fixed Q’s OOD point difference in use was outside the ID equivalence margin; no matched OOD claim follows. Development-only tests varied observation noise, false positives and missed alarms, recovery time and budget, including zero hazard. With a correctly declared duration bound no hard-gate stress cell violated the cap. Imperfect observations changed which interventions were requested, and even zero hazard did not prevent waste from the alert-only rule.

## 15. Discussion

In this setup, a well-calibrated rule is a harder target than a raw threshold baseline or a shared budget ceiling. The negative result remains informative because learning, calibration and evaluation were separated, baselines were specified before testing, and resource cost was measured rather than inferred from action frequency. It does not establish that simple rules always win. The exact toy frontier illustrates a useful distinction: one solver can reduce risk by using more downtime, but can match rather than improve the alert rule at a fixed mean-use point. See Figure 3. The duration proof and the stress failure together describe when the hard constraint is satisfied and when it lies outside the model.

![Figure 3. Exact convex risk–downtime frontier under the distinct four-tick toy budget.](../M001-FIGURES-20261206T0510Z/figures/exact_frontier.svg)

## 16. Threats to Validity

Internal risks include numerical errors, history mismatches in pseudorandom draws, and calibration or test leakage. Clean reruns, paired random tape channels, staged phase controls, source hashes and tests guard against these problems but do not make them impossible. Calibration matches only a mean and can clip at the mixture extremes; it does not equalize downtime tails or intervention timing. The expected risk sequence is represented by a binary synthetic proxy. Joint assurance is specific to our hard upper duration bound and the operational order we specified. External validity is untested; changing the observation model, background outage assumptions or actual intervention efficacy could change outcomes.

## 17. Ethical and Safety Considerations

All actions are choices in a standalone synthetic simulator. No real system, telemetry, intrusion technique or deployment mechanism was used. Over-budget cases are retained only as offline mathematical/model stress examples. No real-world safety certification, security effectiveness, or general claim about attacks is implied. The figures and evidence should be shared only from the private repository unless its owner authorizes disclosure.

## 18. Limitations

The fitted Q and actor models have modest training budgets and chosen state representations. Optimization effort is not compute-matched; the cost of greedy probes is reported. Estimates condition on fixed scenario batteries. External reproduction, alternative service dynamics, validated human impacts and general operational use have not been studied. The recovered historical artifacts establish the V0.1 replay but a later historical H artifact was not recovered; it is not used as evidence. Synthetic over-budget examples cannot justify deployment.

## 19. Conclusion

The preregistered test found no practically meaningful risk advantage for these three learners over strong rules at comparable mean downtime in the modeled service system. Measuring recovery time directly and comparing at a similar mean use made that conclusion clearer. A duration-aware cap is defensible only where its assumptions hold. These are reproducible results and boundaries for a synthetic benchmark, not requirements or guarantees for a real system.

## 20. References

R1. Kaelbling, L. P., Littman, M. L., & Cassandra, A. R. (1998). Planning and acting in partially observable stochastic domains. Artificial Intelligence, 101(1–2), 99–134. [Source](https://www.sciencedirect.com/science/article/abs/pii/S000437029800023X)

R2. Achiam, J., Held, D., Tamar, A., & Abbeel, P. (2017). Constrained Policy Optimization. ICML, PMLR 70, 22–31. [Source](https://proceedings.mlr.press/v70/achiam17a.html)

R3. Alshiekh, M., Bloem, R., Ehlers, R., Könighofer, B., Niekum, S., & Topcu, U. (2018). Safe Reinforcement Learning via Shielding. AAAI. [Source](https://cdn.aaai.org/ojs/11797/11797-13-15325-1-2-20201228.pdf#page=1)

R4. Watkins, C. J. C. H., & Dayan, P. (1992). Technical note: Q-learning. Machine Learning, 8, 279–292. [Source](https://doi.org/10.1023/A:1022676722315)

R5. Sutton, R. S., McAllester, D., Singh, S., & Mansour, Y. (1999). Policy Gradient Methods for Reinforcement Learning with Function Approximation. Advances in Neural Information Processing Systems 12. [Source](https://proceedings.neurips.cc/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html)

R6. Roijers, D. M., Vamplew, P., Whiteson, S., & Dazeley, R. (2013). A Survey of Multi-Objective Sequential Decision-Making. Journal of Artificial Intelligence Research, 48, 67–113. [Source](https://www.jair.org/index.php/jair/article/download/10836/25862#page=1)

R7. Schuirmann, D. J. (1987). A comparison of the Two One-Sided Tests Procedure and the Power Approach for assessing the equivalence of average bioavailability. Journal of Pharmacokinetics and Biopharmaceutics, 15, 657–680. [Source](https://link.springer.com/article/10.1007/BF01068419)

R8. Holm, S. (1979). A Simple Sequentially Rejective Multiple Test Procedure. Scandinavian Journal of Statistics, 6, 65–70. [Source](https://www.jstor.org/stable/4615739)

R9. Agarwal, R., Schwarzer, M., Castro, P. S., Courville, A. C., & Bellemare, M. G. (2021). Deep Reinforcement Learning at the Edge of the Statistical Precipice. Advances in Neural Information Processing Systems 34. [Source](https://proceedings.neurips.cc/paper_files/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html)

## 21. Reproducibility Appendix

Start with the [study plan](../H001-CONFIRM-20261206T0010Z/PREREGISTRATION.md), use the [trained model and calibration seal](../I001-STAGED-20261206T0110Z/REPORT.md), and check the original [formal score and raw artifacts](../J001-FINAL-EVAL-20261206T0210Z/REPORT.md). [K001](../K001-CLEAN-REPLAY-20261206T0310Z/REPORT.md) reconstructed both seals and reproduced all eight formal output hashes from committed sources; no external replication was attempted. The requirements are Python 3.12.16, NumPy 2.3.5 and SciPy 1.17.0 for confirmation; record gzip/zlib versions when checking compressed bytes. [M001](../M001-FIGURES-20261206T0510Z/REPORT.md) contains the figure generator, TSVs and tests. [L001](../L001-STRESS-20261206T0410Z/REPORT.md) holds the development-only raw stress data, source and tests. Table 1 is traceable to M001's `id_risk.tsv`, and Figures 1–3 are rendered from the archived results rather than transcribed graphs.
