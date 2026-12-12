---
title: 双模型协作与四层解耦：把 AI 跨端联调拉回可控闭环
date: 2026-12-06
tags:
  - blog
  - ai-engineering
  - architecture
categories: tech
excerpt: 复盘 MarkSail 桌面端与移动端联调实践：用 Codex 与 Gemini 按阶段分工、Service-IPC-Store-UI 四层解耦及显式规则集收口 AI 工程失控。
---

## AI 跨端联调为什么容易改乱：边界模糊与上下文污染

本周主要在两条线上推进：一边在 [MarkSail](https://github.com/int2t05/MarkSail)（基于 [Tauri](https://tauri.app/) 的跨平台阅读浏览器）桌面端与移动端联调中打磨多模型工程协作闭环，一边系统搭建了[计算智能](http://www.scholarpedia.org/article/Computational_intelligence)与[最优化问题](https://mathworld.wolfram.com/GlobalOptimization.html)知识框架（涵盖 [NP 难](https://mathworld.wolfram.com/NP-HardProblem.html)/[NP 完全](https://mathworld.wolfram.com/NP-CompleteProblem.html)、[模拟退火](https://oi-wiki.org/misc/simulated-annealing/)与 [Metropolis 准则](https://mathworld.wolfram.com/MetropolisAlgorithm.html)、[0-1 背包问题](https://mathworld.wolfram.com/KnapsackProblem.html)及[禁忌搜索](https://www.geeksforgeeks.org/dsa/what-is-tabu-search/)），顺带完成了坚果云 [WebDAV](https://developer.mozilla.org/en-US/docs/Glossary/WebDAV) 与 [GitHub](https://docs.github.com/) 知识库同步对比，以及 Android APK 上架五步链路梳理。

在 MarkSail 的实际联调里，最先暴露的问题不是模型写不出代码，而是**单一模型通吃前后端联调时极易失控**：

- **前后端字段错位**：没先对齐数据结构就让模型直接改界面和接口，改完一端破坏另一端。
- **业务与传输耦合**：业务逻辑散落在前端组件和进程通信胶水代码里，一处报错很难快速定位根因。
- **长会话上下文漂移**：多轮修改后对话历史塞满过时假设，模型开始反复改回旧 Bug，界面样式也在口头微调中逐渐跑偏。

这些现象的本质是同一个问题：**工程边界与约束只留在脑子和零散对话里，没有落成模型可直接遵守的结构化契约。**

## 按阶段接力的双模型分工与四层解耦

解决失控的第一步，是承认不同模型的擅长区间不同，并用清晰的分层架构把改动半径锁死。

```mermaid
flowchart LR
    A["Gemini 原型与 UI 设计"] --> B["加载 refactoring-ui-skill<br/>统一细化界面"]
    B --> C["对齐前后端字段<br/>Service -> IPC -> Store -> UI"]
    C --> D["人工操作 GUI 复现<br/>分条分点给出反馈"]
    D --> E["Codex 审计前后端修复<br/>再跑测试收口"]
```

具体分工与架构纪律如下表所示：

| 环节 | 负责角色 | 核心纪律 |
|---|---|---|
| 原型与前端设计 | Gemini | 先拉出可交互原型与界面结构，不在骨架未稳时陷入局部像素微调 |
| UI 统一细化 | Gemini + 规则集 | 加载 [edisonmbli/refactoring-ui-skill](https://github.com/edisonmbli/refactoring-ui-skill)（源自 [Refactoring UI](https://www.refactoringui.com/) 的 151 条规则与 [Tailwind CSS](https://tailwindcss.com/) 映射），整轮纯净迭代 |
| 架构与后端处理 | Codex | 聚焦后端逻辑与工程稳定性，不让 GPT 类模型直接硬做前后端跨层联调 |
| 代码审计与验证 | Codex | 严格执行“先全量审计代码并修复问题，再运行测试验证”的顺序 |

在代码结构上，将业务逻辑彻底从传输层剥离，落到四层单向链路 `Service → IPC → Store → UI`：

- **`Service`**：承载核心业务规则与数据处理，不感知具体窗口或界面框架。
- **`IPC`**：即 [Inter-Process Communication](https://v2.tauri.app/concept/inter-process-communication/)（进程间通信），在 Tauri 中仅充当 Rust 后端与 WebView 前端之间的数据传输边界，不夹带业务判断。
- **`Store`**：管理前端状态与前后端约定好的字段模型，联调前先锁定这一层的字段定义。
- **`UI`**：只做视图渲染与交互触发，确保报错日志能迅速反推到具体层级。

## 显式约束与人工 GUI 反馈闭环

架构划清之后，日常迭代还需要两项机制防止“越改越脏”：

1. **人工 GUI 分点反馈闭环**：跨端客户端的真实体验无法只靠单元测试覆盖。每轮 AI 修改完成后，由人直接操作客户端图形界面（GUI）复现路径，把问题和改进建议**分条分点**写清楚再交回模型，避免笼统的“感觉不太对”。
2. **规则文件沉淀与干净切会话**：当长会话开始出现上下文混乱时，不再在原对话里硬掰，而是把已验证的开发原则、设计约束和排查经验提炼进 `AGENT.md`，随后开启全新会话加载精简上下文继续推进。同样，把 UI 审美转成 `refactoring-ui-skill` 这类可执行规则集后，界面统一细化的稳定性明显高于口头描述。

这套闭环落地后，MarkSail 桌面端与移动端联调逐步进入可预测节奏：原型产出快、样式收敛稳、前后端审计与测试顺序清晰，报错日志的可调试性也成为每轮审计的固定检查项。

## 参考资料

- [Tauri 2.0 Inter-Process Communication 官方文档](https://v2.tauri.app/concept/inter-process-communication/)：说明桌面与移动端 Tauri 应用中 IPC 通信边界的设计方式。
- [edisonmbli/refactoring-ui-skill](https://github.com/edisonmbli/refactoring-ui-skill)：基于 Refactoring UI 提炼的 Web UI 规则集与 Tailwind 映射参考。
- [Refactoring UI 官网](https://www.refactoringui.com/)：前端视觉层级、间距与配色设计原则的原始出处。
- [IETF RFC 4918 - WebDAV](https://datatracker.ietf.org/doc/html/rfc4918)：本周对比知识库同步方案时涉及的 WebDAV 协议标准。
- [OI Wiki - 模拟退火](https://oi-wiki.org/misc/simulated-annealing/)：本周同步梳理的计算智能单点搜索算法与 Metropolis 准则参考。
