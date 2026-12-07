# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P019，父提交 `c16df28fe58a3df118693a9fa3769368c0613cfd`（锁定合同），开始时 main `c2990da43b5b2855aaed403d215f09e92e245212`。本轮是预先锁定的唯一一次 §7 新电池验证。
- **目标及历史恢复：** 依据 [P018 事前合同](../P018-S07-VERIFICATION-LOCK-20261207T0110Z/VERIFICATION_LOCK.md)；先从 Git 核验冻结配置和代码，再完成前置回归。重新生成 P008 选择摘要和键表，并重建 72 模型及权重；2 项调参和 13 项 fit/cal 的确定性字节与原存档完全一致。只读取 P013 的汇总用于并列，不将它作为评分输入。
- **实际命令与测试：** `bash run-review.sh`（Linux x86_64／Python 3.12.16／NumPy 2.3.5／SciPy 1.17.0，BLAS 单线程），严格先跑完 22 项前置测试，再执行调参重建、fit、cal、`python guarded.py formal --fit fit --cal cal --tuning-keys tuning/keys.json --out review-formal`、原 P012 分析器和独立 SciPy 审计。评分器约 32.18 s，峰值 50,644 KiB。另运行 `python export.py` 保存逐种子表与新旧比较。
- **真实结果与基线比较：** ID、OOD 各 709,632 条策略轨迹；推断单位每方法仍是 24 个原训练种子，不把两电池当 48 个独立种子。以下为 ID 候选减该种子的冻结规则混合，tick/100：

| 学习方法 | 风险均值差与 95% 描述区间 | 平均停机差与 90% TOST 区间 | Holm 复合 p |
|---|---:|---:|---:|
| 固定成本 Q | −0.182 [−0.635,+0.296] | −0.0028 [−0.0066,+0.0011] | 1.000 |
| 贪心探针 Q | +0.978 [+0.601,+1.293] | −0.0025 [−0.0100,+0.0050] | 1.000 |
| 带硬门 actor | +1.182 [+0.995,+1.386] | −0.0106 [−0.0145,−0.0068] | 1.000 |

- **统计不确定性：** 三组 ID 平均停机均通过 ±0.20 的预注册分量；没有算法达到 1 tick 的实质风险改善判据。与 P013 的 ID 风险差估计相差不超过 0.018 tick，结论方向一致；无第三方复现、风险等效或反向劣效的确认性宣称。OOD 风险均值差 −0.440、+0.284、+0.549，停机均值差 +0.031、+0.096、−0.004，仅描述；两电池共享训练模型和分布，不合并。
- **约束：** 新电池原始 1,419,264 条策略轨迹无 >5 tick 超限，最大超限 0；超限条件均值不适用。固定 100 tick、1/2 tick 恢复、无背景停机，不能外推。双方仍使用相同硬门，不声称策略本身学到安全。
- **失败及异常：** 正式执行无异常；前置负测拒绝异常输入是预期现象。八列原始轨迹、阶段日志、实际域键及独立复核已封存。此结果不撤销 P013 的历史时序偏差。
- **本轮文献：** Marlos C. Machado、Marc G. Bellemare、Erik Talvitie、Joel Veness、Matthew J. Hausknecht、Michael Bowling（2018），*Revisiting the Arcade Learning Environment: Evaluation Protocols and Open Problems for General Agents*，JAIR 61:523–562；[作者发表页](https://research.google/pubs/revisiting-the-arcade-learning-environment-evaluation-protocols-and-open-problems-for-general-agents/)，[IJCAI 正式扩展摘要及 DOI](https://www.ijcai.org/proceedings/2018/787)。引用来区分评估协议、随机性和可比性；本实验不是 Atari 基准，未使用该文的环境或数据。
- **生成文件：** [运行脚本](run-review.sh)、[完整日志](execution.log)、[复核汇总](audit.json)、[全部逐种子](seed-results.csv)、[两电池并列](comparison.csv)、[评估令牌](review-formal/seal.json)（SHA-256 `f0133b2c8012b72a30cbf2a2e8969c4ed819004dbb123f8adaa31757e9ef8b1b`）、[回执](review-formal/review-receipt.json)、[SHA-256](checksums.sha256)，[37 个原始分片清单](parts.tsv)。合并与核验见 [REPLAY.md](REPLAY.md)。
- **门槛与下一轮：** 已完成严格 §7 启动顺序下的单次正式验证，G03 可提交严格末审签核；旧时序仍明示。G09/G10/G12 获新电池证据。无进一步正式采样；只在独立开发夹具完成 G11 缺失机制复核，并完成论文、图表、结构、历史补录和最终审计。
