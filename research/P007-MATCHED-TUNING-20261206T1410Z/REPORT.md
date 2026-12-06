# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P007，父提交 `ac08b73658dfbc7ba29cefcb887b31867ec16ea1`。本轮是实跑的开发烟雾测试和正式调参阶段冻结，不是调参结果或确认性实验。
- **目标：** 补齐 G06 方法选择预算，确保三类学习方法计入全部学习与探针调用，并给规则等量验证机会。
- **历史输入：** 读取 P006 及 I001 模拟、Q、actor 源码。冻结 I001 输入仍原样保留；本轮副本只增加可传入的 actor 学习率且默认仍相同。未读取 J001 正式测试。
- **实际执行／命令：** Linux x86_64；`OPENBLAS_NUM_THREADS=1 python tune.py dry dry1` 和 `... tune.py dry dry2`，对 summary、events、keys、raw.u8.gz 四项执行 `cmp`，逐字节一致。逐配置、方法和种子断言轨迹数；验证键与学习、探针键无交集；ID 请求被拒；逐行验证不超过硬停机上限。
- **实测结果／基线：** 21,888 条开发轨迹。每个学习族共 5,760 学习与探针调用，其中探针 Q 实际学习 2,304、探针 3,456；三类 RL 和规则族各用 1,152 验证调用。四族各试 4 个配置；跳过规则的不存在学习阶段。dry 的分数和选择全部保存在日志，不带入规定规模的正式调参。
- **统计不确定性：** 短开发运行和被重复使用的公共验证轨迹不作为独立最终样本，不报告显著性、置信区间、性能优越性或等效性。
- **约束及失败：** 轨迹不会超过已建模 5/100 tick；没有未通过断言或意外执行失败。不表示在现实中可行。真实训练时间和规则仿真次数的差异单独报告，不声称 CPU 预算相等。
- **文献：** Gavin C. Cawley、Nicola L. C. Talbot（2010），*On Over-fitting in Model Selection and Subsequent Selection Bias in Performance Evaluation*，JMLR 11:2079–2107，[官方论文页](https://www.jmlr.org/papers/v11/cawley10a.html)。支持将选择和最终评估隔离，不意味任何固定试验数就能消除偏差。
- **生成文件：** [调参冻结协议](TUNING_FREEZE.md)、[执行器](tune.py)、[actor.py](actor.py) 及 [真实原始数据、日志、哈希](evidence.tar.gz)，压缩包 SHA-256 `f982756da9794d4b29006f4feac439ef218e760f0f8cfdf851d957e02a823980`。复现需将冻结 I001 的 `source_sim.py`、`rl.py` 放到同目录，比对归档哈希后运行 dry 命令。
- **门槛：** G06 仍 UNVERIFIED。前述夹具未代替正式调参的证据；无新性能结论。§18 当轮中文报告已生成。
- **接下来：** 按冻结协议用 24 批和 256 条/验证块跑完整调参，保留所有配置；将其与 P006 精确比较器整合。正式 ID/OOD 前完成单独的研究设计冻结与校准封存。旧负结果保留。
