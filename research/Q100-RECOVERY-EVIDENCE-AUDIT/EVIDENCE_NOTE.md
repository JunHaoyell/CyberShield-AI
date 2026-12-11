# Synthetic recovery: separate optimization from information

**Phase II exploratory appendix.** This is an audit of six deliberately small, offline model families, not a new experiment on frozen data. The 15,696 archived rows contain repeated and nested configurations and are not independent runs or training seeds. Service budget is fixed at five of 100 ticks; separate hypothetical costs in Q099 are charged as risk equivalents, not downtime.

| Run | Comparison to retain | Observed limit |
| --- | --- | --- |
| Q094 | One repair; exact joint rule versus pair-product approximation with the same posterior marginals | 0/1,152 reach 1 unit; maximum 0.406608. An additive-only rule gives 154 apparent practical gains. |
| Q095 | Two repairs, equal feedback; exact planning versus full-posterior rolling decisions | 0/6,912 reach 1 unit; maximum 0.176908. Feedback versus the best fixed schedule is a different question, max 0.522740. |
| Q096 | Exact planning versus a rule which anticipates propagation, with identical observations | 0/1,152 reach 1 unit; maximum 0.754167. A rule that disregards propagation in its initial move gives 215 apparent practical gains. |
| Q097 | Posterior model mixing versus maximum-likelihood direction selection on the same calibration data | 0/1,728 reach 1 unit; maximum 0.520644. The information benefit versus no calibration does not establish a same-data advantage. |
| Q098 | Balanced swap versus fixed attachment, equal counts but different measurements | 50% orientation error under exact aliasing without swap; 2.108% mean after swapping at 128 per arm under the synthetic cancellation assumption. |
| Q099 | Buy balanced calibration or keep the prior-only policy | In the 128-per-arm, residual-quarter, 0.75-fee slice, 0/144 reach one net risk unit; maximum 0.991638. At half residual contrast both devices are uninformative about direction. |

## Decision-theoretic reading

For the exact finite models, condition on each decision history, including the initial alert and any allowed feedback. A randomized choice over feasible action plans produces a convex combination of conditional losses, so its expected loss cannot fall below the minimum. Summing over histories establishes the exact reference as an achievable model-conditional lower bound, not evidence that a learned predictor can recover the same model. Consequently, in a fixed fixture any policy's maximum improvement over a comparison rule is bounded by that rule's measured gap to the achievable optimum if it has no additional information or rights. Q094–Q096 provide those fixturewise ceilings; they are not universal theorems about larger environments or unknown model classes. [Smallwood and Sondik, Operations Research 21(5), 1973](https://doi.org/10.1287/opre.21.5.1071) is the underlying finite-horizon planning reference.

The balanced measurement result depends on equal exposure and additive swap effects. Residual group bias breaks cancellation; a positive sample fee and a structural alias can remove practical net value. These findings justify freezing these exploratory configurations and preserving the negative evidence, not raising the weights, changing the practical margin, increasing the test set, or claiming the project has validated a deployed policy. A new candidate should first have a credible practical margin over the strongest feasible same-information, same-data rule with the computation and cost budgets clearly declared.
