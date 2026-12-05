# Literature crosswalk
| Verified source | Method | Distinction and limitation |
|---|---|---|
| [Achiam et al., ICML 2017](https://proceedings.mlr.press/v70/achiam17a.html) | Constrained policy optimization | Expected cost is not an episode-level downtime certificate; CPO not run. |
| [Sutton, Precup & Singh, Artificial Intelligence 112 (1999) 181–211](https://www.sciencedirect.com/science/article/pii/S0004370299000521), DOI 10.1016/S0004-3702(99)00052-1 | Temporal abstraction and SMDP options | Related to actions lasting multiple ticks; does not establish our conservative budget guarantee. A001 uses a primitive-step countdown, not learned options. |
| [Kaelbling, Littman & Cassandra, Artificial Intelligence 101 (1998) 99–134](https://www.sciencedirect.com/science/article/abs/pii/S000437029800023X), DOI 10.1016/S0004-3702(98)00023-X | Belief states for partially observable planning | B001 uses exact fixed-model finite-horizon belief updates and adds a public service countdown and conservative unavailability constraint. |
| [Roijers et al., JAIR 48 (2013) 67–113](https://www.jair.org/index.php/jair/article/download/10836/25862#page=1), DOI 10.1613/JAIR.3987 | Scalarization and convex coverage | C001 computes supporting lines of a particular two-cost finite synthetic model; only episode-level policy mixtures and equal means. |
| [Glasserman & Yao, Management Science (1992)](https://pubsonline.informs.org/doi/10.1287/mnsc.38.6.884) | Common random numbers | D001 pairs exogenous tape channels by regime/block; variance improvement is not assumed or measured. |
