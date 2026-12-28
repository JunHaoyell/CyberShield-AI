# CyberShield AI

**Safety-Constrained Reinforcement Learning for Autonomous Cyber Defense under Partial Observability and Service Availability Constraints**

CyberShield AI is an offline research project about a practical trade-off: **when monitoring signals are noisy, can an adaptive policy reduce cumulative service risk more than a strong rule-based policy without causing more downtime?** The repository contains the models, experimental code, frozen evidence and manuscript draft. It is not a product or a deployment guide.

中文简介：本项目用完全离线的合成环境研究，在告警可能误报或漏报、服务停机有硬上限时，安全强化学习能否比强规则基线更有效地降低累计风险。已完成的正式实验未证实预注册的实质优势；后续探索研究说明了哪些信息和资源条件会限制决策效果。

## Latest frozen deliverable — Phase II Q477 (2026-12-27)

**The final research data and reproducibility evidence are now available in [research/Phase-II-Q477](research/Phase-II-Q477/README.md).** This is the complete public archival copy, including raw independent-seed training and held-out evaluations, all configurations, logs, code, negative results, exact analysis, figures, the English manuscript, and pinned dependencies. The archive is split into numbered parts with SHA-256 verification and an executable reconstruction guide. See the [final scientific conclusion](research/Phase-II-Q477/FINAL_SCIENTIFIC_CONCLUSION.md) and [internal quality audit](research/Phase-II-Q477/FINAL_QUALITY_AUDIT.md).

Phase II's internal scientific deliverable passed its applicable G01–G20 audit; the preregistered algorithmic superiority objective did **not** pass. The primary adaptive risk gain versus the strong rule reference was −0.233029, with unadjusted 95% interval [−0.431713, −0.089402]. All hard 5% downtime constraints were satisfied by the shared safety gate, not learned by the algorithm. The frozen scope has been closed without changing the test protocol to seek a positive finding. Historical reporting-process deficits remain disclosed. No third-party validation or actual-network claim.

### Historical data recovery and coverage

[Historical Q361–Q476 and R008 archive](research/Historical-Q361-Q476/README.md) retains 117 accessible independently archived checkpoints, 7,434 file records, raw results, source, configuration, tests and failures. The historical archive is deduplicated by SHA-256 and contains an explicit map restoring each round's original member tree; download/reconstruct with its included scripts. Combined with the Q477 package, every accessible identified historical ZIP was accounted for. The prior public research branch [research/dot-v3](https://github.com/JunHaoyell/CyberShield-AI/tree/research/dot-v3/research) retains Q212–Q218. Independent Q219–Q360 checkpoint files were not located in the accessible inventory; no assertion is made that those rounds are completely recovered. All retained results are synthetic only.

## What the simulator models

- **Hidden state and observations.** The true synthetic risk state is not directly available to a policy. A policy sees noisy signals and the public outcomes allowed by the model. False alarms and missed alarms are generated within the simulator.
- **Actions and costs.** A policy can wait or allocate abstract protection or recovery effort. Actions change future synthetic risk and can consume service availability. No action sends traffic to a real system.
- **Objective and hard constraint.** Minimize expected cumulative risk subject to a per-trajectory downtime limit. In the frozen benchmark, an episode lasts 100 simulated ticks and may use **at most 5 unavailable ticks**. This is distinct from (a) averaging 5% downtime across episodes, and (b) comparing policies whose mean downtime is statistically equivalent.
- **Comparison.** The formal learning arms are fixed-cost Q-learning, greedy-probe Q-learning and a shielded actor. They are compared with a validation/calibration-selected rule policy. The formal comparisons use the same observation and action access, shared hard budget gate, and matched training-stage simulator-call budgets. This does not imply equal wall-clock time or update counts. Smaller studies also use exact and rolling planners as non-learning references.
- **Evaluation.** Primary outcomes are cumulative risk, mean unavailable time and the fraction of trajectories exceeding the budget. Runs are separated into training, validation, in-distribution testing and out-of-distribution testing. The formal analysis uses independent training seeds as the statistical unit; multiple evaluation tracks from one seed are not independent trained models.

[Full research protocol](research/V3.0/RESEARCH_PROTOCOL.md) · [Frozen gate ledger](research/V3.0/STRICT_GATE_LEDGER.md)

## What the evidence says

| Evidence | Finding | Boundary |
| --- | --- | --- |
| [R008 historical replay](research/R008-cloud-replay-20261205/REPORT.md) | The original V0.1 results CSV was reproduced byte for byte. Adaptive-cost Q-learning again selected no intervention in the reported setting. | Internal historical replay, not a new confirmation or an explanation of why the policy failed. |
| [P019 single fresh evaluation](research/P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md) | None of the three learning methods met the preregistered 1-tick practical improvement threshold against the matched-downtime rule. No evaluation trajectory exceeded the 5-tick hard cap. | The cap was enforced by the shared gate, not learned by the policies. There were 24 independent training seeds per method. P013 and P019 use the same trained models and are not pooled. |
| [Q082 identifiability study](research/Q082-PRIOR-CHANNEL-IDENTIFIABILITY/REPORT.md) | Of 288 distinct synthetic model pairs with identical unlabeled alert distributions, 65 had at least one unit of unavoidable worst-case regret, even with optimal randomized allocation under the model. | A bound relative to knowing the true model; it is not an advantage of a trained policy. |
| [Q084 sequential-label study](research/Q084-INCREMENTAL-ANCHOR-STOPPING/REPORT.md) | In selected synthetic cases, paid target labels reduced worst-case regret by up to 2.321 units versus no labels. Adaptive selection added at most 0.014 versus a strong same-information stopping rule. | The main improvement came from access to extra labels, not from learning or a superior stopping algorithm. |

**Research status.** Phase I frozen evidence passed the project's internal G01–G20 scientific gates. The full historical process did **not** meet V3.0 end to end: eight earlier Chinese reports were supplied after their rounds rather than contemporaneously (§18). The earlier Phase II exploratory record is preserved; the later Q477 final internal scientific acceptance is detailed above. It did not establish a reproducible RL advantage. There is no third-party validation or deployment claim. See the [process audit](research/P025-STRICT-CLOSEOUT-20261207T0810Z/PROTOCOL_AUDIT.md) and [Phase II research log](research/PHASE2_STATE.md).

## Start here

| If you want to… | Open… |
| --- | --- |
| Read the English research draft | [Manuscript v0.2.1](research/P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/MANUSCRIPT-v0.2.1.md) |
| Find an experiment and its evidence | [Experiment registry](research/V3.0/EXPERIMENT_REGISTRY.csv) |
| Inspect the configurations, data, logs, figures and references | [Frozen delivery index](research/V3.0/delivery/README.md) |
| Reproduce checks using archived sources | [Reproducibility guide](research/V3.0/REPRODUCIBILITY.md) |
| See caveats and failed approaches | [Limitations](research/V3.0/LIMITATIONS.md) · [Failed and negative experiments](research/V3.0/FAILED_EXPERIMENTS.md) |

### Run one offline example

From the repository root of an authorized checkout, use Node.js to recalculate Q082 from versioned inputs. It uses Node's built-ins, does not train a model, does not generate formal test samples, and does not connect to a network service.

```sh
node research/Q082-PRIOR-CHANNEL-IDENTIFIABILITY/study.mjs > /tmp/cybershield-q082.json
```

For the frozen Python benchmark, follow the [verified offline dry-check procedure](research/V3.0/delivery/README.md#offline-inputs-and-dry-check). The recorded environment used Linux x86-64, Python 3.12.16, NumPy 2.3.5 and SciPy 1.17.0. Dependencies and commands are specified per experiment. Use the preserved outputs for formal analysis; do not rerun the locked P019 collection or write over archived evidence.

## Scope and limitations

The code and data are for isolated, synthetic, defensive research. The project does not scan or interact with real networks, ingest real telemetry, execute counterattacks, or provide exploit or intrusion functionality. A simulated tick is a model unit, not a promise about real service availability. Findings depend on the modeled observation process, recovery costs, and feasible actions. Stronger results obtained by changing those permissions or by comparing against a weaker rule are not evidence that a learning algorithm won.
