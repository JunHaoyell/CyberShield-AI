# CyberShield AI — Research Update

- **版本／编号：** V3.0 / P013，父提交 `d3ca157b61477644ed0fcecc8c3108daac5e0bc2`。本轮是 P009 预注册后的首次正式独立评估。
- **目标和历史恢复：** 恢复 P011 的 44 个训练/校准归档分片及 P008 调参档案，逐片和整包核验，检查两项封存和 P008 键表。只使用 P012 的冻结评分/分析代码，不使用旧 J001 数据，不修改模型和权重。
- **实际执行：** Linux x86_64 / Python 3.12.16 / NumPy 2.3.5 / SciPy 1.17.0 / `OPENBLAS_NUM_THREADS=1`。运行 `python evaluate.py formal score fit cal <fit-token> <cal-token> --tuning-keys tuning-keys.json`，用 `python analyze.py score analysis.json <score-token>` 重加总每块并按 P009 统计。另用 `python audit_score.py .` 以 SciPy 的独立单样本检验接口核对三个复合检验、Holm、分区随机键和所有 24 个种子 ID；全部通过。正式评估约 32.88 s，进程峰值 RSS 46,472 KiB。
- **结果和基线比较：** ID 与 OOD 各有 709,632 条策略轨迹，底层场景共享，所以以每种方法的 24 个独立训练种子推断。差值为候选减冻结规则混合，负风险代表更好。

| 方法 | ID 风险差，tick/100（95% 描述性区间） | ID 平均停机差（90% TOST 区间） | Holm 复合 p |
|---|---:|---:|---:|
| 固定成本 Q | −0.164 [−0.614, +0.310] | +0.0022 [−0.0009, +0.0054] | 1.000 |
| 贪心探针 Q | +0.989 [+0.611, +1.310] | +0.0024 [−0.0048, +0.0096] | 1.000 |
| 带硬门的 actor | +1.176 [+0.994, +1.370] | −0.0074 [−0.0129, −0.0020] | 1.000 |

- **统计不确定性：** 三组 ID 平均停机等效分量均支持落在预注册 ±0.20 范围内（每组两单侧 p 均远小于 .05/3），**但没有任何学习方法达到预注册的实际风险改善门槛**（超过 1 tick）。不能据 p=1 推断风险等效，也不能据描述性方向倒过来宣称已检验劣效。OOD 风险差为 −0.413、+0.277、+0.547，停机差分别 +0.041、+0.112、+0.009，只作描述。适用范围是条件于这些固定外生轨迹的离线合成基准。
- **约束：** 1,419,264 条正式策略轨迹均未出现超过 5 tick 的窗口内不可用时间；超限严重度最大为 0，违反条件下均值不适用。由共同硬门与限定的 1/2 tick 恢复支持、无背景停机等假设限定；不能解释为真实部署安全。
- **失败／异常：** 无正式运行异常；负面的确认性结果完整保留。未在正式测试重估权重或重新选择模型，也没有为获得显著性重跑。主分支在本轮开始前已通过 [PR #2](https://github.com/JunHaoyell/CyberShield-AI/pull/2) 合并先前 P012，本轮没有写 main，P013 位于研究分支。
- **本轮文献：** Rishabh Agarwal、Max Schwarzer、Pablo Samuel Castro、Aaron C. Courville、Marc Bellemare（2021），*Deep Reinforcement Learning at the Edge of the Statistical Precipice*，NeurIPS 34，[官方出版](https://proceedings.neurips.cc/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html)。用于说明 RL 汇总区间和独立重复的重要性，不是效应阈值、结论或现实适用性证据。
- **生成文件：** [逐种子 CSV](seed-results.csv)、[统计审计与摘要](audit.json)、[校验](output.sha256)、[审计脚本](audit_score.py) 与 [原始归档分片校验](p13-parts.sha256)。运行 `sha256sum -c p13-parts.sha256`，用 `cat p013.part-?? > CyberShield-AI-P013-formal-evidence.tar.xz` 重组，整包 SHA-256 `b3e24b8f0db66957471e39cca3d0ff673096db5a5747f40d33b3610c021d1bb6`。解包后，完整 analysis.json 和分场景原始轨迹、实际键、日志、事件偏移表均在内；每条轨迹 8 个 uint8，列顺序见 P010。
- **门槛状态：** G06 的核心等资源匹配和比较已实测，正式结论为无实际优势；严格验收仍待冻结模型的实际开销、样本效率及其他全协议审查，暂不宣布完成。G09/G10/G12 得到正式证据，G14 还需从来源独立重跑。§18 本轮中文报告已保存。
- **未决／下轮优先：** 在全新工作目录从 P010 源码重建模型和权重、P012 复跑同一次预注册评估，逐文件比对哈希；这是技术复现而非重新抽样检验。然后在不调参的前提下补学习效率、资源、边界与证据审查，更新论文和严格验收台账。
