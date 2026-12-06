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
