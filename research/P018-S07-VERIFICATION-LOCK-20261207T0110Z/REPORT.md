# CyberShield AI — Research Update

- **版本／编号：** V3.0 / P018；父提交 `3cfad7bf90c6ac27b878fe07bdc0e6b6749aae79`，起始 main `c2990da43b5b2855aaed403d215f09e92e245212`。
- **目标与恢复情况：** 从 Git 恢复 P010、P012 冻结模型/评分源码及 P017 前置检查；按 P016/P017 的时序缺口锁定单次后续验证合同。未读取或更改 P013 测试样本。本轮实际执行新域规划及完整 dry，不做正式新数据。
- **已执行的命令：** Linux x86_64 / Python 3.12.16 / NumPy 2.3.5 / SciPy 1.17.0 / 单线程 BLAS。实际执行 `bash run.sh`（P017），`python guarded.py check`，`python guarded.py dry --fit fit-one --cal cal-one --out review-dry`，`python analyze.py review-dry dry-analysis.json <dry score seal>`，并独立以 Python 从 events.json 汇总轨迹数。
- **结果／基线：** 22/22 测试全过；对旧评估、新评估和 dry 的 ID/OOD 共计算 4,104 个互不重复的派生键（仅计算摘要，不生成正式随机路径）。dry 实际每域 1,056 条、各 36 个评估键，六个 dry 模型和五条固定规则贯通到原统计器；基线与候选均使用同一 dry 路径。无正式基线优劣证据，全部 dry 数据留档。
- **统计不确定性与约束：** dry 只作流程检查，不报告新的推断或风险改善。正式窗口仍固定 100 步和 5 停机 tick；每块先校验随机带范围和形状，再执行旧的成本、动作和统计代码。dry 的评分封存 `23e72d2236d107220af6bf6b15ac4dbfbbb471080c9500a3469077932b5bb90e`。
- **失败及异常：** 无意外失败。干跑用 p018-development-never-formal 前缀，拒绝错误封存/窗口的负测按预期。正式验证及新数据尚未运行。
- **本轮资料：** National Academies of Sciences, Engineering, and Medicine（2019），*Reproducibility and Replicability in Science*，[正式报告与 DOI 10.17226/25303](https://www.nationalacademies.org/read/25303/chapter/3)。同输入计算重现不同于用新数据检验一致性；下一轮的同团队同模型复验也不是独立外部复制。
- **生成文件：** [事前合同](VERIFICATION_LOCK.md)、[新域门控](guarded.py)、[实际日志](execution.log)、[校验值](checksums.sha256)、[真实 dry 归档](p018-dry.tar.gz)，归档 SHA-256 `bdcdce25a96daf3beb40f48878ab41395e84a635f5872f0866e4fda409e74168`、[dry 履行回执](review-dry/review-receipt.json)。
- **门槛与下一轮：** G03 仍待新守门流程实际跑完，P013 的历史缺口不掩盖。下一轮按已锁定合同只运行一次新的正式验证；原结果、假设、配置和决策线保持不变。当前已完成前置和 dry，未完成项目严格验收。
