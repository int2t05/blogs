---
title: "科技与科研周报：Agent 技能标准化与 AI 数学证明的验证缺口"
date: 2026-11-29 10:00:00
categories: weekly
tags: [周报, AI, 科研]
slug: weekly-digest
excerpt: "本周 Agent 技能包与插件规范加速标准化，AI 辅助数学证明密集出现但验证仍待独立审阅，科研侧进化计算与 LLM 交叉方法给出可复测线索。"
---

> 阅读窗口为北京时间 2026-11-23 至 2026-11-29。
>
> 本期读到 8 个来源的内容：rss-reader、Auto-Trend、Zotero arXiv Daily、Horizon、FeedMerge、rss-feed、StarDissect、FluxSift。
>
> 读取覆盖未满七天：Zotero arXiv Daily（6/7 日）、FeedMerge（3/7 日）。

本周主线有两条：一条是 Agent 从聊天框走向可分发技能与插件，Claude Code、Cursor、MCP 相关项目密集出现；另一条是 AI 辅助数学证明集中爆发，从黎曼猜想到矩阵乘法指数，但多数结论仍停在仓库主张与机器检查层面，缺少人类可读论证与独立复现。科研侧，进化计算与大模型交叉的方法类论文提供了公开基准和可低成本复测的线索，值得优先关注。

## Agent 技能与插件走向标准化

本周 GitHub 热榜几乎被同一主题占据：把人的经验固化成可分发的技能包，装进 Claude Code、Cursor、Codex 等编码 Agent。Cursor 官方发布 [插件规范](<https://github.com/cursor/plugins>)，每个插件一个目录加 `plugin.json` 清单，把技能提示词、SaaS 连接器和画布界面打包分发，并明确承认 Agent 通过 shell 调 CLI 比走 RPC 更可靠，把幂等、dry-run、示例化 help 写进设计规范。这与 [Agent Skills 智能体技能规范](<https://agentskills.io/>) 的抢跑态势一致，谁定接口谁先占位。

具体项目上，[obra/superpowers](<https://github.com/obra/superpowers>) 给编码 Agent 装一套开发方法论：先问清需求、写规格、拆计划，再派子代理按 TDD 逐任务实现，一份技能库适配 18 种 Agent 工具，并用 SessionStart 钩子解决“技能装了但不触发”的常见失效点。[HKUDS/CLI-Anything](<https://github.com/HKUDS/CLI-Anything>) 则给 Blender、LibreOffice、CAD 这类图形软件各包一层命令行，让 Agent 直接敲命令，省掉截图与坐标推理的 token 开销。

对读者的影响是：如果你在搭 Agent 工作流，技能清单与插件清单正在成为可复用资产，但要注意这些项目的效果多为作者自述，缺少独立基准。适合先用一个小任务试装，观察触发是否稳定，再决定是否纳入日常流程。

来源：

- [GitHub Trending 日报 · 2026-11-23](<https://int2t05.github.io/auto-trend/daily/2026-11-23.html>)
- [GitHub Trending 日报 · 2026-11-28](<https://int2t05.github.io/auto-trend/daily/2026-11-28.html>)

## AI 数学证明密集出现，验证仍是瓶颈

本周 AI 辅助数学的产出速度明显快于人类阅读速度。Anthropic 关联仓库发布论文声称证明 VP ≠ VNP，并附 [Lean 形式化证明](<https://github.com/anthropics/formal-math/blob/main/vp-vnp/README.md>)，团队称已通过三条标准公理审计和独立内核 nanoda 复核，但尚无人类数学家通读，Lean 无法确认形式化陈述与所声称命题一致。另有开发者将广义黎曼猜想的 Lean 4 形式化从约 1700 万行压缩至 7.6 万行并开源 [s179]，行数口径来自社区评论，不能视为官方数据。

矩阵乘法方向同样热闹：OpenAI 发布预印本，据称证明矩阵乘法复杂度为 Θ(n^2.25) [s128]，Aaronson 博客称 AI 加速数学进展，社区则质疑证明能否在 Lean/Mathlib 中复核 [s178]。需要区分的是：预印本、仓库主张与经同行评审的结论不是一回事。

对关注 [Lean 形式化证明助手](<https://lean-lang.org/>) 的读者，本周真正可检验的问题是这些证明能否被机器逐行复核，以及其中多少来自 LLM 而非算力与形式化库。建议把“机器检查通过”与“数学成立”分开看待，前者是必要条件而非充分条件。

来源：

- [开发者将广义黎曼猜想的 Lean 4 形式化证明从约 1700 万行压缩至 7.6 万行并开源。](<https://leanprover.zulipchat.com/#narrow/channel/658556-Riemann-Hypothesis/topic/Cleaning.20up.20the.20proof/near/643702366>)
- [OpenAI 发布数学预印本，据称证明矩阵乘法复杂度为 Θ\(n^2.25\)，显著优于现有最优算法。](<https://github.com/openai/math/blob/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf>)
- [Aaronson 称 AI 加速数学进展，社区质疑证明验证](<https://scottaaronson.blog/?p=10379>)
- [Lean、Metamath 的健全性缺陷与假证明风险](<https://cr.yp.to/proofs/falseccp.html>)

## 进化计算与大模型交叉：可复测的方法线索

科研侧本周有多篇方法类论文给出公开基准与对照，适合低成本复测。Agentic Optimization 把 LLM 智能体放在优化循环之外，读取自然语言问题描述后选择并配置多目标进化算法，在四个工程基准和 SARS-CoV-2 分子对接任务上，经多重比较校正检验在 HV 与 IGD+ 上优于基线 [s129]。这直接对应 [进化计算](<https://en.wikipedia.org/wiki/Evolutionary_computation>) 与 LLM 的交叉点：LLM 做算法选择与配置，而非替代搜索本身。

调度方向，Green ACO 针对 MAX-SAT 提出能量感知蚁群优化，按每焦耳期望改进在三个算子间调度，报告四个难例平均质量 98.44%、能耗 986 焦耳对比基线 4171 至 6610 焦耳 [s68]。作业车间调度方面，LLM 辅助的 IG-DOE 框架通过多破坏算子协同演化提升流水车间求解性能 [s13]，可作为 [作业车间调度 Job Shop Scheduling](<https://developers.google.com/optimization/scheduling/job_shop>) 的方法参考。

复测建议：优先选有公开实例集与消融的条目，例如 Green ACO 使用 SAT 2024 基准集，先用小规模实例验证能耗与质量的权衡是否复现，再考虑扩展。注意这些均为预印本或作者自报结果，尚无独立复现。

来源：

- [Agentic Optimization: LLM Agents Select and Configure Algorithms for Engineering Design](<https://arxiv.org/abs/2611.31275>)
- [Green ACO: An Energy-Aware Ant Colony Optimisation for the MAX-SAT Problem with EI/J Scheduling and Thompson Sampling](<https://arxiv.org/abs/2611.28109>)
- [研究相关：研究提出LLM辅助的IG-DOE框架，通过多破坏算子协同演化提升流水车间调度求解性能。](<https://arxiv.org/abs/2606.15334>)
- [研究相关：研究者提出 Transformer 语义遗传编程 TSGP，在 24 个符号回归数据集上全面超越现有进化方法。](<https://arxiv.org/abs/2511.09416>)
- [AutoSECO: Automated Skill Evolution for Cross-Problem Combinatorial Optimization with General-Purpose LLM Agents](<https://arxiv.org/abs/2611.30139>)

## 工具与基础设施的实质变化

模型侧，OpenAI 发布 GPT-6.2 Astra，性能提升的同时 API 价格下调 20%，单任务成本接近减半 [s2]；百度开源文心 5.5 Flash Preview，280B MoE、Apache 2.0 协议，可用 vLLM 或 SGLang 部署 [s455]，但流传的基准图表未说明是否经第三方验证。智谱发布 GLM-5.4，称首个循环 Transformer，但材料未给出参数规模与独立复现结果，且需改用 Coding Plan 接入 [s49]。

本地推理侧，Nari Labs 发布 NariQ 量化方案，将 Qwen3.8-27B 压缩至 10 GB 且性能接近 BF16 [s61]，对 [模型量化](<https://huggingface.co/docs/transformers/main/quantization/overview>) 实践有直接参考价值。工具链上，[Firecrawl Local](<https://github.com/firecrawl/firecrawl>) 以 Rust 单二进制本机抓取并自动注册成 [MCP](<https://modelcontextprotocol.io/specification/2025-11-25>) server，抓不动的页面回退云端，设 `FIRECRAWL_CLOUD=off` 可彻底断云，适合对数据不出本机有要求的场景。

这些变化的共同点是降低试用门槛，但性能数字多为厂商自报。建议先用小样本对照自己的任务，再决定是否切换。

来源：

- [OpenAI 发布 GPT-6.2 Astra，性能提升的同时 API 价格下调 20%，单任务成本接近减半。](<https://www.leiphone.com/category/ai/MR1Osv9r2Rtr4V7F.html>)
- [百度开源文心 5.5 Flash Preview：280B MoE、Apache 2.0](<https://x.com/Baidu_Inc/status/2125077484442190137>)
- [GLM-5.4 发布：首个循环 Transformer 瞄准通用编程](<https://z.ai/blog/glm-5.4>)
- [Nari Labs 发布 NariQ 量化方案，将 Qwen3.8-27B 压缩至 10 GB 且性能接近 BF16 水平。](<https://huggingface.co/nari-labs/Qwen3.8-27B-NariQ-GGUF>)
