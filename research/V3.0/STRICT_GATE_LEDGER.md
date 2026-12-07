# V3.0 冻结科学证据门槛台账 · P025

**G01–G20：20 项内部科学验收通过，限定于冻结的离线合成研究；不是完整历史流程合规声明。** [§1–21 审计](../P025-STRICT-CLOSEOUT-20261207T0810Z/PROTOCOL_AUDIT.md) 对 §18 保留 FAIL（无法追溯交付时间）。无外部审稿、第三方复现或现实部署能力。

| 门槛 | 状态 | 可核验证据 |
|---|---|---|
| G01 | PASS | 事前冻结 1 tick 实用改善门槛、均值停机 ±0.20、24 个训练种子与停止规则；后续仅因 §7 时序事前注册一次验证。[P9](../P009-FORMAL-PREREG-20261206T1610Z/PREREGISTRATION.md)，[P18](../P018-S07-VERIFICATION-LOCK-20261207T0110Z/VERIFICATION_LOCK.md)。 |
| G02 | PASS | 部分可观测合成状态、动作、成本及三个不同约束口径有明确时序和单位。[A1](../A001-AVAILABILITY-20261205T1710Z/REPORT.md)、[B1](../B001-BELIEF-20261205T1810Z/REPORT.md)、[P24](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/MANUSCRIPT-v0.2.1.md)。 |
| G03 | PASS | 适用于锁定的 P019：22 项测试在正式生成前通过，窗口外拒绝；P025 再干跑通过。不把 P013 后补边界测试写成事前。[P17](../P017-FORMAL-PREFLIGHT-20261207T0010Z/REPORT.md)–[P19](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md)。 |
| G04 | PASS | V0.1 CSV 原字节与 90 条评估记录复现，七测试函数直接调用；未恢复的独立 H 源未当证据。[R008](../R008-cloud-replay-20261205/REPORT.md)。 |
| G05 | PASS | 既定模型不干预是可行见证，附背景停机不可行反例；5/100 预算不变。[A1](../A001-AVAILABILITY-20261205T1710Z/REPORT.md)，[P15](../P015-ENV-EDGES-20261206T2210Z/REPORT.md)。 |
| G06 | PASS | 多强度规则、精确校准、三个学习臂同观察/动作/学习阶段 simulator call 总预算，同等验证与校准；不声称 CPU、更新次数相等。精确规划仅在小规模信息相等环境。[P9](../P009-FORMAL-PREREG-20261206T1610Z/REPORT.md)，[P11](../P011-FIT-CAL-20261206T1810Z/REPORT.md)，[P14](../P014-CLEAN-REPLAY-20261206T2110Z/REPORT.md)。 |
| G07 | PASS | 三方法各 24 个独立训练种子（合计 72 个模型）；两电池复用同组模型，不翻倍。[P11](../P011-FIT-CAL-20261206T1810Z/REPORT.md)，[P025 种子核验](../P025-STRICT-CLOSEOUT-20261207T0810Z/seed-audit.json)。 |
| G08 | PASS | 训练、验证、校准、ID/OOD 关联键分域，评分前锁定配置。[P10](../P010-STAGED-DRY-20261206T1710Z/REPORT.md)–[P12](../P012-EVAL-DRY-20261206T1910Z/REPORT.md)，[P18](../P018-S07-VERIFICATION-LOCK-20261207T0110Z/REPORT.md)。 |
| G09 | PASS | 两套分开锁定的 ID/OOD，P019 是同模型的新模拟路径而非新的训练样本；OOD 描述性。[P13](../P013-FORMAL-RESULTS-20261206T2010Z/REPORT.md)，[P19](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md)。 |
| G10 | PASS | 分片、逐种子表、95% 区间及配对效应；P025 从 288 个已有种子汇总行复算，不把轨迹当独立种子。[P13](../P013-FORMAL-RESULTS-20261206T2010Z/REPORT.md)，[P19](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md)，[复算](../P025-STRICT-CLOSEOUT-20261207T0810Z/seed-audit.json)。 |
| G11 | PASS | 门控/不确定性特征消融、自适应探针机制、恢复长度错设及多条件敏感性；风险敏感训练目标不存在，其专属消融不适用，CVaR 为评估。保留风险–可用性前沿，非全局最优。[P20](../P020-ACTOR-DEV-ABLATION-20261207T0310Z/REPORT.md)，[F1](../F001-DUAL-20261205T2210Z/REPORT.md)，[L1](../L001-STRESS-20261206T0410Z/REPORT.md)，[C1](../C001-PARETO-20261205T1910Z/REPORT.md)。 |
| G12 | PASS | 正式记录分别存均值停机、逐路径硬约束及违反严重度；门控正确上界下零违反，错设存在反例。[P13](../P013-FORMAL-RESULTS-20261206T2010Z/REPORT.md)，[P19](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md)，[L1](../L001-STRESS-20261206T0410Z/REPORT.md)。 |
| G13 | PASS | 代码、依赖、配置和实际命令纳入 [交付工作区](delivery/README.md)，P025 实查 49 个清单文件与 dry；全量按档案/指南恢复。[P21](../P021-DELIVERY-PROVENANCE-20261207T0410Z/REPORT.md)。 |
| G14 | PASS | P014 对主正式流水线干净内部复跑 22 个字节一致产物；P019 用唯一的新测试电池核验，P025 从已存种子表复算，未再次采样。非第三方复现。[P14](../P014-CLEAN-REPLAY-20261206T2110Z/REPORT.md)，[P19](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPORT.md)。 |
| G15 | PASS | 最终英文稿十一条引用逐条核验；Holm 原始链接修正，保留原文档。[P24](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/references-verified.json)。 |
| G16 | PASS | 逐条区分相关文献、前提和研究的有限贡献，不主张全球首创。[P24](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/LITERATURE_MATRIX.md)。 |
| G17 | PASS | 英文草稿 21 个部分，明确私有未投稿。[P24](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/MANUSCRIPT-v0.2.1.md)。 |
| G18 | PASS | P024 四个衍生产物 CLI 两次重建均与存档字节相同；P025 核对种子数据的统计。[P24](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/REPORT.md)。 |
| G19 | PASS | 保留负结果、缺档、历史时序偏差、计数溢出、过短恢复上界和非显著；不事后改结论。见 [失败记录](FAILED_EXPERIMENTS.md) 和 [局限](LIMITATIONS.md)。 |
| G20 | PASS | 对冻结研究证据通过分项科研诚信、安全和分发审计；§18 历史过程另列 FAIL，不以审计通过声称当时按时合规。[P25](../P025-STRICT-CLOSEOUT-20261207T0810Z/REVIEWS.md)。 |
