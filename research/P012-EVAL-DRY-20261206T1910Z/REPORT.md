# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P012，父提交 `6b2175a9ba8a63b1660c706ddeb017a5ef043137`。本轮实跑评估器与统计分析的隔离演练，正式 ID/OOD 尚未生成。
- **目标：** 验证正式评分前必查 P011 的训练与校准封存，独立重算详细原始轨迹后再按 P009 产生逐种子报告。
- **历史恢复：** 核对 P011 公开给项目的两个私有封存文件与审计摘要。实际重组并校验 P010 dry 归档，作为本轮唯一模拟输入；未读旧 J001 或新正式场景结果。
- **实际完成及命令：** Python 3.12.16、NumPy 2.3.5、SciPy 1.17.0、Linux x86_64、`OPENBLAS_NUM_THREADS=1`。执行 `python -m unittest -v test_evaluate`，5 项测试通过；对 P010 dry 输入两次运行 `python evaluate.py dry score-<n> fit-one cal-one <fit token> <cal token>` 和 `python analyze.py score-<n> analysis-<n>.json <score token>`。两份结果比较的 7 个文件逐字节一致；计时不在一致性要求内。
- **结果／基线：** 每次演练在 dry ID 与 dry OOD 各生成 1,056 条策略轨迹、保留 8 列指标并重加总到每块。原始分布形成两分量混合后再算 CVaR，用手算夹具确认 5% 尾部及分数边界；Holm 排序、两个方向的停机等效检验和零方差防误判亦通过夹具。没有正式风险比较或最终等效结果。
- **约束、不确定性、失败：** 演练没有超出 5 tick。测试验证了校准 token 不符时不创建输出、dry 封存不进入正式、原始数据被改写后拒绝分析、真实测试分区与校准隔开和正式键隔离。全部失败模式为刻意的测试，没有意外运行失败。演练不计算正式 p 值或区间。
- **文献：** Sture Holm（1979），*A Simple Sequentially Rejective Multiple Test Procedure*，Scandinavian Journal of Statistics 6(2):65–70，[原始出版档案](https://www.jstor.org/stable/4615739)。用于多重比较校正，其余复合判决及效应阈值按 P009；不把 Holm 等同于依赖结构或采样正确性的验证。
- **本轮文件：** [评分器](evaluate.py)、[分析器](analyze.py)、[冻结输入 token](frozen-inputs.json)、[测试](test_evaluate.py)、[真实演练数据／日志](p012-evidence.tar.gz)，归档 SHA-256 `81ee90898b90c9753b25b4c8f0178297bca491578326dfd2f6904f9ed5b7f3a3`。在空工作目录将本轮文件和 P010 执行器依赖放一起，从 P010 归档解出 fit-one/cal-one 后可复跑。
- **质量门槛：** 新增执行器 G03/G08/G10/G12 的局部开发证据，G06 仍 UNVERIFIED。正式评分之前冻结本轮评分和分析代码，P009 方法保持不变。§18 本轮中文报告已归档。
- **下轮优先：** 从 P011 归档校验并恢复 fit/cal 文件，以 P008 归档校验调参键表。正式命令 `python evaluate.py formal score fit cal e70b108a07d236e92233f815d874250c1ae4b7ae310d843c5e39e1d8423ae7f5 5c26b30981c9d74c7263799ffd3f28a79341e941ca71d8e9e247b61b20bf50af --tuning-keys <P008审核过的keys.json>` 后运行 `python analyze.py score analysis.json <score token>`。不得重拟合参数和权重。保存逐 seed 结果、全部原始轨迹与校验。若发生关键异常，保留失败证据并停止统计推断。本轮仍只写研究分支，不写 main。
