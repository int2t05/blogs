---
title: GitHub趋势周报：Agent 技能包成了新的 npm，接口和护栏一起补齐
date: 2026-11-22
tags:
  - github
  - AI Agent
  - Agent Skills
  - MCP
  - 开源
categories: github-weekly
excerpt: 这周热榜上几乎没人卷模型了，大家都在给 Agent 打包技能、定插件格式、加评测和审批。
---

这周的 GitHub 热榜有个很明显的转向。

大家不再比谁的模型强，而是在比谁能把一套做法装进 Agent 手里，让它照着干。

技能包、插件规范、评测工具、复核脚本，一周内密集上榜。下面按主题拆开看。

## 一、技能包成了新的分发单位

所谓技能包，就是一份 `SKILL.md` 加几个辅助脚本。里面写清楚"什么场景该按什么步骤做"，Agent 读完就知道怎么动手。它像当年 npm 上的包：写一次，到处装。

**[google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills)**

Google Labs 把 Stitch 的设计稿转代码能力拆成了技能包。设计稿出 React 组件，老项目也能反向导进 Stitch 统一设计系统。

它有个关键取舍：仓库本身不调设计 API，真正干活的是远端 MCP server，这里只放工作流和提示词。所以同一套文件能装进 Claude Code、Cursor、Codex。不绑客户端，这是它和 Figma Dev Mode 那条路最大的区别。

**[elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter)**

把 681 份公开的 HackerOne 报告，提炼成 83 个渗透测试技能。

亮点是它只做知识层，不做执行层。技能包里是检测思路、payload、绕过表，实际扫描还是交给 subfinder、httpx、Burp。它不自己发包，也不假装自己是扫描器。

433 条模式单独标了来源报告编号，能回查。对安全从业者来说，这比"AI 说这里有洞"靠谱得多。

**[kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill)**

42 个 FFmpeg 工具加 MCP 服务，让 Agent 在本机剪视频。素材不出本地，不要 API key。

它解决的是真问题：Agent 会瞎猜 FFmpeg 参数。这里的做法是固定流程加产物校验——剪完必须打开成片量时长、分辨率、帧率，不能只回一句"做完了"。

**[cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design)**

一句话生成图表，产物是单个 HTML 文件，SVG 内联，不带 JS 库、不引 CDN。

它把"画图品味"写成了硬约束：无阴影、固定字号层级、编辑风。LLM 画图最大的毛病是审美不稳，这里靠规则把它按住。还能给它一个网址，抓你官网的配色和字体，之后所有图沿用。

**[mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill)**

并行抓 Reddit、X、YouTube、HN、Polymarket 近 30 天内容，排序后交给 AI 写摘要。

排序不用编辑权重，用真实互动信号。最有意思的是拿 Polymarket 的下注赔率当事实性参考——用真金白银表示"大家有多信"，绕开了谁嗓门大谁有理。

**[obra/superpowers](https://github.com/obra/superpowers)**

把"先问需求 → 写规格 → 拆计划 → 子 Agent 分工实现"这套流程做成技能包。一份仓库适配十几种编码 Agent。

核心是分工：主 Agent 只做计划和审阅，写码交给子 Agent。等于在流水线里硬塞了一道 code review。这是它敢让人放手跑几小时的原因。

## 二、平台开始定标准：插件格式、技能评测、外挂层

技能包一多，问题就来了：格式谁定、质量谁验、换工具要不要重写。

**[cursor/plugins](https://github.com/cursor/plugins)**

Cursor 官方开源了插件规范：一个目录放一个 `plugin.json`，里面是技能加 CLI 封装。配套放了 40 多个插件，接 Gmail、Salesforce、Zoom 这些 SaaS。

这事的重点不是插件本身，是占位。谁定下格式，谁就是下一波的应用商店。

**[NVIDIA/SkillEvaluator](https://github.com/NVIDIA/SkillEvaluator)**

NVIDIA 做了个技能评测框架，三层流水线。

第一层静态检查加安全扫描，查提示注入和危险命令。第二层用嵌入向量算技能之间重不重复。第三层在 Docker 沙箱里跑对照实验——同一个任务，带技能跑一遍、不带跑一遍，直接给出技能的边际贡献。

第三层才是关键。行业从"能不能做"转向"到底有没有用"，这就是信号。没有 API key 也能出分，CI 里靠退出码卡 PR。

**[affaan-m/ECC](https://github.com/affaan-m/ECC)**

给编码 Agent 加一层外挂，统一管技能、记忆、安全检查，同一套配置复用到 7 种工具。

它的思路是把配置放在 harness 外面，而不是写进某一家的配置文件。换工具不用重写规则。

**[HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything)**

给只有图形界面的软件套一层带 JSON 输出的命令行，再配 `SKILL.md` 教 Agent 调用。

它刻意不走 MCP：不起常驻服务、不维护 tool schema，Agent 用现成的 shell 就能跑，报错时靠 `--help` 和退出码自己纠正。部署成本比 MCP 服务器低一截。

## 三、Agent 干活，人得能在关键节点插手

这批项目说的是同一件事：能力铺开了，验收得跟上。

**[mjmirza/app-store-compliance](https://github.com/mjmirza/app-store-compliance)**

把 117 条常见 App 拒审原因和 95 条法规截止日期做成提交前可跑的扫描脚本。

它能装进 13 种 AI 编码工具当 hook。Agent 一旦执行上传 App Store Connect 的命令，先跑扫描，命中 CRITICAL 直接阻断。

输出只有三种结论：BLOCKED、CLEAR、NOT CHECKED。不给你模糊地带。

**[zhouxiaoka/autoclip](https://github.com/zhouxiaoka/autoclip)**

开源桌面剪辑工具。贴一个视频链接，自动切成竖版短视频，配字幕、封面、文案。

视频在本机渲染，只有语音识别和大模型走云端。同时提供 GUI、CLI 和 MCP server 三个入口，Agent 也能调。替代的是 Opus Clip 这类按订阅收费的服务。

**[google-research/paper-orchestra](https://github.com/google-research/paper-orchestra)**

多智能体写论文：大纲、文献综述、分节写作、反思改写、画图，五步串成流水线。

两个细节值得看。写作模型和反思模型可以分别指定，避免同一个模型自说自话式自检。产物直接是可编译的 LaTeX，按会议模板组织，不是 Markdown。

研究代码，README 明确写了非官方支持产品。别拿去投稿。

## 四、本地、便宜、数据不出门

**[ggml-org/ggml](https://github.com/ggml-org/ggml)**

零依赖的 C 张量库，llama.cpp、Ollama 的算力底座。这周因为支持 MXFP4/NVFP4 这类 4bit 微缩放格式再次上榜。

说人话：它把量化做进 kernel 内层，边解压边算，省的是内存带宽。大模型推理本来就是带宽瓶颈，这一手让 7B 模型能塞进 8G 内存的笔记本。

运行时零内存分配，启动时一次性算好内存池。这是端侧延迟稳定的前提。

**[jingyaogong/minimind](https://github.com/jingyaogong/minimind)**

64M 小模型的完整训练链，单卡 2 小时、约 3 块钱跑完预训练到 RLHF。

不用 transformers/trl 的封装，预训练、SFT、LoRA、DPO、PPO、GRPO 全用原生 PyTorch 手写。权重命名又对齐 transformers，导出的模型能直接喂给 llama.cpp、ollama。

适合想搞懂原理的人，不适合当生产模型。

**[firecrawl/firecrawl](https://github.com/firecrawl/firecrawl)**

把网页抓成干净的 Markdown 喂给 Agent。这周新增了 Rust 单二进制本地版，一条命令注册成 MCP 服务器。

本地抓不动的页面回落到云端，结果里标 `source: firecrawl-cloud`。设 `FIRECRAWL_CLOUD=off` 就彻底不出网。数据不能出内网的团队，这条很实用。

**[n8n-io/n8n](https://github.com/n8n-io/n8n)**

可自托管的工作流自动化平台，AI 能力被做成了画布节点。Agent、Memory、Vector Store、Tool 各是一个可拖拽的方块。

工作流就是一份 JSON，能进 git 做版本管理。数据不出内网，执行次数不按任务条数计费。

## 五、老工具在换发动机

**[astral-sh/uv](https://github.com/astral-sh/uv)**

Rust 重写的 Python 包管理器，一个二进制顶掉 pip、poetry、pyenv、virtualenv。

快的原因不是并行下载，是硬链接加全局缓存——同一个包磁盘上只存一份，装进虚拟环境时直接链过去。加上一次解析出覆盖所有平台的锁文件。

它做了 pip 兼容层，老项目零改动迁移。这是它能铺开的关键取舍。

**[jquery/jquery](https://github.com/jquery/jquery)**

jQuery 4.0 正式发布，十年来第一个大版本。路线是纯减法：删掉 IE 兼容代码和一堆废弃 API，Deferred 对齐 Promise/A+，支持 ESM 和按模块裁剪。

维护老后台、WordPress 主题的团队该排期了，3.x 只接严重问题修复。

**[sveltejs/svelte](https://github.com/sveltejs/svelte)**

编译型框架，组件在构建时就编译成直接操作 DOM 的 JS，运行时不需要框架本体。Svelte 5 用 runes 重做了响应式。

**[dream-num/univer](https://github.com/dream-num/univer)**

开源 Office SDK，表格、文档、公式计算、协作都能嵌进自己产品，也能不开界面跑在服务端。这周主打"给 Agent 用的办公内核"。

## 这周到底说明了什么

先看一张分层的图。

```mermaid
flowchart TD
    Model[模型层: 闭源 API / 本地小模型]
    Interface[接口层: MCP 服务器 / CLI 封装]
    Skill[技能层: SKILL.md 说明书]
    Market[分发层: 各家插件市场]
    Gate[评测与护栏: 技能体检 / 合规扫描]
    Human[人的审批与回滚]
    Model --> Interface
    Interface --> Skill
    Skill --> Market
    Skill --> Gate
    Gate --> Human
```

三件事值得记住。

**第一，竞争点从模型移到了接口和分发。** Cursor 开插件市场、Google 把 Stitch 做成技能、Anthropic 推 Skills 格式，都是在抢同一件事：Agent 装谁家的零件。

**第二，评测和护栏开始出现。** NVIDIA 做技能评测是个明确信号。技能包没有准入门槛的阶段快结束了，接下来要回答"这个技能到底提升多少成功率"。

**第三，本地化和成本成了硬指标。** ggml 的 4bit、minimind 的三块钱、firecrawl 的本地版、n8n 的自托管，指向同一个需求：能力可以租，数据和账不能。

如果你这周只做一件事，建议挑一个自己最熟的重复劳动，写成一份 `SKILL.md`。不用等标准定完，先跑起来。