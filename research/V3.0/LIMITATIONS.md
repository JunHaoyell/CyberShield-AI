# Limitations
- Historical R008 has evaluation-batch seeds, not independent training seeds; legacy conditional draws can break common randomness across policies.
- A001 is a single synthetic duration model and deterministic request schedule. Service guarantee assumes bounded durations, no other outage source and no carryover charge. No risk outcomes, resource-optimization claims, hypothesis testing, generalization or real-world implications.
- B001 uses a known-model, four-tick, 50% analytic fixture, with alerts available even during outage and no outage carryover. No trained policies, Pareto dominance, 5%-budget results or independent-test inference.
- C001 applies to mixtures of safe policies in the 4-tick known-model setting. Mean-downtime matching is not tail/variance matching. Not a claim about the 5% primary window or learned agents.
- D001 uses synthetic train/validation only; winner selection reuses validation, and no test conditions or training seeds exist yet. The 5% guarantee assumes bounded duration and no background outage.
- E001: six pilot seeds per method, shared dev validation tape, no confidence intervals or confirmatory test. Mean downtime is not matched. Dual update uses exploratory behavior, not greedy deployment performance.
- F001 holds noise tapes fixed for frozen-policy contrasts, but the feedback ablations yield different learned Q states. Small development seed count; no matched mean downtime, and no confirmation/OOD or real-world effects claimed.
- G001: approximate rather than exact out-of-calibration downtime matching; six exploratory actor seeds, no OOD, inference-latency characterization, or confirmatory uncertainty.
- H001: primary inference is conditional on fixed batteries and approximated t behavior at seed level; power is component-only under assumptions. Contract tests do not yet verify real staged executor isolation.
- I001: frozen training and calibration are complete, not evidence of generalization or formal effect. The staged code is an integrity control, not a hostile-access security barrier.
- J001: conclusions conditional on fixed batteries and abstract bounded recovery. Positive cost deltas are not a preregistered reverse-direction test; unequal OOD mean downtime precludes a matched-budget OOD superiority claim.
- K001: internal clean workspace replay under matching local stack; compressed-byte portability across OS, library and zlib versions and independent external reproduction unverified.
- L001 gates act on the duration support supplied to the model. Understating it yields observed violations; no generalized guarantee for unmodeled outage. Sensitivity used fixed rules on development paths, not a fresh confirmatory battery.
- M001: Q greedy-probe uses additional simulation calls, not equal compute. No general joint cost superiority, purported algorithmic novelty, or real-world operational claim.
- N001: Full draft is internal and unreviewed. Its traceability auditor does not replace methodological/safety review or third-party research replication.
- O001: Sign-off is internal and limited to the bounded synthetic study. No universal guarantees, real-traffic validation or production deployment, independent lab replication, or journal acceptance.

## P025 严格验收补记

两套独立模拟评估使用同一模型队列，不是 48 独立训练种子。条件于固定路径、合成风险、恢复时长上界、无背景停机和 100 步模型；基线只在有限规则集内校准，OOD 仅描述。无现实部署、第三方复现、正式出版、普遍优劣或等效性主张。内部产物可验收与历史逐轮 §18 合规是不同问题。 [当前交付](STRICT_FINAL_DELIVERY.md)。
