# Limitations
- Historical R008 has evaluation-batch seeds, not independent training seeds; legacy conditional draws can break common randomness across policies.
- A001 is a single synthetic duration model and deterministic request schedule. Service guarantee assumes bounded durations, no other outage source and no carryover charge. No risk outcomes, resource-optimization claims, hypothesis testing, generalization or real-world implications.
