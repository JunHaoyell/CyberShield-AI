# Decision log
- A001: Keep historical action-count cost intact for replay. New work explicitly counts unavailable ticks; use action count only as a comparison metric. Model assumptions are bounded non-overlapping downtime, no spontaneous outage and a fixed finite observation window.
- A001: Enumerate a common time-indexed tape rather than reuse a seeded action-dependent random stream. New stochastic risk/observation channels must be separately specified and tested before policy experiments.
- B001: Introduce a separate tiny 50% analytic fixture to cross-check planning. Preserve the 5% primary setting. Do not equate a shared hard cap with matched actual downtime; collect both risk and downtime and build a Pareto reference next.
- C001: For performance comparisons record hard-cap feasibility and matched expected downtime separately. Do not count B001's noisy-setting apparent advantage as a Pareto gain; at the alarm rule's mean downtime its risk is already on the convex envelope.
