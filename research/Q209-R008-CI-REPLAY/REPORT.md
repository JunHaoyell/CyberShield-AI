# CyberShield AI — Research Update

**V3.0 / Phase II · Q209-E01 · 区分 R008 静态检查失败与科研复现**

- **恢复与目标**：在研究分支父提交 `d49d16a346bb9946d5d88bdf6a91ab9b680f2184` 恢复 Q208 检查点、R008 的源文件和输出。读取主分支 `4c9d63d71a8cdcce2ce3515a2b0610525ec3d2fa` 的 [Actions 运行](https://github.com/JunHaoyell/CyberShield-AI/actions/runs/49363061179)。这是之前 PR #8 合入以后的 main，近轮未再修改。该工作流因历史脚本的 F824 停在 Flake8；pytest 是 **skipped**，不是断言失败。
- **实跑与失败复核**：在新建的临时副本上，用 Python 3.12.16 和 CI 相同的 Flake8 7.4.1、pytest 9.2.0，仅测试相关归档目录。原静态门槛重现 1 个 F824，退出 1。只豁免一个具体归档路径的 F824 后，门槛退出 0；把原文件临时复制到另一个路径，F824 及退出 1 仍出现，未全局禁用规则。未改归档源，未修改工作流或 main，未运行完整 GitHub CI。
- **科学复现**：执行未修改的历史 pilot，60 行结果的 SHA-256 与 R008 原始日志逐字节一致。连接器读取的仓库 CSV 使用 LF，与本次程序输出的 CRLF 不同，正规化换行后二者一致；没有把这两个 GitHub/运行文件的字节哈希混为一谈。另实跑固定 0.7 阈值的模型失配评估，90 评估批次行、9 摘要行和 6 配对差值行逐列完全一致，7 项历史 pytest 通过。环境插件出现一条 pytest 将来移除的警告，没有测试失败。
- **结果边界**：历史五训练种子的 pilot 仍观察到自适应 Q 不干预、固定成本 Q 与告警规则一致；其与规则不满足同停机公平确认比较。模型失配的十个批次不是训练种子，不是新确认性测试或第三方复现。没有执行任何真实网络操作。
- **文献与方法来源**：[Flake8 官方选项](https://flake8.pycqa.org/en/latest/user/options.html#cmdoption-flake8-per-file-ignores)确认按路径豁免规则的机制；科研背景：[Kaelbling、Littman 与 Cassandra (1998)，Artificial Intelligence](https://www.sciencedirect.com/science/article/pii/S000437029800023X) 提供信念状态建模背景，但不支持本轮的实验结论。
- **证据与下一步**：保留真实执行记录、来源、局部候选变更。G01–G20 不重新标记，正式数据不变。若之后处理全库 CI，先用完整 checkout 复核其它归档是否造成模块冲突，再决定是否纳入这个窄范围候选。
