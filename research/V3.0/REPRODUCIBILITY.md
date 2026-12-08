# Reproducibility
- R008: see its run report and archive provenance. Historical replay was performed by the project, not an external party.
- A001: from its evidence directory, run `python -m unittest -v` and `sha256sum -c checksums.sha256`. In a copy of that directory, regenerate with `python experiment.py > raw.csv` and `python summarize.py > summary.json`, then recheck hashes. Python 3.12.16, standard library only; no seeded sampling.
- B001: from its directory run `python -m unittest -v`, `python model.py | cmp - exact.json`, and `sha256sum -c checksums.sha256` with Python 3.12.16. No dependencies or sampled results.
- C001: from its directory run `python -m unittest -v`, `python frontier.py | cmp - frontier.json`, and `sha256sum -c checksums.sha256`; exact with Python 3.12.16 standard library.
- D001: Python 3.12.16 / numpy==2.3.5. Run `python -m unittest -v`, `python audit.py` and `sha256sum -c checksums.sha256`; regenerate using `python experiment.py` in a copy. Packed raw gzip encodes three unsigned bytes per episode, in block CSV order.
- E001: Python 3.12.16 / NumPy 2.3.5. Run `python -m unittest -v`, `python audit.py`, `sha256sum -c checksums.sha256`; regenerate with `python experiment.py` in a copy. See E001 report for Q-table and episode serialization.
- F001: Python 3.12.16 / NumPy 2.3.5. Run `python -m unittest -v`, `python audit.py`, and `sha256sum -c checksums.sha256`; regenerate in a copy with `python diagnostic.py`. Old validation blocks 150–153 are regression checks, 170–173 are new dev only.
- G001: Python 3.12.16 / NumPy 2.3.5, bundled F001 tables. Run `python -m unittest -v`, `python audit.py` and `sha256sum -c checksums.sha256`; regenerate with `python experiment.py` in a copy. Wall-clock logs are excluded from deterministic hashes.
- H001: From its directory run `python -m unittest -v`, `python power.py | cmp - design_power.json`, and `sha256sum -c checksums.sha256`. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0. No final simulation data used.
- I001: `python -m unittest -v` and `python audit_prefreeze.py frozen final` reproduce structural and raw aggregate checks against committed model/calibration artifacts. No formal evaluation tape has yet been materialized.
- J001: Use exact I001 staged scorer/calibration seal with fresh output directory. Verify stored split parts and original file hashes; regenerate postprocessing with `python analyze.py frozen analyzed.json`. A separate clean rerun is pending.
- K001: clean I001+J001 source workspace and K001 `replay.sh` regenerated both sealed manifests and all eight J001 checksums. See report for copy-only procedure; same dependency versions and executor class.
- L001: `python -m unittest -v`, `python audit.py`, `python bridge.py`, then both checksum manifests. Copy before rerunning `python stress.py`; only NumPy 2.3.5.
- M001: From its directory run `python render.py data figures`, `python -W error::ResourceWarning -m unittest -v`, `sha256sum -c checksums.sha256`; exact SVG/TSV generated from committed input object copies.
- N001: Run `python audit_manuscript.py` from its evidence folder; this reproduces the structure and traceability audit. Use M001 for exact figure regeneration and K001 for final simulation repeatability.
- O001: Final audit scripts and input reconstruction map independently reconcile preserved sources, gates and numbers. For an end-to-end scientific rerun use K001 unchanged; no external replication was performed.

## P025 严格交付与验证路径

以 [交付物化清单](delivery/src/source-manifest.json) 的 P010/P012 精确提交为准（旧文字中的失效 P010 提交指针不是物化输入）。从私有授权克隆运行 [交付入口](delivery/README.md) 的 dry 命令。清单按提交、Git blob 和 SHA-256 确定输入；此处不要求重复正式采样。

- P013 和 P019 原始分片：[原始数据索引](delivery/results/raw/README.md)。P019 使用 [原始只读复算命令](../P019-S07-FORMAL-VERIFY-20261207T0210Z/REPLAY.md)，但按 P021 提供的精确物化路径取代码。先核验各分片与整体。
- P025 种子表独立复核：在 P021 物化后的根目录复制 `delivery/src/materialize.py` 为 `materialize.py`，另复制 P023 的 `render.mjs` 为 `renderer.mjs`；运行 `python3 path/to/closeout_audit.py`（见 [可复算脚本](../P025-STRICT-CLOSEOUT-20261207T0810Z/closeout_audit.py)）。不会运行模拟器，输出 `seed-audit.json`。
- 论文图表：在授权克隆中运行 `node research/P023-STRICT-MANUSCRIPT-20261207T0610Z/render.mjs "$PWD" research/P023-STRICT-MANUSCRIPT-20261207T0610Z/artifact-inputs.json /tmp/cybershield-p025-figures`，目的目录必须不存在。与 [P024 输出 SHA-256](../P024-ARTIFACT-CITATION-AUDIT-20261207T0710Z/render-cli.log) 比对。
- P014 的技术术语为干净环境内部复跑；P019 为对相同拟合队列的单次独立合成测试电池；P024/P025 是衍生物与种子表复核。都不是第三方复现。
