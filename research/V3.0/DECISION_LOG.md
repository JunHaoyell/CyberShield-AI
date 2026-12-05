# Decision log
- A001: Keep historical action-count cost intact for replay. New work explicitly counts unavailable ticks; use action count only as a comparison metric. Model assumptions are bounded non-overlapping downtime, no spontaneous outage and a fixed finite observation window.
- A001: Enumerate a common time-indexed tape rather than reuse a seeded action-dependent random stream. New stochastic risk/observation channels must be separately specified and tested before policy experiments.
