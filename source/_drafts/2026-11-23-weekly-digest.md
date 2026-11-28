---
title: "科技与科研周报：开放模型接入、智能体技能评测与调度实验"
date: 2026-11-23 10:00:00
categories: tech
tags: [周报, AI, 科研]
slug: weekly-digest
excerpt: "本周关注科研模型接入、三个 GitHub 项目，以及用预算对齐和独立检查提高实验可信度的方法。"
---

> 阅读窗口为北京时间 2026-11-16 至 2026-11-22。
>
> 本期读到 6 个来源的内容：rss-reader、Auto-Trend、Zotero arXiv Daily、Horizon、rss-feed、FluxSift。
>
> 读取覆盖未满七天：Zotero arXiv Daily（6/7 日）、FeedMerge（0/7 日）。StarDissect 在窗口内无可选条目。

本周可以先看 NVIDIA 的技能评测框架和 PACE 的实验设计。前者把「加一个技能有没有用」变成可测问题，后者说明为什么要给对照组相同的预算。两种做法也适用于 AI 辅助编程和科研。

## AI 新闻

OpenAI 宣布扩大学术研究者计划，新一轮计划提供 5 万份资助，每份可覆盖获批研究者及最多两位协作者的 ChatGPT Plus。公告中的 20 万人是整个计划的覆盖上限。资格和申请方式见[官方公告](https://openai.com/index/expanding-chatgpt-for-academic-researchers/)。

[Hugging Face 与 OpenRouter 的合作](https://huggingface.co/blog/openrouter)为开放权重模型增加了托管推理入口。在同一套脚本里比较不同模型时，可以先用托管 API 做小样本筛选，再决定要不要在自己的机器上部署。

## GitHub 热点

[Agent Skills](https://agentskills.io/) 是把任务说明、参考材料和脚本打包、供智能体按需加载的开放格式。本周的三个项目分别覆盖技能验收、开发指导和论文初稿。

| 仓库 | 能做什么 | 试用时先观察什么 |
|---|---|---|
| [NVIDIA/SkillEvaluator](https://github.com/NVIDIA/SkillEvaluator) | 检查技能文件并评估它对智能体表现的影响 | 固定模型和任务，比较加载技能前后的通过率 |
| [GoogleChrome/modern-web-guidance-src](https://github.com/GoogleChrome/modern-web-guidance-src) | 通过 CLI 按问题取回 Web 开发指南 | 生成代码是否处理目标浏览器的兼容性 |
| [google-research/paper-orchestra](https://github.com/google-research/paper-orchestra) | 用多个智能体协作生成论文初稿 | 抽查引用是否准确、是否支撑对应论断 |

## 科研方法

[PACE 预印本](https://arxiv.org/abs/2611.17610)复核了 9 项多智能体研究。论文报告，在 123 个优于单次直接生成的配对比较里，换成允许多次采样的基线后，有 53 个比较的优势消失。自己的对照实验可共用一套输入、评分规则和推理预算，分别记录成功率与 token 消耗。

调度方向可补读窗口前发布的[智能体编写启发式求解器预印本](https://arxiv.org/abs/2611.17682)。作者在[作业车间调度](https://developers.google.com/optimization/scheduling/job_shop)实例上比较了智能体编写的求解器与商业方案，并用独立程序检查排程的可行性。适合借鉴的做法是先把可行性检查从求解器里独立出来，再比较完工时间和求解用时。
