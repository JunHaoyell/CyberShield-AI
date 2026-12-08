# CyberShield AI — Research Update

- **当前版本／实验编号：** V3.0 / P023；父提交 `3da68a5c5ff183c3fdb1151a6c5967bb240af20f`，起始 main `c2990da43b5b2855aaed403d215f09e92e245212`。本轮是论文与结果证据生成，不是新模拟。
- **目标／历史恢复：** 从私有 GitHub 按固定提交读入 P013/P019 统计审计、P020 消融、P014 开销、L001 压力结果、P010 方案及 P011 样本账共七份 JSON；另恢复 N001 旧论文和文献记录，保留原件。
- **实际完成与命令：** 在托管 V8 两次实际执行 `generate(inputs)`；核对两次制图/表字节完全一致，ID 六点及开发消融四点；用脚本核对稿件含标题加 20 个连续节、12 条正式结果表行、11 个文献记录及 2 个图链接。可在本地通过 `node render.mjs <repo> artifact-inputs.json <new-output-dir>` 重建；该 CLI 包装本轮没有实跑。
- **真实结果／基线比较：** 论文按 P013、P019 分别呈现 24 种子结果、描述性区间与预注册 TOST/Holm；两电池均没有方法达到实质性风险改善，ID 各方法估计最多相差 0.018 tick。P020 图单列平衡开发条件，说明移除预算门的风险—停机交换。无新推断或替代负结果。
- **统计不确定性／约束：** P013/P019 零硬超限限于合成模型。P020 和 L001 的反例与成立条件均入稿，不把同批模型的两套轨迹当作两套独立训练样本，不将开发结果视为确认性。
- **失败与异常：** 部分网页形式的原出版页未能访问；仍沿用可追踪的历史出处记录，末审会用官方 PDF／其他主来源独立核完整条目。首次提交准备脚本有语法错误，修正后执行核验，生成结果与科学数据未动。
- **本轮文献：** [Achiam 等（2017），ICML/PMLR](https://proceedings.mlr.press/v70/achiam17a.html) 区分期望成本与本项目逐轨迹门；[Schuirmann（1987），Springer](https://link.springer.com/article/10.1007/BF01068419) 核对 TOST 原方法；[Agarwal 等（2021），NeurIPS](https://proceedings.neurips.cc/paper/2021/hash/f514cec81cb148559cf475e7426eed5e-Abstract.html) 支持有限种子下的不确定性报告。不借用外部算法保证。
- **生成文件：** [新版英文手稿](MANUSCRIPT.md)、[ID 图](figures/id-risk.svg)、[actor 消融图](figures/actor-ablation.svg)、[生成器](render.mjs)、[来源与对象校验](artifact-inputs.json)、[完整绘图和表数据](derived-values.json)、[机器检查](manuscript-audit.json)。
- **门槛与下一优先：** G17/G18 获新版实际成品和校验；G15/G16/G20 须独立末审，不能宣布全通过。下一轮应从已提交工件独立渲染，核查最终参考文献、关键数字、私有范围、训练与测试隔离，以及历史失败和 §18 的真实偏差。无新增正式采样。
