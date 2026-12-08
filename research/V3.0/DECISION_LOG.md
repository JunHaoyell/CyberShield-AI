# Decision log
- A001: Keep historical action-count cost intact for replay. New work explicitly counts unavailable ticks; use action count only as a comparison metric. Model assumptions are bounded non-overlapping downtime, no spontaneous outage and a fixed finite observation window.
- A001: Enumerate a common time-indexed tape rather than reuse a seeded action-dependent random stream. New stochastic risk/observation channels must be separately specified and tested before policy experiments.
- B001: Introduce a separate tiny 50% analytic fixture to cross-check planning. Preserve the 5% primary setting. Do not equate a shared hard cap with matched actual downtime; collect both risk and downtime and build a Pareto reference next.
- C001: For performance comparisons record hard-cap feasibility and matched expected downtime separately. Do not count B001's noisy-setting apparent advantage as a Pareto gain; at the alarm rule's mean downtime its risk is already on the convex envelope.
- D001: Use a known nominal filter but not regime labels or hidden values when comparing rules. Enforce common per-trajectory budget. Treat validation winners as development anchors, not confirmation evidence.
- E001: Fixed-cost and Lagrangian-style pilot share the D001 mask; the latter's 3.5-tick soft target is separate from the hard 5-tick budget. Audit exploration-vs-greedy data before changing multiplier updates.
- F001: Keep measured training-time exploration downtime, frozen probe downtime and independent greedy evaluation separate; absence of multiplier saturation does not certify the soft target. Retain the exploratory branch and consider matched-downtime comparisons.
- G001: Learn the rule-mixture weight solely on calibration blocks; preserve any remaining downtime imbalance and saturation of weights. Keep separate 5% hard cap, mean-use matching and statistical conclusions.
- H001: Freeze N=24 and the conditional seed-level ID family, Holm adjustment and separate OOD descriptive outputs. Do not create final evaluation inputs before fit and calibration artifacts are frozen.
- I001: Separate eval behind a validated and committed model/calibration seal, tested using an alternate dry namespace. Preserve clinical separation of dev, final calibration and evaluation.
- J001: Preserve the primary failed superiority claim and separate OOD descriptions. No parameter adjustment or seed selection is permitted based on these final batteries.
- K001: Record exact same-condition repeatability as G14 evidence, not additional scientific N or independently collected data. No external lab replication claim.
- L001: Preserve unsafe-budget ablations only in offline synthetic fixtures; never move them into final policies. Record zero violations with correct bound and nonzero with an underestimated bound.
- M001: Label probe sample asymmetry, tiny exact planning as a diagnostic, and fixed-battery negative evidence instead of any claim about state of the art or real-world security.
- N001: Keep the manuscript private, distinguish simulated outcomes from deployment, no new claims about superiority or novelty, and no external submission inferred.
- O001: Stop hourly research at scoped sign-off. Preserve same-condition results and synthetic safety limits; no external release or automatic follow-on study.

## P025 严格验收补记

P019 是因 §7 流程缺口产生的唯一一次独立评估电池，不以结果决定复跑；两电池不合并，不再采样。§18 历史不合规不能时光倒流；公开在内部台账中，不能申报为历史 PASS。对外分享、合并或投稿不在本项目授权中。 [当前交付](STRICT_FINAL_DELIVERY.md)。
