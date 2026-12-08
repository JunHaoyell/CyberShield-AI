# Literature and contribution audit · P024

Public primary publications only. Some publisher landing pages did not return full text; the matrix points to the retrieved original article or author page in those cases. Neither a literature gap nor priority is claimed.

| Ref | Method/topic | Scope and assumptions | Relevance and boundary |
|---|---|---|---|
| [R1](https://people.smp.uq.edu.au/YoniNazarathy/Control4406_2014/resources/KaelblingLittmanCassandra1998.pdf) | POMDP belief states and planning | Partially observed stochastic models; model-based planning and illustrative domains | Nominal belief model, not a proof under miscalibration. |
| [R2](https://proceedings.mlr.press/v70/achiam17a.html) | Constrained policy updates | Expected cumulative constraints; simulated continuous-control experiments | Context for the distinction between mean constraints and an episode cap; CPO itself was not implemented. |
| [R3](https://cdn.aaai.org/ojs/11797/11797-13-15325-1-2-20201228.pdf#page=1) | Action shielding | Formal safety specifications and a shield that constrains or corrects learner actions | Analogy to the offline downtime guard, not a transfer of a temporal-logic theorem. |
| [R4](https://www.gatsby.ucl.ac.uk/~dayan/papers/wd92.html) | Tabular Q-learning convergence | Controlled Markovian domain and stated exploration/step-size assumptions | Algorithm ancestry; no convergence result for this project’s finite partial-observation feature or budget. |
| [R5](https://proceedings.neurips.cc/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html) | Policy gradient with function approximation | Expected-return RL and function-approximation assumptions | Actor background; not a finite-sample or hard-constraint result for this actor. |
| [R6](https://www.jair.org/index.php/jair/article/download/10836/25862#page=1) | Sequential multi-objective decision making | Survey of scalarization, coverage sets, Pareto objectives across problem classes | Frames risk and availability jointly; finite mixture optimum does not imply a global frontier. |
| [R7](https://link.springer.com/article/10.1007/BF01068419) | Two one-sided equivalence tests | Average bioavailability; equivalence bounds and modeling assumptions | Applied to prespecified seed-level mean downtime bounds only, not risk. |
| [R8](https://www.ime.usp.br/~abe/lista/pdf4R8xPVzCnX.pdf#page=2) | Sequentially rejective multiplicity adjustment | Familywise error across multiple valid individual tests | Holm adjusts the three composite p-values; it does not fix invalid units. |
| [R9](https://proceedings.neurips.cc/paper_files/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html) | Uncertainty in RL evaluation | Finite-run comparisons on deep-RL benchmark suites | Motivates seed-level CIs; not a claim to copy the paper’s exact task bootstrap. |
| [R10](https://doi.org/10.1073%2Fpnas.1708274114) | Preregistration and transparent reporting | Methodological article on distinguishing prediction from postdiction | Supports frozen hypotheses and labeling the one later verification separately. |
| [R11](https://www.nationalacademies.org/read/25303/chapter/3) | Reproducibility vs replicability | National Academies consensus report, definitions and limitations across sciences | The internal repeat is computational reproducibility, not third-party replication. |

The contribution is a bounded design and empirical result: matched simulator-call budgets, strong downtime-matched rules, and two separately locked evaluation batteries with no prespecified practical superiority observed. The paper does not claim to invent shielding, Q-learning, POMDPs, multiple-testing correction, or constrained RL. The paper does not demonstrate safety outside its synthetic assumptions.
