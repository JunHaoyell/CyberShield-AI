# CyberShield AI — Research Update

- **版本／实验编号：** V3.0 / P025，2026-12-07 08:10 UTC。
- **目标：** 锁定研究并完成分项末审；不重复采样或优化结果。
- **历史恢复：** 私有研究分支 P024 `a10b3d8d3c75224816b599bafc30af243ad6b7e9`，main `c2990da43b5b2855aaed403d215f09e92e245212`。按提交和双哈希恢复 49 个清单输入，另恢复本地包装及渲染脚本。原始 P013、P019 科研证据未改。
- **已执行与测试：** `python3 closeout_audit.py`；在 `bench/` 执行 `sha256sum -c source.sha256`、`sha256sum -c tuning-sources.sha256`、`bash run.sh`、`python3 guarded.py check`。均退出 0；22 项 unittest 通过，正式新轨迹 0。静态审查 24 Python/4 shell/1 Node。见[执行日志](execution.log)。
- **已验证的基线与结果：** 两个分别锁定的电池共 288 个已有种子汇总行；每方法 24 个独立训练种子、同一批模型。P019 三臂相对强规则的 ID 平均风险差为 −0.182、+0.978、+1.182 ticks（候选减规则）。两电池均未支持预注册的实际优势。
- **不确定性：** 复算均值/中位数/标准差、95% bootstrap、90% 停机等效区间及 Holm；ID 各校正 p=1。差异方向不等于证实劣势，不证明等效；OOD 描述性。见[逐组效应](seed-audit.json)。
- **约束：** 已封存的合成轨迹中门控下零超过 5%，不归功于学习策略自身；恢复上界错误的旧压力验证保留反例。此次未逐轨迹复算约束。
- **失败与异常：** 历史 §18 中文当轮报告偏差不能倒填为合规；完整历史协议不宣称通过。P013 的 §7 时间顺序偏差另保留，P019 事前通过测试。主分支未改，无对外披露。
- **文献：** [NASEM 2019 官方章节](https://www.nationalacademies.org/read/25303/chapter/6)、[Agarwal 等 2021 NeurIPS 正式论文](https://proceedings.neurips.cc/paper_files/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html)，用于校准复现与推断的表述。
- **本轮文件：** [分审](REVIEWS.md)、[协议台账](PROTOCOL_AUDIT.md)、[G01–G20 证据](../V3.0/STRICT_GATE_LEDGER.md)、[交付](../V3.0/STRICT_FINAL_DELIVERY.md)、重算脚本及日志。
- **门槛：** 冻结科学证据 G01–G20 内部通过；整段历史不满足 §18。任务运行完成，不等于所有历史流程合规或第三方复现。
- **未解决／下一步：** 历史偏差按原样归档；不能重来当期交付。按停止原则结案，不再生成轨迹或寻优，不发布，不改 main。
