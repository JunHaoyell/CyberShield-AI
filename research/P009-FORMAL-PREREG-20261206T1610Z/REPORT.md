# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P009；父提交 `8c16520a5a7a788f210ec4c10bfea26c384d4ddd`，冻结确认性实验的设计。本轮只验证设计和假设功效，无正式轨迹。
- **目标与历史恢复：** 读回 P008 冻结选择、验证汇总、I001 配置和 P006 规则混合组件；逐项重算 4 族选择的排序并与封存一致，没有读取历史或新正式测试成绩。
- **实际执行与命令：** 在 V8 执行 [设计审计脚本](design_audit.cjs) 的函数体，8 项设计断言通过，含最终种子不重复、不同随机域、三种方法含探针额度相同、新 OOD 参数及 P008 选择。执行 6 个预定假设 × 20,000 次功效模拟，每次生成 24 对合成正态差值，数值积分校验 t 临界值 2.263728。脚本和原始汇总一并保存。
- **结果、基线与不确定性：** 计划假设下单候选联合功效约 .824；较大方差时 .385，期望停机差 .10 时 .487。每比例抽样的 Monte Carlo 标准误至多约 .0036，且模型假设的误差可能大得多。它们不是性能效应、规则比较结果或正式置信区间。
- **约束及异常：** 设计覆盖 5/100 路径硬预算、风险和服务等效分离；无新策略轨迹或观测到的硬门证据。没有失败断言；PubMed 浏览器嵌入查询受阻，改从同一正式索引结果核对 DOI。
- **文献：** D. J. Schuirmann（1987），*A comparison of the two one-sided tests procedure and the power approach for assessing the equivalence of average bioavailability*，J Pharmacokinet Biopharm 15:657–680，[原论文 DOI](https://doi.org/10.1007/BF01068419)。用于核查 TOST 方法，并非本项目的效应界值来源。
- **生成文件：** [完整预注册](PREREGISTRATION.md)、[机器可读计划](plan.json)、[设计核查](design_audit.cjs)、[运行输出](design_evidence.json)。用 Node 运行设计核查（输入为 Git 上的历史 plan / P008 seal / P008 summary 与本轮 plan，顺序见脚本），与证据文件比较。
- **门槛状态：** G06 仍 UNVERIFIED；G01 增加新研究预注册证据，但未宣称所有协议口径通过。§18 当轮中文报告已归档。
- **下轮优先：** 按冻结协议完成执行器阶段检查及选用源代码，先在隔离 dummy 域验证；随后执行 24 个正式训练种子，校准并封存，再进入新 ID/OOD。不得用设计假设或开发结果替代观察结论。
