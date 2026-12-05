# Literature crosswalk
| Verified source | Method | Distinction and limitation |
|---|---|---|
| [Achiam et al., ICML 2017](https://proceedings.mlr.press/v70/achiam17a.html) | Constrained policy optimization | Expected cost is not an episode-level downtime certificate; CPO not run. |
| [Sutton, Precup & Singh, Artificial Intelligence 112 (1999) 181–211](https://www.sciencedirect.com/science/article/pii/S0004370299000521), DOI 10.1016/S0004-3702(99)00052-1 | Temporal abstraction and SMDP options | Related to actions lasting multiple ticks; does not establish our conservative budget guarantee. A001 uses a primitive-step countdown, not learned options. |
| [Kaelbling, Littman & Cassandra, Artificial Intelligence 101 (1998) 99–134](https://www.sciencedirect.com/science/article/abs/pii/S000437029800023X), DOI 10.1016/S0004-3702(98)00023-X | Belief states for partially observable planning | B001 uses exact fixed-model finite-horizon belief updates and adds a public service countdown and conservative unavailability constraint. |
