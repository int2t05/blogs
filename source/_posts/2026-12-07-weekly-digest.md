---
title: "科技与科研周报：LLM 驱动的进化搜索成为主线，后量子迁移从论文走向工程"
date: 2026-12-07 10:00:00
categories: tech
tags: [周报, AI, 科研]
slug: weekly-digest
excerpt: "本周 LLM 与进化计算在求解器、基准生成与科研智能体上密集交汇，同时后量子密码迁移从论文讨论进入浏览器与协议层的工程安排。"
---

> 阅读窗口为北京时间 2026-11-30 至 2026-12-06。
>
> 本期读到 7 个来源的内容：rss-reader、Auto-Trend、Zotero arXiv Daily、Horizon、FeedMerge、rss-feed、StarDissect。
>
> 读取覆盖未满七天：Auto-Trend（6/7 日）、Zotero arXiv Daily（5/7 日）、Horizon（6/7 日）、FeedMerge（6/7 日）、FluxSift（0/7 日）。

本周值得停下来读的进展集中在两条线上：一是 LLM 智能体与进化式搜索的结合，从组合优化求解器一路延伸到基准问题生成和科研流程本身；二是后量子密码迁移，从 Anthropic 的格密码论文扩散到浏览器信任策略与协议默认值。科研方法层面，几篇论文对评估指标、基准偏置和可复现性提出了可直接复测的质疑。

## LLM 与进化搜索：从求解器到基准生成

本周最集中的信号是 LLM 智能体被放进进化式搜索循环，用来改进已有算法而非只生成代码片段。EpicCO 把求解器改进形式化为完整源码上的演化搜索，用岛屿模型让主岛与侦察岛的智能体并行修改，在 8 个 SOTA 求解器、11 个公开基准上全部取得改进，车辆路径差距由 0.238% 降至 0.089%，中位 LLM 成本每问题约 57 美元 [EpicCO](<https://arxiv.org/abs/2612.02477>)。这类结果的价值在于给出了成本与增益的对照，读者可以据此判断是否值得在小问题上复测。

同一思路也出现在基准构造与算法发现上。有论文把大模型当作交叉、变异算子，直接进化数学公式形式的多目标基准问题，生成的问题分别有利于 NSGA-II 与 MOEA/D，说明基准本身可以被“设计”出来 [多目标基准生成](<https://arxiv.org/abs/2611.40474>)。另一项工作用 LLM 引导的算法进化搜索最小二乘算法，在 SUSY 粒子物理数据的核回归任务上比优化基线快约 2 倍，并把提速分解归因于算法改动、超参优化与代码工程 [最小二乘算法发现](<https://arxiv.org/abs/2611.40024>)。对做[进化计算](<https://en.wikipedia.org/wiki/Evolutionary_computation>)的读者，这三条共同提示：评估时要区分算法本身的贡献与工程实现带来的增益。

更贴近科研流程的是 Group Evolution：每个智能体既提议结果又互为盲评审，结果须通过机器检查与三名评审才能进入共享库，报告称在一次 15.6 小时运行中解决了对抗性老虎机记忆开放问题，证明通过 [Lean](<https://lean-lang.org/>) 内核检查 [Group Evolution](<https://arxiv.org/abs/2612.00750>)。这类设计把“选择”从分数排序换成了同行评审，值得关注其可归因性，但目前仍是作者自报。

## 评估与可复现性：几处值得低成本复测的质疑

本周有几篇论文直接质疑现有评估方式，适合用公开数据做小规模复核。一项筛查 330 个 LLM 自动设计优化算法的研究发现，基准中心偏置会诱发算法中心偏好并损害泛化性能 [基准偏置](<https://arxiv.org/abs/2611.35819>)。这与另一篇关于符号回归的论文呼应：误差与复杂度的评估指标与实际成功标准错位，可能误导遗传规划搜索方向 [符号回归指标](<https://arxiv.org/abs/2612.00395>)。两篇合起来说明，自动算法设计的“提升”可能部分来自评估口径。

系统层面的审计同样具体。一篇对 62 个多 LoRA 服务系统论文的实证研究发现，27 篇中“vLLM”基线至少指五种配置，增益从百分之几到 57.9 倍不可排序，仅 24/62 系统工件可查 [多 LoRA 评估审计](<https://arxiv.org/abs/2611.35270v1>)。对做[低秩适配 LoRA](<https://arxiv.org/abs/2106.09685>) 部署的读者，这意味着跨论文比较吞吐数字前应先确认基线配置。另一项工作则给出正面案例：Prelude 9B 以 Apache 2.0 开放基础模型、中间检查点、训练数据、配置与日志，公开的是完整训练链路而非仅权重 [Prelude 9B](<https://openeurollm.eu/blog/prelude-announcement>)。

方法学上还有一条可直接借鉴的提醒：提示词优化论文 ReAPO 报告，多次运行的置信区间显示单次评估容易因 LLM 方差误导结论 [ReAPO](<https://arxiv.org/abs/2611.36061v1>)。做小样本对照时，重复运行并报告区间比单次分数更可靠。

## 后量子迁移：从论文争议到浏览器与协议默认值

Anthropic 的四篇格密码论文本周持续发酵。其核心主张是一种量子算法在理论上能更快求解 ML-KEM 与 ML-DSA 依赖的部分格问题，但只在密钥长度远超实际部署规模时成立，现实密钥长度下仍比现有方法慢得多，Anthropic 称未能扩展成现实攻击 [格密码论文](<https://cirg.org/statements/1/>)。密码事件审查组 CIRG 的初步评估认为，该研究未改进对主流格密码系统的经典攻击，也未改进对非结构化格的量子攻击，反而加强了非结构化格的理论基础，并建议标准化更多不同设计的公钥方案 [CIRG 评估](<https://cirg.org/statements/1/?dedupe>)。

工程侧的动作更值得读者留意。Chrome 安全团队宣布自 2027 年 3 月 15 日起停止信任使用 ECDSA P-256 密钥的 CA，证书链位于这类 CA 下的网站须更换证书 [Chrome 策略](<https://blog.google/security/keeping-https-connections-safe-in-chrome/>)。同日 Mozilla 表示，在无法使用混合后量子方案时优先 P-384 而非 P-256。OpenSSH 的一项代码提交把默认生成的密钥类型切换为 ECDSA NISTP384，已有密钥不会被自动替换 [OpenSSH 默认值](<https://github.com/openssh/openssh-portable/commit/5b63da24d393ec5f08ec4371e09b692fc86587a8>)。Tailscale v1.106 为基于 WireGuard 的网状 VPN 引入后量子密钥交换，但认证仍依赖曲线，整个握手尚未实现后量子安全 [Tailscale](<https://tailscale.com/blog/pqc-key-exchange>)。

这些变化对读者的实际影响是：如果维护站点或 SSH 服务，需要清点证书与密钥算法，并确认客户端与硬件密钥是否支持 P-384 及混合方案。NSA 的迁移建议是规划信号，而非已发生的算法破解事件 [NSA 建议](<https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/>)。

## GitHub 项目：Agent 技能封装与本地推理两条线

本周热门仓库的主线是给编码 Agent 装技能，但值得入选的是那些有明确设计取舍、能改善研究或开发工作流的项目。Chrome DevTools 官方 MCP 服务器让编码 Agent 直接控制真实 Chrome，做性能追踪、网络与控制台调试，并复用 DevTools 前端的 trace 解析逻辑，而不是另写一套粗糙指标 [chrome-devtools-mcp](<https://github.com/ChromeDevTools/chrome-devtools-mcp>)。对做前端或网页数据采集的读者，这比让 Agent 猜页面结构更可靠。

本地推理侧，llama.cpp 发布 v1.0.0 并冻结 libllama 的 C API，把散落的示例统一成 llama cli 与 llama serve 两个命令，下游绑定不必再跟着 master 频繁改动 [llama.cpp](<https://github.com/ggml-org/llama.cpp>)。oMLX 面向 Apple Silicon，把 KV 缓存当持久化数据管理，内存不够就下沉到 SSD，解决 Mac 统一内存装不下长上下文的问题 [oMLX](<https://github.com/jundot/omlx>)。两者都指向同一趋势：本地跑模型的瓶颈正从算力转向缓存与内存管理。

科研工具方面，Datasette 1.0a45 新增跨表页和行页的多对多关系展示与编辑，配合 [SQLite FTS5](<https://www.sqlite.org/fts5.html>) 与 Datasette Agent，可以在本地对小型数据集做可查询的分析 [Datasette](<https://simonwillison.net/2026/Dec/1/datasette/>)。这类工具适合文献元数据或实验记录的小规模整理，但仍是 alpha 版本，不宜用于关键流程。
