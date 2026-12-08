# CyberShield AI · V3.0 私有研究交付（P025）

**状态：冻结合成研究的 20 项内部科学门槛通过，历史全流程不合规。** 早期部分报告未在当轮以中文交付（§18）；已补录但无法让原记录变成合规。[科学门槛台账](STRICT_GATE_LEDGER.md) · [过程审计](../P025-STRICT-CLOSEOUT-20261207T0810Z/PROTOCOL_AUDIT.md)。历史 [O001 交付](FINAL_DELIVERY.md) 保留，不是现行结论。仅限私有查看，未投稿、未外部复现。

1. [源代码与依赖](delivery/README.md)：原实验输入严格按哈希物化。
2. [原始实验数据](delivery/results/raw/README.md)：P013、P019 逐轨迹分片与 P020 消融分片，各自存档。
3. [配置](delivery/configs/README.md)与[真实运行日志](delivery/logs/README.md)。
4. [统计结果与逐种子索引](delivery/results/processed/README.md)及 [独立逐种子复算](../P025-STRICT-CLOSEOUT-20261207T0810Z/seed-audit.json)。
5. [图表及可运行重建脚本](delivery/figures/README.md)。
6. [英文论文草稿 v0.2.1](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/MANUSCRIPT-v0.2.1.md)。
7. [核验引文库](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/references-verified.json)和 [文献贡献对照](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/LITERATURE_MATRIX.md)。
8. [复现指南](REPRODUCIBILITY.md)，含历史分支保留、干跑、原始数据重分析、论文图表重建。
9. [内部项目末审](../P025-STRICT-CLOSEOUT-20261207T0810Z/REVIEWS.md)：[G01–G20 台账](STRICT_GATE_LEDGER.md)及 [§1–21 过程审计](../P025-STRICT-CLOSEOUT-20261207T0810Z/PROTOCOL_AUDIT.md)。
10. **科学结论与边界：** 在规定的合成部分可观测任务、100 步窗口与 5% 的停机硬上限下，三个强化学习方法均未达到相对强规则的预注册实际风险改善门槛。各方法在两套电池使用相同训练队列，分别报告，不能合并当独立证据。门控保住停机上限依赖正确恢复时长上界，不证明真实网络安全，也不证明强化学习永远无效。[研究局限](LIMITATIONS.md)。

冻结材料用不可变提交引用；此索引所在 P025 提交不自引用自己的 SHA。P009 预注册、P011 模型、P013/P019 原始数据、P024 稿件均保留原版。不会为获得显著性再评估或改写历史。
