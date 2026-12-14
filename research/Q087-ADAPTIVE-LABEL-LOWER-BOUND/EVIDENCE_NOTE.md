# Exploratory technical note: adaptive selection does not remove every identification barrier

This note does not amend the frozen Phase I manuscript or introduce a new confirmatory result. It collects the assumptions behind the Phase II label experiments and adds a finite-horizon bound for adaptive selection.

## Setup

An episode has two possible data-generating models. Both generate the same public binary alert marginal. At calibration, a policy can query a record from either of two alert strata. For each queried stratum, the response is label 0, label 1, or no return. The two models may have different label-dependent return laws; each law is fixed throughout the experiment. Queries draw independently conditional on model and chosen stratum. The final repair policy sees a new episode's public alert and allocates a hard budget of five downtime ticks per 100. It is evaluated relative to a model-informed policy with that same full budget.

## A bound for adaptive queries

Let u and v be the two models' probability masses for a common history. With no further query, that history contributes min(u,v) to the overlap of the two evidence distributions. With k queries left, its smallest possible contribution is

```text
F_0(u,v) = min(u,v)
F_k(u,v) = min( min(u,v), min over strata a of
                sum over responses o of F_(k-1)(u P_0(o|a), v P_1(o|a)) ).
```

The next stratum is a function of the common history and thus must be the same under both models on that history. The recurrence enumerates adaptive choices and early stopping. External randomization cannot lower the minimum. Conditional on a model-independent policy seed, the procedure is deterministic. The overlap of the two joint distributions over seed and history is the average of these conditional overlaps, and discarding the seed cannot decrease overlap. The recursion gives the minimum overlap for the **particular pair of fixed return laws constructed in Q086**, not a global optimum over the nuisance-law class.

Let R* be the minimax regret of a randomized same-information repair policy without target labels, using the full downtime budget. The normalized common part of the calibration evidence induces the same distribution over final mappings in the two models. Its worst regret is at least R*. Since regret on the remaining evidence is nonnegative, worst expected regret is at least F_k(1,1) R*. Using the full repair budget makes this a lower bound for costed queries in this model: a policy that can only allocate fewer repair ticks cannot reduce the modeled monotone losses more than it could with the full budget. A simpler universal bound for this fixed pair is (1 − δ)^k R*, where δ is the larger one-query total-variation distance between the two strata. Couple the two responses maximally at each common history and pad after stopping; the probability of no disagreement through k queries is at least (1 − δ)^k.

## What is supported

- [Q080](../Q080-PRIOR-AMBIGUITY-MINIMAX/REPORT.md) and [Q081](../Q081-FINITE-PRIOR-CALIBRATION/REPORT.md): robustness can beat a nominal reference, but a strong randomized reference and finite calibration materially change the comparison.
- [Q082](../Q082-PRIOR-CHANNEL-IDENTIFIABILITY/REPORT.md): identical unlabeled marginals do not identify the joint alert/need model.
- [Q083](../Q083-COSTED-STRATIFIED-ANCHORS/REPORT.md) through [Q085](../Q085-ANCHOR-QUALITY-DEGRADATION/REPORT.md): paid labels may improve simulated decisions, but returns depend on cost and quality; changing the sampling policy had much smaller upside than gaining label access itself.
- [Q086](../Q086-UNKNOWN-RETURN-IDENTIFICATION/REPORT.md) and this round: with a 25% conditional minimum return rate, 22 of 288 distinct synthetic model pairs retain an adaptive eight-query regret lower bound of at least one unit (23 under the fixed-stratum certificate). Absence of a lower bound above one does not prove that eight queries suffice. None of these studies establish a learning advantage, a real label-return process, or deployment performance.

Coupling background: Levin and Peres, with contributions by Wilmer, [Markov Chains and Mixing Times, 2nd ed., §4.2](https://pages.uoregon.edu/dlevin/MARKOV/). The recurrence and its data are specific to this synthetic study.
