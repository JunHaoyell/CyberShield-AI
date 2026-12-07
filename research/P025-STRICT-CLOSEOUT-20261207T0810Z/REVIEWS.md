# 四项内部分审 · P025

1. **Researcher Review — PASS（冻结科学范围）**：100 步窗口内初态、潜变量、观测噪声与恢复时序使目标可证伪。实际停机预算 5 个时间步、训练软目标 3.5、候选对比 ±0.20 是不同语义。RQs 中的泛化、机制和失败条件没有伪装成全套确认性检验。范围只到合成模型。
2. **Statistical Review — PASS（冻结推断）**：以冻结 24 个训练种子和共同外生路径作条件推断，分别审计 288 行、12 个方法×域×电池组；绝对差、均值、中位数、样本标准差、10,000 次重采样的百分位区间重现，SciPy 复算 ID 的三个各项 t 检验、90% 停机区间与 Holm。两电池不能合并，不以 p=1 证明风险相等或劣于基线。OOD 只描述。没有新模拟或外部团队验证。
3. **Reproducibility Review — PASS（内部计算）**：49 个锁定文件逐项 SHA-1 Git blob 与 SHA-256 匹配；另恢复两份包装/渲染源码。22 个关键 unittest 前置和阶段检查通过，报告正式轨迹生成 0。P014 干净复跑与 P024 图表重建证据独立保留。P025 不把逐种子复算冒充逐轨迹重新分析。
4. **Safety and integrity — PASS（当前冻结证据）**：静态审查 24 个 Python、4 个 shell、1 个 Node 入口。审查合成风险转移、告警采样、恢复动作、数据整形；无真实网络目标、扫描、现实数据、利用、反攻或外部发送逻辑。唯一进程调用是包装/渲染的本地 Git 读取和哈希；SVG 命名空间不是网络调用。GitHub 为私有，主分支无本轮改动。未评估整台机器或给出安全认证。历史 §18 **FAIL** 作为不可逆流程偏差单列；不存在外部专家意见。

[National Academies consensus report, ch. 3](https://www.nationalacademies.org/read/25303/chapter/6) (2019; DOI 10.17226/25303) 区分相同输入计算重现与开展另一次研究取得新数据；[Agarwal et al., NeurIPS 2021](https://proceedings.neurips.cc/paper_files/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html) 为有限种子条件下报告区间提供背景，不表示我们复制其所有方法。
