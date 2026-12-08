# CyberShield AI — Research Update

- **当前版本／编号：** V3.0 / P022；父提交 `b77f788df7ddb547055c0b682ab2815fc35c1412`，main `c2990da43b5b2855aaed403d215f09e92e245212`。纯归档与独立核证，非新实验。
- **目标／恢复：** 从私有 GitHub 读取 R008 和 I001–O001 的 8 份原英文报告及对应 8 份执行日志或机器审计；另查 R008 固定阈值源码、N001 实际命令和 O001 双运行日志。原英文证据未覆盖。
- **实际执行与结果：** 在托管 V8 执行 `audit(source)` 作只读独立核对。8 组核查均通过，包括 R008 的 7 次直接测试与 90 评估行、I001 的样本阶段边界、J001/K001 的同一统计汇总和 8 个精确哈希、L001 原始行计数、M001 重复制作、N001 图表/引用清单与 O001 的 15 个入口及种子效应。复现入口为 `node audit_historical.mjs <repo> b77f788df7ddb547055c0b682ab2815fc35c1412 historical-audit.json`，命令包装不是本轮执行方式。
- **真实结果、基线及不确定性：** 确认旧的 J001/K001、O001 中三个旧方法各 24 训练种子、ID 候选减规则差值一致；它们不是三组独立证据，也没有新置信区间、超限或模型比较。旧结论和 5 tick 约束限于原合成模型。
- **失败与异常：** 初次只读辅助脚本把整条记录而非 `audit` 字符串传给 JSON 摘取器，出现 `TypeError: z.split is not a function`；仅修复核对函数的参数，全量核对通过，不修改历史输出。
- **本轮文献：** Peter Henderson、Riashat Islam、Philip Bachman、Joelle Pineau、Doina Precup、David Meger（2018），*Deep Reinforcement Learning That Matters*，AAAI 32(1):3207–3214，[正式 PDF](https://cdn.aaai.org/ojs/11694/11694-13-15222-1-2-20201228.pdf)，DOI 10.1609/AAAI.V32I1.11694。引用用于说明种子、评估与报告的可复核性，不用来证明本项目的算法结果。
- **生成文件：** [补录索引](HISTORICAL_REPORTS.md)、[八组审计及对象号](historical-audit.json)、[只读重算脚本](audit_historical.mjs)。
- **门槛与下一轮：** §18 的八份历史原报告现在均有中文补录；原交付当时没有中文这一事实永久保留，不能回填为当时 PASS。A001–H001 主文为中文，不在本次翻译范围；其逐条结构并未在本轮验证。新版 G17/G18 和 G20 尚未完成。接下来更新英文稿与可再生图，不再采样。
