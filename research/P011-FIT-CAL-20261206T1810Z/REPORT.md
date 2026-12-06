# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P011，父提交 `440d9b77cfa1db7c6f52d7f2d9091e4abbcccea5`。本轮按 P009 预注册执行正式训练、只读学习诊断与校准。**没有生成或评估新的正式 ID/OOD。**
- **目标：** 产生等预算正式模型、独立校准并封存规则混合权重，核对各阶段可审计性和输入隔离。
- **历史文件恢复：** 读取 P010 执行器和原计划、重组 P008 全部 7 个归档分片并验证 SHA-256，读出真实调参键以检查与正式训练、探针、诊断、校准互不重叠。没有使用 J001 正式数据。旧报告和已有主分支合并保留。
- **执行与命令：** Linux / Python 3.12.16 / NumPy 2.3.5 / `OPENBLAS_NUM_THREADS=1`。6 项先决单测运行通过；执行 `python stage.py fit formal fit` 及 `python stage.py cal formal cal --fitdir fit --fit-token <fit seal SHA-256>`，再以 `python audit_pretest.py fit cal tuning-evidence.tar.gz` 从全部原始记录重新汇总。读回嵌套正式封存并核对实际使用的各分区键及逐事件计数。
- **结果和基线：** 24 个新种子 × 3 方法共 72 个正式模型，221,184 条学习 + 55,296 条探针 = 276,480 条训练阶段轨迹；每种学习法每个种子实际 3,840 次。学习检查点另有 110,592 条只读诊断。正式校准 473,088 条（77 个策略 × 6,144），72/72 冻结混合权重在校准上均精确匹配；其中 34 组使用 always-request + 自适应规则，38 组使用不干预 + 自适应规则。这说明旧的校准范围不足没有出现在本轮；不表示在独立测试中平均停机也会等效。未观察正式基线优劣。
- **资源：** fit 完整墙钟约 22.49 s，校准 11.71 s；Linux 峰值 RSS 分别 41,160 / 39,648 KiB。均是在本次执行条件下的实际记录；并不表示各方法耗时相同。诊断在模型更新之外计数并公开；正式评分后才报告完整学习曲线和冻结策略决策耗时。
- **统计不确定性／约束：** 训练、诊断和校准没有超过逐轨迹 5/100 tick。匹配是校准目标的有理数算术，不是检验、置信区间或真实防御证明；统计结论须等正式评估。
- **失败与异常：** 无运行或审计异常。初次文献 PDF 入口不可达，切换会议正式摘要。正式数据仍待生成，完整端到端独立重跑也待执行。
- **本轮文献：** Yinlam Chow、Ofir Nachum、Edgar Duenez-Guzman、Mohammad Ghavamzadeh（2018），*A Lyapunov-based Approach to Safe Reinforcement Learning*，NeurIPS 31，[正式会议页面](https://proceedings.neurips.cc/paper_files/paper/2018/hash/4fe5149039b52765bde64beb9f674940-Abstract.html)。该文研究期望累积成本下的学习安全方法，不是本项目逐条路径停机硬门的验证。
- **本轮文件：** [独立审计](audit.json)、[源码](audit_pretest.py)、[fit seal](fit/seal.json)、[cal seal](cal/seal.json)、[权重](cal/weights.json)、[归档分片校验](parts.sha256)。两项 seal 文件 SHA-256 分别为 `e70b108a07d236e92233f815d874250c1ae4b7ae310d843c5e39e1d8423ae7f5`、`5c26b30981c9d74c7263799ffd3f28a79341e941ca71d8e9e247b61b20bf50af`。在副本执行 `sha256sum -c parts.sha256`，`cat p011.part-?? > p011-evidence.tar.xz`，核对整包 SHA-256 `cf8758fc9d805ffa152856912963f916bc76666e8df8fb5089aa75e7803a348a`，再解包。用冻结 P010 源码复核归档；归档含可核验模型、全部原始轨迹、真实键表、逐事件账和日志。
- **质量门槛：** G06 仍 UNVERIFIED；新实验的拟合预算、G07 种子规模和 G08 测试前隔离有证据，不能跳过最终评估。§18 本轮报告已归档。
- **未决／下轮优先：** 编写正式评估器，双重核对原始 fit 和 cal 封存与键表，检查防重配和干跑隔离，正式代码锁定后生成未用 ID/OOD。按预注册配对统计及尾部风险规则分析，不修改模型、规则权重或旧负结果。主分支保持本轮开始时观察到的 `e1f6adc4beb901f6b85656577b6cc3dde871e500`，所有本轮写入仅研究分支。
