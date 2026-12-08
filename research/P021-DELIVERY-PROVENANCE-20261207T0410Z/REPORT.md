# CyberShield AI — Research Update

- **版本／编号：** V3.0 / P021，父提交 `a2e7bcbd8f780542a13340e6e571d539d5863480`，开始 main `c2990da43b5b2855aaed403d215f09e92e245212`。GitHub 元数据核实仍为 private。
- **目标及历史文件恢复：** 建立不复制大型原始数据、能从不可变 Git 对象物化可信代码的交付入口。实际按各自 Git commit 恢复 P001–P020 的 20 份轮报，补登记；从历史作业恢复 50 项程序、配置、锁定计划、结果摘要、复现输入或索引。
- **实际命令和测试：** Python 3.12.16、NumPy 2.3.5、SciPy 1.17.0、Linux x86_64。运行 `python -m unittest -v test_materialize`、`python materialize.py source-manifest.json bundle --snapshot snapshot`、`sha256sum -c source.sha256`、`sha256sum -c tuning-sources.sha256`、`bash run.sh` 和 `python guarded.py check`。私有源从 GitHub 连接器按提交恢复，Git 客户端路径另用真实本地小型 Git 仓库单测；本轮未声称直接克隆真实私有仓库。
- **真实结果：** 50 个实际输入共 225,366 字节全部通过 Git blob 和 SHA-256 双重核对；验证测试 4/4，通过了拒绝损坏、重复、非法路径和既有输出目录的检查。22/22 历史 dry 回归通过。登记簿保留 16 个历史行并追加 20 个实际已匹配提交与报告的 P 行；较丰富登记另列代码阶段、目标、数据来源、版本和报告路径。本轮不依赖未经验证的 P010 后续注释提交引用，改用实际可取的原始代码提交。
- **基线、统计和约束：** 无新模型比较或正式轨迹；`guarded.py check` 确认两套正式域和 dry 的键契约与 100 tick/5 tick 边界；不更新原检验或置信区间。
- **失败及异常：** 初次生成登记时调用层将 P001 等写成 P01，导致 `KeyError: 'phase'`；修正键宽、验证 36 个唯一 ID，未改历史或科学源文件。另有一个早期记录的 P010 后续参考 SHA 无法用提交工具查到，原 P010 提交和文件已直接校验，替代后 50 项校验全通过。
- **本轮文献：** ACM SIGSIM PADS，[2026 复现及工件评估说明](https://sigsim.acm.org/conf/pads/2026/blog/artifact-evaluation/)，将代码、数据、依赖和图表复现脚本作为可独立核对工件。借鉴其组织，不宣称申请或获得 ACM 工件标章或外审。
- **本轮生成文件：** [交付入口](../V3.0/delivery/README.md)、[50 项输入清单](../V3.0/delivery/src/source-manifest.json)、[P001–P020 可核证登记](../V3.0/delivery/experiments/registry.csv)、[原始日志](execution.log)。仓库索引链接至已保存原始分片，不造成副本混淆。
- **质量门槛：** 增加 §3、§15、G13 的登记与可复现性实证；论文、主图、最终审计未完成，仍不得宣告通过全部。旧 P013/P019 结果不重跑、不合并。
- **下一轮优先：** 补录 R008、I001–O001 的结构化中文报告，明确是事后回溯并保留原缺口；继而用锁定输入生成新版英文稿和可复现主图，做最终门槛审计。
