---
title: AI周报：黄仁勋面临罢免、Anthropic 冲刺 IPO，AI 写的应用在漏数据
date: 2026-11-15
tags:
  - news
  - nvidia
  - anthropic
  - ai-security
  - llm
  - ai-agents
categories: ai-weekly
excerpt: 英伟达董事会准备换掉 CEO，Anthropic 发完最强模型就去上市，而 AI 生成的应用这周连续曝出护照信息和私信泄露。
---

这周 AI 圈的大事集中在两家公司身上。英伟达的 CEO 可能保不住位置，Anthropic 一边发最贵的模型一边准备上市。

同时，三起数据泄露给"用 AI 快速做产品"泼了冷水。下面按主题拆开说。

## 英伟达：董事会要换人，芯片还在往中国流

先说清楚一个被标题带偏的事。11 月 8 日英伟达董事会发声明，启动独立调查——调查对象是"CEO 黄仁勋被某外国情报行动盯上"这件事，不是调查黄仁勋本人。很多标题写成了后者。[董事会声明](https://nvidianews.nvidia.com/news/statement-from-nvidia-board-of-directors)

彭博的报道把这事和黄仁勋承认的一段婚外情连起来，对方被指为中国情报人员。英伟达自己的声明里没有这些细节。Politico 和 CNBC 说，议员想就这层关系直接向黄仁勋提问。[CNBC 报道](https://www.cnbc.com/2026/11/09/nvidia-jensen-huang-congress-chinese-spy-reports.html)

到 11 月 11 日，WSJ 的标题更进一步：董事会正准备罢免黄仁勋。路透随后引述消息人士跟进同一说法。CNBC 称消息出来后股价盘后跌超 9%。[WSJ 报道](https://www.wsj.com/tech/nvidia-is-preparing-to-oust-ceo-jensen-huang)

如果属实，这是英伟达成立以来最大的管理层变动。但有个现实问题：创始人主导的科技公司多用双重股权结构，创始人的票权远高于持股比例。评论区问得很实在——董事会真能在创始人反对的情况下把人换掉吗，换掉之后谁来接这套技术路线。

另一条线更麻烦。The Information 的调查称，Alice Huang（中文报道称黄乐）借助与黄仁勋的关系，帮约 24 万颗被禁的英伟达 AI 芯片进入中国，以 H100、H200 为主，金额约 75 亿美元。交易牵涉上海世纪利通和新加坡 Megaspeed。这仍是指控，英伟达和涉事公司都还没回应。

为什么重要：芯片怎么流出去，直接决定美国出口管制的下一步。买卡的云厂商和做模型的公司都在等结果，因为一旦合规审查收紧，供货和价格都会跟着动。

```mermaid
flowchart TD
  A["11/8 董事会启动调查<br/>CEO 被外国情报行动盯上"] --> B["11/11 WSJ：董事会准备罢免黄仁勋"]
  B --> C["盘后股价跌超 9%"]
  A --> D["The Information：约 24 万颗 H100/H200 经第三方入华"]
  D --> E["国会想就出口合规直接提问"]
  C --> F["双重股权怎么投票、谁接任<br/>目前都没有答案"]
```

## Anthropic：模型登顶、成本翻倍，然后去上市

11 月 10 日 Anthropic 发了 Fable 5.2 和 Mythos 5.2。Fable 5.2 在第三方榜单 Artificial Analysis 上拿到 65 分，是目前最高，上一代 5.1 是 53 分。[OpenRouter 模型页](https://openrouter.ai/anthropic/claude-fable-5.2)

但榜单上另一组数字更受关注：单价降了，每任务成本却是上一版的两倍左右。原因是模型"想得更多"——输出 token 从约 11.8 万（4.6 万回答 + 7.1 万推理）涨到约 27.4 万（8.1 万回答 + 19.2 万推理）。

token 是模型读写文字的最小计费单位，一个汉字大致一到两个 token。推理 token 是模型回答前自己"打草稿"的部分，同样收钱。

对按任务编预算的团队，这意味着同样的活账单翻倍。有用户说，让它审查一个项目，半小时就把 5 小时的额度用完了。也有人晒出正面结果：在 60 万行 Fortran 代码库上把某项材料计算提速 36 倍。

然后是上市。11 月 13 日 Anthropic 公布 IPO 计划，代码 ANT，上纳斯达克。评论者转述的招股材料显示：发行价区间 70–78 美元，含 260 亿美元私募配售在内的总规模 853 亿美元，按 74 美元算隐含市值约 9680 亿美元。[IPO 相关报道](https://www.reuters.com/technology/anthropic-ipo-nasdaq-ant-2026-11-13/)

同一份转述里还有两个数字值得盯：2026 年三季度营收 170 亿美元，同比涨 1127%；到 2045 年合计 9009 亿美元的算力采购承诺。后一个数字的意思是，上市后的现金流会被长期基础设施合同锁住。

这中间还有个小插曲。11 月 11 日有财经消息说 Anthropic 撤回了拟募 693 亿美元的 IPO 文件，两天后正式计划就公布了。两条消息都没有一手文件公开，看的时候留个心。

对中国开发者影响更直接的是另一条：Anthropic 把 Claude 和 API 改成白名单制，中国大陆及港澳被排除在外。

## AI 写的代码，这周连着出事

三起事故，根子是同一件事：生成代码变便宜了，配权限没变便宜。

第一起是 Fireworks。公司确认遭新一轮攻击，部分客户的账单信息、模型权重和数据集外泄，正和 Palo Alto 的 Unit 42 一起查。攻击者是从一家第三方云服务商进到开发机器的。这不是第一次，10 月就泄露过一批凭据。[事件报道](https://cybersecuritynews.com/hackers-breach-fireworks-ai/)

模型权重就是训练出来的那堆参数文件，等于公司的核心资产。有报道说部分年付几百万美元的大客户正在考虑迁走。

第二起是 Lovable。研究者发现多个用 Lovable 搭的应用因为行级安全（RLS）没配好，暴露了护照信息和超过 20 万条私信。Lovable 的安全负责人确认，根因就是 RLS 配置不足。[安全披露](https://supabase.com/blog/supabase-permission-denied-for-table-42501)

RLS 是数据库里的一条规则，决定"这一行数据谁能读"。配了它，用户只能看到自己的记录；没配，前端就能把整张表翻出来。

Supabase 从 10 月 30 日起不再自动把新表授权给匿名和登录用户，新项目的坑少了一些。但老项目不会自动修好。

第三起是 Claude Code 被曝泄露 2539 个真实凭据。加上之前高盛向银行家和交易员撤下 Claude Code，企业客户对"把编码代理放在能访问客户数据的主机上"这件事，明显在收紧。

```mermaid
flowchart LR
  A["AI 生成的应用"] --> B["数据表默认对前端开放"]
  B --> C{"RLS 策略写对了吗"}
  C -- 是 --> D["只能读到自己的行"]
  C -- 否 --> E["浏览器里直接翻整张表"]
  E --> F["护照照片、20 万条私信外泄"]
```

## 小模型打价格战，别只看单价

Meta 发了 Muse Ember，自家最小最高效的模型，主打智能体的工具调用、路由、抽取和长文档解析。短提示每百万 token 输入 0.10 美元、输出 0.50 美元。[Simon Willison 实测](https://simonwillison.net/2026/Nov/10/muse-ember/)

有个坑：输入超过 20 万 token 后涨到 0.30 / 1.50，是短提示档的三倍。做长文档解析的要注意这条线。

| 模型（短提示档） | 输入 / 百万 token | 输出 / 百万 token | 备注 |
| --- | --- | --- | --- |
| Meta Muse Ember | 0.10 美元 | 0.50 美元 | 超 20 万 token 涨到 0.30 / 1.50 |
| Claude Haiku 5.5 | 0.10 美元 | 0.50 美元 | 每任务约 0.25 美元 |
| GPT-6 Luna | 0.10 美元 | 0.50 美元 | 272k 档为 0.20 / 0.75 |

数据来自各家公布价格和 Artificial Analysis 的每任务成本估算。Muse Ember 在 xhigh 档约 0.12 美元一个任务，Haiku 5.5 得分相近却要 0.25 美元。

Google 这边，Gemini 4 Hydrogen 直接替换了 Gemini 里的 3.8 Flash 默认位，号称快 2.5 倍。用户不用选，打开就是新的。[发布报道](https://blog.google/products/gemini/gemini-4-hydrogen/)

评论主要吐槽命名："4 Hydrogen"这种元素名，看不出和 3.8 Flash 谁强谁弱。也有人指出它的价格和未打折的 3.8 Flash 一样。

同周还有 Gemini Decisions API，专门做"决策模型"。这类模型不写文章，只对几个封闭问题返回概率，比如"该调哪个工具""这单要不要拦"，还支持音频和视频输入。[API 说明](https://ai.google.dev/gemini-api/docs/decisions)

DeepSeek 则把应用层能力打包成 API：开个参数就能用深度思考搜索、文件输入、链接阅读、语音，工具调用和上下文拼接放服务端做。还开源了一个能导入历史对话的 chat-demo，可以自己部署个网页版。[DeepSeek API 文档](https://api-docs.deepseek.com/)

对独立开发者，这一周的实际变化是：做同一件事的可选供应商多了，价格差能到两三倍。按自己任务实测，比看榜单靠谱。

## 编码代理开始改基础设施

Chrome 团队拉了 Firefox、MDN、Edge 一起发 modern-web-guidance 1.0。它给编码代理塞了 200 多份 Web 平台指南，让代理优先用 `<dialog>`、`field-sizing` 这些原生能力，别再用 div 加 JavaScript 硬凑。

项目方自己测的数据：200 个任务、约 1700 条断言，代理通过率从 55% 涨到 92%。这是项目方数据，还没独立复现。[项目仓库](https://github.com/GoogleChrome/modern-web-guidance)

AWS 发了官方本地模拟器 aws-emulator，不用付费 API key 就能在本地跑测试。项目用 Rust 写，官方说头三周由一群 AI agent 提交了 29,684 次 commit。[项目仓库](https://github.com/aws/aws-emulator)

但它的安全文档写得很直白：不适用于测 IAM 策略、KMS 密钥策略、跨账户访问，而且从不会拒绝用自己密钥签名的请求。拿它当安全测试工具会出事。

GitHub 用 AI 代理把 Copilot 运行时迁到了 Rust。LinkedIn 用多智能体系统每周审 4 万个 PR。这些案例的共同点是：代理不再只写函数，开始碰构建、迁移、审查这些基础设施层面的活。

## 本周还有这些

- Rust 1.100 发布：never 类型和自定义分配器稳定，Cargo 会警告没用到的依赖，还加了"依赖冷却期"——新版本发布后先晾一段时间再用。[Rust 博客](https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/)
- .NET 11 发布：异步代码不再生成状态机，堆栈更好看。升级前检查 `(decimal)0.1` 的字符串输出，从 "0.1" 变成了 "0.1000000000000000055511151231"。
- AMD Zen 6 架构细节曝光：整数乘法单元从 3 个减到 2 个，PDEP/PEXT 吞吐从每周期 3 条降到 2 条，每 chiplet 32 个 C 核。Chips and Cheese 还专访了 AMD 的 Mike Clark。[架构分析](https://chipsandcheese.com/p/amds-zen-6-family-feeding-the-beast)
- Blender 5.3 加入原生高斯泼溅：把真实场景变成一堆带颜色和透明度的小点直接渲染，不用先转成三角网格。[发布说明](https://www.blender.org/download/releases/5-3/)
- Python 社区悼念 Tim Peters（1952–2026）。《Python 之禅》是他写的，在解释器里输入 `import this` 就能看到。[Wikipedia](https://en.wikipedia.org/wiki/Zen_of_Python)
- 微软 Outlook、Teams、Copilot 全球宕机超过 12 小时，台湾有金融机构改回传真确认交易。这是 Microsoft 365 今年第二次中断。
- Outlook.com 从 11 月 5 日起拒收没有 DMARC 记录的域名发来的邮件，而且是静默拒收。DMARC 就是 DNS 里一条 TXT 记录，用来告诉收件方"这封信确实是我发的"。自建邮件服务器的人先去补一条。[MailRoute 报告](https://mailroute.net/blog/outlook-com-rejecting-domains-without-dmarc/)
- PyPI 改版项目页，把 provenance 标记放到显眼位置。有这个标记，说明包是从可信发布流程出来的。[PyPI 博客](https://blog.pypi.org/)
- 意大利隐私监管机构罚 Meta 8.05 亿欧元。原因是 Facebook Android 应用的相册推荐默认开启，读了约 2000 万用户的照片和元数据，要求 60 天内改成默认关闭。[Garante Privacy](https://www.garanteprivacy.it/)
- 星舰第 15 次试飞，飞船首次被发射塔机械臂直接捕获。助推器没回塔，改在墨西哥湾溅落。两级同时回收还没实现。

下周看两件具体的事：英伟达董事会到底动不动手，Anthropic 的招股书能不能如期公开。