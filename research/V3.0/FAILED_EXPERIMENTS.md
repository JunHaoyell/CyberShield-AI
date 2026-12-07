# Failed and negative evidence
- Historical R008 formal pytest unavailable on this cloud replay. Direct invocation of seven existing test functions succeeded; see its log. The legacy cost-adaptive policy's non-intervention result reproduced; cause remains unverified.
- A001: Intervention count is an invalid certificate for the 5% budget under the tested variable-duration model (726 violations). This rejects the proxy in this fixture, not the complete historical algorithm under its original assumptions.
- D001: initial harness test incorrectly expected alert rule and 0.4 belief threshold to differ under its tape; both gave identical output there. Initial assertion and log preserved; comparison fixture changed to alert versus no intervention. No simulator change was made for this failure.
- E001: both Q pilots had higher raw validation risk than the tuned adaptive rule at different mean downtime. All adaptive multipliers saturated at the ceiling; preserve as negative diagnostic evidence, not cause or dominance proof.
- F001: replacing the dual signal with a greedy probe prevented saturation in all six pilot seeds but mean dev downtime remained above the 3.5 soft target. No matched-downtime benefit is established.
- G001: the shielded actor had higher dev risk than its nearly matched randomized rule reference across all six seeds; the Q method had similar negative exploratory evidence. Not a general failure theorem.
- I001: initial dry evaluator's output writer had the wrong call arity and failed before outcomes serialization. Preserve source/log; fixed and passed tests before formal training/calibration. No formal ID/OOD tape created.
- J001: no candidate showed preregistered practical ID superiority. Preserve all negative results and report OOD separately; do not re-tune on these batteries.
- L001: initial exact zero-hazard check exposed integer-prior casting; original failure files retained. Count and unbounded variants exceeded hard service constraint; a time gate with an underestimated recovery bound also violated the constraint.

## P025 严格验收补记

P013 原有边界测试时序缺口不追溯改写。P015 发现 32,768 步在旧 int16 计数器产生溢出，发生于明定 100 步范围之外；P017/P019 新入口拒绝非支持范围。P013/P019 两套实验均未支持预设实际优势。L001 上界错设产生 283/1,024 次违反；P020 移除门控的带 belief actor 为 14,793/18,432 次违反。P012/P023 原 Holm 链接尾码错误，证据和更正见 P024；原文保留。 [当前交付](STRICT_FINAL_DELIVERY.md)。
