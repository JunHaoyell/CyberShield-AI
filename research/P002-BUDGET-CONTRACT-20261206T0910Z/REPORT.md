# CyberShield AI — Research Update

- **当前版本与实验编号：** V3.0 / P002。基于私有研究分支 P001 提交 `7f782173a05ffa7a533986652b7c7c8cfba89817`；开发结构测试，不是确认性实验。
- **本轮研究目标：** 将匹配训练阶段仿真调用预算转化为可执行的验收契约，并审查它能防住哪些账目错误。
- **历史文件恢复：** 读取 P001、历史 H001 预注册、I001 的 `staged.py` 与 `plan.json`。确认 I001 的探针是单独调用 `episode`，历史公式为每种子 24 批，每批学习 64、探针可额外 96。没有找回新的档案，也未读取 J001 测试结果作选择。
- **实际完成：** 从历史程序设计一个候选的等调用量分配：24 批 × 160 条。贪心探针 Q 每批 64 学习 + 96 探针，另两种每批 160 学习。探针计入成本，不把空跑计作预算匹配。这个候选比较的是同样资源上限下的分配策略，而不是固定学习样本后的算法机制效应。
- **实际执行的命令与测试：** 在 JavaScript V8 环境执行 `Function(source)()`，源代码和真实返回值见下。13 个结构测试通过，覆盖计数、漏批、超支、少用、等总量错误分配、旧 ID/OOD 关系标签和校准域误用。此处测试标签合同，不是对实际随机通道独立性的验证；生产版必须在真实执行器出入处计数并核对轨迹记录、实际派生键与封存清单。
- **真实实验结果与基线比较：** 本轮只有账目结构测试。三种候选在夹具各恰好 3,840 调用/种子；若最终采用 24 个种子，共 276,480 次训练阶段调用，不含寻参、校准和测评。没有训练性能、基线胜负或样本效率结果。
- **统计不确定性：** 确定性夹具，无置信区间。未改变旧结果，不推断新方法性能；正式推断仍须事先由独立训练种子定义统计单位。
- **约束满足：** 夹具满足训练调用预算。未测新的 5% 停机约束轨迹。匹配调用数不等于匹配 CPU、耗时或学习更新数。
- **失败及异常：** 未见执行异常；故意提供的 10 种无效夹具均被拒绝。规则策略没有学习阶段，不能用空跑把它算成 3,840 次；后续应明确同等的验证选择上限、校准数据权限和实际资源消耗。
- **本轮文献：** Agarwal、Schwarzer、Castro、Courville、Bellemare（2022），*Reincarnating Reinforcement Learning: Reusing Prior Computation to Accelerate Progress*，NeurIPS 35，[官方出版及 DOI](https://proceedings.neurips.cc/paper_files/paper/2022/hash/ba1c5356d9164bb64c446a4b690226b0-Abstract-Conference.html)，10.52202/068431-2099。该文讨论复用历史计算；不能把本轮预算公式归为论文结论。这里的启示是明确区分从头训练与重用计算，本研究暂不用冻结模型权重算作新训练。
- **生成文件：** 本中文检查点，含可运行的结构测试和实际 JSON 输出；没有模型、真实网络数据或仿真结果。
- **质量门槛状态：** G06 仍 UNVERIFIED；G08 仅新增夹具标签测试，不替代实际键检查。本轮中文报告满足 §18 的当轮格式，未补签历史报告。
- **尚未解决／下轮首项：** 在隔离开发输入上把计数器接入实际 `episode`、actor 批次、规则寻参和校准，审计每阶段实际调用与调参权限。建立计时与样本效率记录，检查相同动作/观测权限，之后才冻结新确认性预注册、重新训练和生成新 ID/OOD。不能用旧测试调参。

## 可执行夹具
另存为 `budget_check.cjs` 后可用 `node budget_check.cjs` 运行；此轮在 V8 中执行下列函数体，对应原始返回值见下一节。

```javascript
console.log(JSON.stringify(Function("\"use strict\";\nconst fail = m => { throw Error(m); };\nconst B = 160;\nconst arms = { fixed_q:[160,0], greedy_probe_q:[64,96], shielded_actor:[160,0] };\nconst domains = { fit:\"p002-dev-fit\", probe:\"p002-dev-probe\", tune:\"p002-dev-tune\", cal:\"p002-dev-cal\" };\nfunction guard(arm, rows, nBatches) {\n  if (!Object.hasOwn(arms,arm) || rows.length !== nBatches) fail(\"shape\");\n  const keys = new Set();\n  for (let i=0;i<nBatches;i++) {\n    const {id, fit, probe, fitDomain, probeDomain}=rows[i];\n    if (id!==i || keys.has(id)) fail(\"batch\");\n    keys.add(id);\n    if (!Number.isSafeInteger(fit)||!Number.isSafeInteger(probe)||fit<0||probe<0) fail(\"invalid count\");\n    if (fit+probe!==B||fit!==arms[arm][0]||probe!==arms[arm][1]) fail(\"budget\");\n    if (fitDomain!==domains.fit || (probe ? probeDomain!==domains.probe : probeDomain!==null)) fail(\"domain\");\n  }\n  return {batches:nBatches, fit:rows.reduce((v,r)=>v+r.fit,0), probe:rows.reduce((v,r)=>v+r.probe,0), episodes:nBatches*B};\n}\nconst mock=(arm,n)=>Array.from({length:n},(_,id)=>{\n  const [fit,probe]=arms[arm]; return {id,fit,probe,fitDomain:domains.fit,probeDomain:probe?domains.probe:null};\n});\nconst outcomes=[];\nconst requireTrue=(name,x)=>{if(!x)fail(name);outcomes.push({name,ok:true});};\nconst reject=(name,fn,expected)=>{let m;try{fn()}catch(e){m=e.message;}requireTrue(name,m===expected);};\nconst budget = Object.keys(arms).map(arm=>({arm,...guard(arm,mock(arm,24),24)}));\nfor (const r of budget) requireTrue(r.arm+\" total\",r.episodes===3840&&r.fit+r.probe===3840);\nconst patch=(row)=>mock(\"greedy_probe_q\",2).map((r,i)=>i? r:{...r,...row});\nreject(\"uncounted historical probe budget\",()=>guard(\"fixed_q\",patch({}),2),\"budget\");\nreject(\"overflow\",()=>guard(\"greedy_probe_q\",patch({probe:97}),2),\"budget\");\nreject(\"underfill\",()=>guard(\"greedy_probe_q\",patch({probe:95}),2),\"budget\");\nreject(\"misallocation at same total\",()=>guard(\"greedy_probe_q\",patch({fit:65,probe:95}),2),\"budget\");\nreject(\"old ID data not a fit domain\",()=>guard(\"greedy_probe_q\",patch({fitDomain:\"study-v1-fixed-id\"}),2),\"domain\");\nreject(\"old OOD data not a probe domain\",()=>guard(\"greedy_probe_q\",patch({probeDomain:\"study-v1-fixed-ood\"}),2),\"domain\");\nreject(\"calibration not a probe domain\",()=>guard(\"greedy_probe_q\",patch({probeDomain:domains.cal}),2),\"domain\");\nreject(\"repeat batch\",()=>guard(\"greedy_probe_q\",patch({id:1}),2),\"batch\");\nreject(\"missing batch\",()=>guard(\"greedy_probe_q\",patch({}).slice(1),2),\"shape\");\nreject(\"non-integer\",()=>guard(\"greedy_probe_q\",patch({fit:64.5,probe:95.5}),2),\"invalid count\");\nreturn {budget,outcomes,independent_seed_target:24,total_training_calls_all_three_arms:24*budget.reduce((s,r)=>s+r.episodes,0)};")(), null, 2));
```

## 实际返回值
```json
{
  "budget": [
    {
      "arm": "fixed_q",
      "batches": 24,
      "fit": 3840,
      "probe": 0,
      "episodes": 3840
    },
    {
      "arm": "greedy_probe_q",
      "batches": 24,
      "fit": 1536,
      "probe": 2304,
      "episodes": 3840
    },
    {
      "arm": "shielded_actor",
      "batches": 24,
      "fit": 3840,
      "probe": 0,
      "episodes": 3840
    }
  ],
  "outcomes": [
    {
      "name": "fixed_q total",
      "ok": true
    },
    {
      "name": "greedy_probe_q total",
      "ok": true
    },
    {
      "name": "shielded_actor total",
      "ok": true
    },
    {
      "name": "uncounted historical probe budget",
      "ok": true
    },
    {
      "name": "overflow",
      "ok": true
    },
    {
      "name": "underfill",
      "ok": true
    },
    {
      "name": "misallocation at same total",
      "ok": true
    },
    {
      "name": "old ID data not a fit domain",
      "ok": true
    },
    {
      "name": "old OOD data not a probe domain",
      "ok": true
    },
    {
      "name": "calibration not a probe domain",
      "ok": true
    },
    {
      "name": "repeat batch",
      "ok": true
    },
    {
      "name": "missing batch",
      "ok": true
    },
    {
      "name": "non-integer",
      "ok": true
    }
  ],
  "independent_seed_target": 24,
  "total_training_calls_all_three_arms": 276480
}
```
