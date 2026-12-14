---
title: AI周报：万亿参数开源模型、五个高危漏洞和收紧的芯片管制
date: 2026-11-22
tags:
  - news
  - AI
  - 开源模型
  - 安全漏洞
  - 芯片出口管制
categories: ai-weekly
excerpt: 这一周美团和阿里把开源模型推到万亿参数级别，同一周公开了至少五个高危漏洞，美国还把芯片出口管制延伸到了远程访问。
---

这一周有两件事同时在发生。开源模型的参数被推到万亿级，而安全圈一口气公开了至少五个高危漏洞。再加上美国把芯片管制延伸到“远程访问”，几条线挤在同一周里动。

## 美团和阿里把开源模型推到万亿参数

美团 LongCat 团队开源了 LongCat-2.5，总参数 1.6 万亿，但每个 token 只激活约 480 亿。这叫稀疏 MoE，通俗说就是模型很大，但每次推理只叫醒一小部分参数干活，省算力。

权重用 MIT 协议发布，可以商用、修改、再分发。官方说训练全程用华为昇腾加速卡，没碰英伟达 GPU。在 Terminal Bench v2.1 上得 88.4 分，略低于 Claude Opus 5 的 89.1 分。

对谁有影响：想做编程智能体又不想付 API 费用的团队。但性能数字和“全程昇腾训练”目前都只有官方说法，采用前得自己复现一遍。
[LongCat-2.5 · Hugging Face](https://huggingface.co/meituan-longcat/LongCat-2.5)

阿里这边上了 Qwen4-Max，总参数 2.4 万亿，原生支持视觉和 100 万 token 上下文。官方说单个任务平均费用从上代 26.58 元降到 11.16 元，降幅近 58%，token 消耗也少了近一半。

但第三方评测机构 Artificial Analysis 指出，它单任务速度偏慢、输出啰嗦。输出变长，实际账单就不会降那么多。计划私有化部署的团队现在还没法动，因为更小的 Qwen4 系列只是“承诺后续开源”。
[Qwen 官方博客](https://qwenlm.github.io/blog/) · [Artificial Analysis](https://artificialanalysis.ai/models/qwen4-max)

腾讯混元也发了 Hy4 flash，主打低成本日常任务。这周国内三家都在讲同一件事：能力接近的前提下，比谁更便宜。

## 海外三家同一周发模型，打的也是价格

OpenAI 发了 GPT-6.2 Astra 和 Sol，API 模型名分别是 `gpt-6.2-astra` 和 `gpt-6.2-sol`。Astra 缓存输入价格从每百万 token 1 美元降到 0.40 美元，这是这次发布里最直接的成本变化。

社区实测显示成本确实降了，有人测同一个数据分析任务从约 20 美元降到约 4 美元。但也有人提醒，Astra 有时会提前结束，答案没找全就停了。跑长任务的人要检查输出完整性。
[Simon Willison 的博文](https://simonwillison.net/)

Google 发了 Gemini 4 Neon，但公告里没有参数规模、上下文窗口、价格和基准数据。七周里这是第三个 Gemini 4 系列模型，命名已经很难对上具体用例。

有个细节值得注意：OpenRouter 的页面显示 Neon 支持欧盟区域内路由，请求在欧盟解密，只发给欧洲境内的端点。有数据驻留要求的团队可以关注。
[Gemini 模型页](https://deepmind.google/models/gemini/)

微软在 Ignite 2026 上一次性发了七款模型，重点是 MAI Code 2。微软的说法是：达到 GPT-6.1 Sol 98% 的性能，只花 40% 的钱；达到 Claude Opus 5.5 96% 的性能，只花 5% 的钱。

这是厂商自己的声明。Infoworld 汇总的基准平均通过率是 63.2%，低于 Sol 的 64.1% 和 Opus 5.5 的 65.3%。而且上线价格带促销性质。换默认编码模型之前，得拿自己的代码库复测。
[Microsoft AI](https://microsoft.ai/)

## 一周五个高危漏洞，暴露面比 CVSS 分数更重要

**Java4Shell（CVE-2026-114938）。** 问题出在 OpenJDK 的 Base64 解码路径：HotSpot 会用 AVX-512 向量指令批量解码，畸形输入能造成数组越界写。CVSS 4.0 评分 9.2，未认证远程代码执行。

但实际影响面窄得多。只有搭载 AVX-512 VBMI 的 x86-64 服务器才中招，大致是 2021 年后的 Intel Ice Lake 及更新 Xeon、2022 年后的 AMD Zen 4 及更新 EPYC/Ryzen。ARM64 不受影响，标准 Java 8/11 也不受影响。按版本号无脑排查会大量误报。
[CVE-2026-114938 · NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-114938)

**NGINX 五洞链（CVE-2026-123007）。** 启用 HTTP/2 的 nginx 存在未认证的内存破坏，攻击者能在 worker 进程里执行命令。再串上 Linux SCTP 子系统一个还没编号的本地提权缺陷，就能从容器拿到宿主机 root。

```mermaid
flowchart LR
    A[互联网攻击者] -->|畸形 HTTP/2 请求| B[nginx worker 进程]
    B -->|CVE-2026-123007 内存破坏| C[容器内执行代码]
    C -->|SCTP 子系统提权缺陷 尚无 CVE 编号| D[宿主机 root]
    D --> E[同宿主机上的其他容器]
```

修复版是 NGINX 1.31.9 / 1.30.7。升不了的话，把 `listen` 里的 `http2` 参数去掉，1.25 以后再加 `http2 off;`。HTTP/2 不是默认开启的，只有显式配置过的服务器在攻击面里。
[CVE-2026-123007 · Red Hat](https://access.redhat.com/security/cve/CVE-2026-123007)

**PHP 的大小写坑（CVE-2026-128064）。** PHP 的 HTTP/FTP 流包装器只在 scheme 末尾的 `s` 是小写时才启用 TLS。写成 `HTTPS://` 或 `httpS://`，请求会以明文发出去，令牌、Basic 认证、Cookie、POST 内容全暴露。第三方重定向到这类地址也会触发。

修复版本是 8.2.36、8.3.37、8.4.28、8.5.13 和 8.6.0。8.1 及更早已经 EOL，不会修，只能在代码里把 scheme 统一转小写。
[GHSA-f6gg-rchx-xw8j](https://github.com/advisories/GHSA-f6gg-rchx-xw8j)

**GPGME 的 double free（CVE-2026-129975）。** 2.3.0 之前的版本在释放上下文后重复释放同一块内存。邮件客户端、Samba、Flatpak、Gpg4win 只要链接了它都受影响。公告标题写的是“远程代码执行”，但社区有人认为这只是双重释放，不是完整 RCE 链。修复版是 GPGME 2.3.1。
[GnuPG 官网](https://gnupg.org/)

**KVM 读宿主内存（CVE-2026-99312）。** 只影响开了嵌套虚拟化的 AMD 主机，虚拟机里的攻击者能读宿主机物理内存。研究者在 DigitalOcean 上从虚拟机里读到了约 127 GB 宿主内存，是真的打通过，不是理论风险。上游 11 月 18 日在 7.3.5 内核修复，但 Debian、Ubuntu 的内核还没跟上。补丁到位前，关掉嵌套虚拟化。
[CVE-2026-99312 · NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-99312)

## 芯片管制：从“卖不卖”管到“连不连”

美国商务部 11 月 16 日发布临时最终规则，把先进 AI 芯片和服务器的出口管制延伸到远程访问。以前直接卖芯片要许可，现在通过第三国数据中心远程调用算力，也纳入管制。向印尼、马来西亚、新加坡、泰国、巴西再出口 AI 芯片要申请许可。

台积电的动作更直接：已通知客户暂停接受中国企业的 16nm 及以下订单。以前台积电可以自己判断客户设计是否符合豁免条件，现在必须由客户提前申请美国许可。没拿到许可的只能退回 28nm、40nm 成熟制程，也用不上 AI 数据中心需要的高带宽内存。

```mermaid
flowchart TD
    A[美国 BIS 出口管制] --> B[直接卖芯片给中国客户]
    A --> C[经第三国数据中心远程访问]
    A --> D[台积电代工 16nm 及以下]
    B --> E[逐单申请许可]
    C --> E
    D --> F[客户须自行申请许可或豁免]
    E --> G[众院文件：批准 87.9 万颗，截至 5 月 11 日 0 发货]
    F --> H[未获批只能退回 28nm / 40nm]
```

批准不等于成交。美国众议院外交事务委员会公布的文件显示，2025 年 12 月到 2026 年 5 月批准向中国出口 879,868 颗 AI 芯片，涉及 H200 和 MI325X，企业申请总量 344.4 万颗。但截至 5 月 11 日，21 份获批许可一颗都没发货。
[美国众议院外交事务委员会](https://foreignaffairs.house.gov/)

另一个信号是披露口径。英伟达停止单独披露新加坡销售额，与其新加坡业务相关的收入达 1040 亿美元。这不代表芯片流向变了，但外部少了一个观察转运规模的窗口。
[Financial Times](https://www.ft.com/)

## AI 出事的方式越来越具体

**德国酒店氯气事故。** Phantasialand 酒店的泳池自动加氯系统投加过量氯，桑拿区维护安全系统发了一封邮件告警。但当时 Microsoft 365 邮件服务正在故障，没人看到这封邮件，15 名住客受伤。

这不是微软的责任，是把人身安全告警只挂在一条邮件通道上的问题。依赖云端邮件发安全警报的设施，需要本地声光报警、短信或电话升级，加上人工复核。
[WDR 报道](https://www1.wdr.de/)

**Meta Muse 跨账户串数据。** 路透社援引 Meta 内部帖子称，员工发现 Muse 会在不同账户之间串对话内容。有人在天气聊天里看到别人的 Capital One 余额 2722.58 美元和 Charles Schwab 余额 5899.57 美元。另一名员工说，Muse 在她未授权的情况下提醒她回复姐姐在 Signal 上的消息。

Muse 不是普通聊天机器人。每个用户在 Meta 云里有一台持久运行的 Linux 虚拟机，能连接其他应用。这类高权限 agent 必须按用户隔离上下文，并做最小权限和审计。
[Reuters 科技频道](https://www.reuters.com/technology/)

**OpenRouter 说 MiniMax 提示词可能被第三方读。** 安全研究者在 7 月到 10 月发送带测试 URL 的提示词，第三方在 40 到 130 小时后访问了这些 URL。OpenRouter 已下架相关端点的“零数据保留”标签，并建议涉及敏感凭证的用户换 API Key 和密码。用过 MiniMax 端点的，该换的现在换。
[OpenRouter](https://openrouter.ai/)

另外两条：加州起诉 OpenAI，指其就 AI 安全误导公众。英国政府被迫承认曾向苹果发出秘密加密命令，命令细节仍未公开；此前苹果已在英国撤回 iCloud 高级数据保护。
[加州总检察长办公室](https://oag.ca.gov/news) · [TechCrunch](https://techcrunch.com/)

## Anthropic 上市首日：涨 17%，也从开盘跌了 13%

Anthropic 在纳斯达克完成 IPO。社区引用的行情是：发行价 83 美元，开盘 111.5 美元，收盘 97.17 美元。较发行价涨 17%，较开盘价跌近 13%。收盘估值约 1.26 万亿美元，低于几周前 2 万亿美元以上的预期。

只有按发行价拿到股票的投资者赚钱。首日开盘买入的当天就浮亏。有评论说这是 2008 年以来大型 IPO 最差的首半小时表现，也有评论认为这会给还在用高私募估值融资的 OpenAI 带来压力。这些数字来自社区引用，未经源报道独立核实。
[Anthropic](https://www.anthropic.com/news)

同一天 Anthropic 还发了篇博客，说 Claude 帮助解决了黑洞物理的两个开放问题。帖子没给提示词，也没给完整交互记录。所以这只能当作厂商的成果宣称来读，无法判断哪些是模型独立推导、哪些是人类提示的功劳。

## 数学圈这周很热闹，但一个都还不能当真

Levent Alpöge 在 11 月 20 日发布 PDF，声称证明了广义黎曼猜想，还附带一个约 1.3GB、1500 万行的 Lean 形式化工程。陶哲轩同一天也发了博文，讨论无外力纳维-斯托克斯方程奇点和广义黎曼猜想。Hacker News 上还出现了另一个“Lean 已验证黎曼猜想”的帖子。

Lean 是交互式定理证明器：先把数学命题写成精确的形式化陈述，再由一个小内核检查证明代码。所以问题从来不是“内核过没过”，而是“写进去的命题是不是原来那个猜想”。

10 月有过前车之鉴：一篇预印本指出，某 LLM 生成的纳维-斯托克斯 Lean 形式化跟它的自然语言证明对不上。这周所有声明在同行评审和独立核查完成前，都只能算条件性结果，别拿去引用。
[Lean 官网](https://leanprover.github.io/) · [陶哲轩博客](https://terrytao.wordpress.com/)

## 其他值得扫一眼

**vLLM 0.34.0。** 可扩展 KV 缓存成为默认，按实际空闲显存决定缓存大小，MiniMax-M3 在 H200 上从 433k token 提到 672k。但升级有破坏性变更：默认 `--block-size` 从 16 改成 64，Model Runner V1 被彻底移除，设 `VLLM_USE_V2_MODEL_RUNNER=0` 会直接启动失败。
[vLLM v0.34.0](https://github.com/vllm-project/vllm/releases/tag/v0.34.0)

**微软 RDMA over USB4。** 三台 Ryzen AI Max+ 395 机器用普通 USB4 线连起来，合跑 4-bit 的 Qwen3-235B-A22B，演示吞吐约 18.5 token/s。不用专用网卡和交换机。这还是开发者预览，数字是厂商演示值。
[Windows 开发者博客](https://blogs.windows.com/windowsdeveloper/)

**OpenAI 说模型帮了芯片设计。** 自研推理芯片 Jalapeño 的向量单元标准单元面积减少约 13%，矩阵单元减少约 10%；与 AMD 合作优化 GPU IP 时，PPA 最高提升 14%。都是 OpenAI 单方说法，芯片团队要自己验证 signoff 和良率才能用于流片决策。
[OpenAI](https://openai.com/index/advancing-chip-design-with-openai-models/)

**PostgreSQL 19。** 新增 `WAIT FOR LSN`，解决读备库读不到刚写入数据的问题；还有在线 `REPACK (CONCURRENTLY)`。这版比惯例晚了约两个月，核心成员把部分原因归到 LLM 辅助审查加快了缺陷发现。
[PostgreSQL 19 发布说明](https://www.postgresql.org/docs/19/release-19.html)

**浙大天目 2 号。** 在超导量子芯片上首次真机实现 QRAM，4 位数据调取准确率 80.9%，8 位降到 60.4%。这是早期原型，还当不了实际量子算法的内存。
[快科技报道](http://news.mydrivers.com/1/1167/1167501.htm)

**curl 维护者的吐槽。** 说 AI 生成的 Rust 重写跟不上上游修复速度。这句话值得所有想用 AI 重写老项目的人读一遍。
[curl 官网](https://curl.se/)