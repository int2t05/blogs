---
title: "科技与科研周报：LLM 驱动的算法进化与后量子密码迁移"
date: 2026-12-06 10:00:00
categories: weekly
tags: [周报, AI, 科研]
slug: weekly-digest
excerpt: "本周 LLM 智能体在组合优化与算法设计上取得可复现进展，同时后量子密码迁移从建议走向工程落地。"
---

> 阅读窗口为北京时间 2026-11-30 至 2026-12-06。
>
> 本期读到 8 个来源的内容：rss-reader、Auto-Trend、Zotero arXiv Daily、Horizon、FeedMerge、rss-feed、StarDissect、FluxSift。
>
> 读取覆盖未满七天：Auto-Trend（6/7 日）、Zotero arXiv Daily（5/7 日）、Horizon（6/7 日）。

本周两条主线并行：一边是 LLM 智能体与进化搜索结合，在组合优化、基准生成和科研自动化上产出可复现结果；另一边是后量子密码迁移从机构建议变成浏览器、VPN 与签名协议的具体工程动作。以下按对读者实践的影响排序。

## LLM 与进化计算：从求解器演化到基准生成

本周多篇预印本把 LLM 当作进化算子，直接搜索算法源码而非调参。EpicCO 用岛屿模型让 LLM 智能体修改八个开源组合优化求解器的完整源码，在 11 个公开基准上全部取得新最优，车辆路径差距从 0.238% 降到 0.089%，中位成本约每问题 57 美元（作者自报，尚未同行评审）。

另一条思路是把 LLM 用于生成评测问题本身。有论文让 LLM 充当交叉与变异算子，直接进化出数学公式形式的多目标基准问题，生成的问题分别有利于 [NSGA-II](<https://en.wikipedia.org/wiki/Multi-objective_optimization>) 与 MOEA/D，说明基准设计可以按需定制。这对做 [消融实验](<https://en.wikipedia.org/wiki/Ablation_(artificial_intelligence)>) 的读者有直接价值：与其在固定基准上比较，不如先确认基准是否偏向某一类算法。

更值得复测的是评估方法学。一项筛查 330 个 LLM 自动设计优化算法的研究发现，基准中心偏置会诱发算法中心偏好并损害泛化；另一篇论文指出 [符号回归](<https://en.wikipedia.org/wiki/Symbolic_regression>) 中误差与复杂度的评估指标与实际成功标准错位，可能误导 [遗传规划](<https://en.wikipedia.org/wiki/Genetic_programming>) 的搜索方向。两篇都提示：自动算法设计的瓶颈可能不在搜索能力，而在评测口径。

工程侧也有对应进展。EvoScore 在在线二维条带装箱上把平均利用率做到 0.8472，胜过 11 个经典基线与标准 FunSearch；ReAPO 则论证简单的 ReAct 智能体循环在提示优化上可匹敌 GEPA 等进化方法，且评估 rollout 少 2 至 7 倍。对预算有限的团队，后者意味着不必先搭复杂进化框架。

来源：

- [EpicCO: Evolving Frontier Solvers for Combinatorial Optimization with LLM Agents](<https://arxiv.org/abs/2612.02477>)
- [Automatic Generation of Multi-Objective Optimization Benchmark Problems via Evolutionary Algorithms and Large Language Models](<https://arxiv.org/abs/2611.40474>)
- [研究相关：arXiv 新论文筛查 330 个 LLM 自动设计的优化算法，发现基准中心偏置会诱发算法中心偏好并损害泛化性能。](<https://arxiv.org/abs/2611.35819>)
- [研究相关：arXiv 新论文指出符号回归中误差与复杂度的评估指标与实际成功标准错位，可能误导遗传规划搜索方向。](<https://arxiv.org/abs/2612.00395>)
- [EvoScore: LLM-Guided Evolutionary Program Search for Online Two-Dimensional Strip-Packing Heuristics](<https://arxiv.org/abs/2611.35655v1>)
- [Simplicity is Enough: ReAct Agents for Prompt Optimization](<https://arxiv.org/abs/2611.36061v1>)

## 科研自动化：智能体做研究，验证仍是瓶颈

BAIR 发布的 FrontierCS 2 基准让 AI 智能体重写论文核心贡献，48 项任务中最强智能体完成 28 项。同一周，微软研究员公开指出自进化智能体尚未学会自主发现问题，缺少科研品味；另有论文用 108 次运行、832 次干预证明，周期性要求智能体挑战自身假设能提升探索广度，但改进效应在不同分层间并不一致。

Anthropic 的形式化数学项目是本周最受关注也最需谨慎的案例。其内部模型产出四篇格密码论文，385 个定理全部通过 [Lean](<https://lean-lang.org/>) 验证，但公司明确表示未发现对主流格密码系统的经典攻击改进，现实密钥长度下算法仍远慢于现有方法。密码事件审查组的初步评估也认为，这些结果反而加强了非结构化格的理论基础。

对读者而言，可迁移的经验是验证分层：脚本断言、独立审稿与形式化证明各管一段，验证器放在智能体控制之外。LAIF 框架按此思路在两个月内发布 264 项结果，覆盖 44 个领域，其中 148 项含 Lean 部分，作者自己声明未经同行评审、可能含错。这类自研究产出的可信度，取决于验证链是否独立于生成者。

来源：

- [BAIR 发布 FrontierCS 2 基准，让 AI 智能体重写论文核心贡献，最强智能体在 48 项任务中完成 28 项。](<http://bair.berkeley.edu/blog/2026/12/02/fcs2/>)
- [研究相关：微软研究员杨一帆称自进化智能体尚未学会自主发现问题，仍缺少科研品味。](<https://www.infoq.cn/article/v7090quJBfSSgYkqXKNU>)
- [Think Again: Self-challenging Interventions for Autonomous ML Research](<https://arxiv.org/abs/2612.01040>)
- [Anthropic 内部模型连发4篇论文，385个定理全部通过 Lean 验证，直指后量子密码。](<https://www.qbitai.com/2026/12/514115.html>)
- [CIRG 评估 Anthropic 格密码发现，呼吁公钥方案多样化](<https://cirg.org/statements/1/?dedupe>)
- [LAIF: Autoresearch for the Rest of Us. A Framework for Open Computational Problems, with its Results of October and November 2026](<https://arxiv.org/abs/2612.01141>)

## 后量子密码：从建议走向工程落地

美国国家安全局本周建议国家安全系统运营方立即启动向后量子密码迁移，第一步是清点密码资产、将 TLS 升级至 1.3。随后亚马逊、Anthropic、苹果、Cloudflare、谷歌、微软、OpenAI 与 Oracle 联合表态支持，但未给出各自产品的改造时间表。

工程动作已经出现。Chrome 宣布 2027 年 3 月 15 日起停止信任使用 [ECDSA](<https://en.wikipedia.org/wiki/Elliptic_Curve_Digital_Signature_Algorithm>) P-256 密钥的 CA；Cloudflare 把全面后量子化目标从 2029 年提前到 2027 年；Tailscale v1.106 为基于 [WireGuard](<https://www.wireguard.com/>) 的网状 VPN 引入后量子密钥交换，但认证仍依赖椭圆曲线，握手尚未整体抗量子。OpenSSH 则新增复合 ML-DSA 87 与 ECDSA P-384 签名支持，并把默认生成密钥类型改为 P-384。

需要区分信号与事实。NSA 公告没有提供 RSA 或 ECDSA 已被破解的技术证据，措辞是迁移与优先实施，而非立即停用。OpenAI 与 Anthropic 的联合声明称在测试未发布模型时发现互联网加密的数学弱点，但未公布算法、影响范围或验证细节，并明确不影响 NIST 后量子标准。对运维团队，可执行的动作是清点依赖、安排混合方案，并确认客户端与服务器版本兼容。

来源：

- [NSA 建议立即启动后量子密码迁移](<https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/>)
- [八家科技公司支持后量子密码迁移](<https://www.anthropic.com/news/joint-statement-post-quantum-cryptography>)
- [Chrome 计划 2027 年停止信任 ECDSA P-256 证书](<https://blog.google/security/keeping-https-connections-safe-in-chrome/>)
- [Cloudflare 计划 2027 年实现全面后量子化](<https://blog.cloudflare.com/project-quantum-leap/>)
- [Tailscale v1.106 引入后量子密钥交换](<https://tailscale.com/blog/pqc-key-exchange>)
- [OpenSSH 新增复合 ML-DSA 87 与 ECDSA p384 后量子签名支持。](<https://github.com/openssh/openssh-portable/commit/fc6f265302adcbf88c5b4273e9cc9f4e5f81ab94>)
- [Anthropic 与 OpenAI 联合声明：发现互联网加密的数学弱点](<https://www.anthropic.com/news/joint-statement-cryptography>)

## 工具与工程：本地推理与数据探索的小步改进

本地推理侧，[llama.cpp](<https://github.com/ggml-org/llama.cpp>) 发布 v1.0.0 并冻结 C API，把散落的示例统一为 `llama cli` 与 `llama serve` 两个命令，下游绑定不必再跟随主干频繁改动。Qwen4-35B-A3B 以 Apache 2.0 开放权重，总参数 35B、每 token 激活 3B，官方称量化版可在单卡运行，但未附基准与模型卡细节。

数据探索侧，[Datasette](<https://datasette.io/>) 1.0a45 新增多对多关系的展示与编辑，datasette-charts 0.5a0 加入日历热力图与箱线图，Datasette Agent 则把 AI 分析接进 [SQLite](<https://www.sqlite.org/wal.html>) 数据。对需要快速检查实验记录的研究者，这类工具降低了从表格到图表的摩擦，但仍属 alpha 阶段，不宜作为稳定依赖。

评测方法学上，一项审计 62 个多 LoRA 服务论文的研究发现，27 篇中的「[vLLM](<https://docs.vllm.ai/en/latest/>) 基线」至少指五种配置，增益从百分之几到 57.9 倍不可排序，仅 24 个系统工件可查。这提醒读者：看到推理加速数字时，先确认基线配置与工件是否公开，再决定是否复测。

来源：

- [ggml-org/llama.cpp](<https://github.com/ggml-org/llama.cpp>)
- [千问开源 Qwen4-35B-A3B 多模态 MoE 模型](<https://mp.weixin.qq.com/s/Mbuj_B5_cB-M-ZEtW_3_Ug>)
- [Datasette 1.0a45 支持多对多关系展示与编辑](<https://simonwillison.net/2026/Dec/1/datasette/>)
- [Simon Willison 发布 datasette-charts 0.5a0，为 Datasette 新增日历热力图、箱线图等三种图表类型。](<https://simonwillison.net/2026/Nov/28/datasette-charts/>)
- [Datasette Agent - an AI assistant for analyzing data in SQLite (Datasette Advent Day 5)](<https://simonwillison.net/2026/Dec/5/datasette-agent/>)
- [How Are Multi-Adapter LLM Serving Systems Evaluated? An Empirical Study of Baselines, Workloads and Artifacts in 62 Multi-LoRA Serving Papers](<https://arxiv.org/abs/2611.35270v1>)
