---
title: 六月月报：阈值不该拍脑袋——让数据分布自己定标准
date: 2026-06-30
tags:
  - blog
  - monthly
categories: monthly
excerpt: '"正常"是数据分布的属性，不是常数：在线算原始分、离线算 P30/P70/P10 分位数，阈值随分布自适应。'
---

> 覆盖范围：6.1 / 6.8 / 6.15 / 6.22 / 6.29 五周（6.29 周为华为实习起步周）。本月工作背景一句话：支付宝支付系统从零上线、OpsMind 自建 RAG 落地、Hermes Agent 复刻、自适应置信度算法设计，月底进入华为实习。

## 本月方法地图

```mermaid
mindmap
  root((六月方法))
    学习法
      解剖加复刻
      跨平台跑出来才算
    工程流程
      Skill 驱动四阶段
      Tech Plan 只写文件名
      Mock 与真调两层测试
    安全工程
      常量时间比较
      支付三要素
      错误完整透传
    数据驱动
      分位数动态阈值
      双层规则分级
```

## 原理深读：固定阈值为什么注定失败

**是什么**：RAG 系统要判断"这个回答可信吗"。方案不是给置信分拍一个固定阈值，而是**在线算原始分、离线用历史数据分布算动态阈值**：每日基于近 7 天数据计算 P30/P70/P10 分位数，自动生成分级阈值。

**为什么成立（机理）**：阈值的本质是"什么算正常"的定义，而"正常"是数据分布的属性，不是常数。检索质量随知识库内容变化、随用户问题类型漂移——今天的 0.7 在旧分布下偏低，在新分布下偏高。固定阈值把对分布的知识硬编码成一个数，分布一变它就错。分位数阈值把"正常范围"交给分布自己定义：P30 以下的注定是少数派，天然就是"异常"的候选。阈值不需要人调，因为它就是数据本身。

配套的两个设计各有其理：

- **双层规则**：展示层用宽松标准（影响的是界面提示），决策层用严格兜底（P30 + P10 双重校验，触发转人工）。因为两类错误的代价不同——展示错了用户瞥一眼就过，转人工错了浪费人力。**阈值必须和错误代价挂钩**，一刀切是最偷懒的错法。
- **在线不归一化、离线才算分位**：原始分计算保持 O(1) 低延迟，统计活儿挪到每日离线任务。读写分离，代价各归其位。

**边界在哪**：

- 分位数需要历史数据。冷启动期没有分布可依，只能先用临时固定阈值过渡，攒够数据再切换。
- 分布突变会失真。新知识库上线、内容大改后，旧分位数描述的是旧世界——所以窗口取"近 7 天"滚动，让阈值跟着近期数据走。
- 它保证的是"与历史一致"，不保证"正确"。如果历史数据本身有系统性偏差，阈值会把偏差固化。

**业界对照**：流式场景下精确算分位数有成熟的工程方案——t-digest（Ted Dunning & Otmar Ertl 的论文，Elasticsearch 等采用）以有界内存维护高精度分位数。本月方案是它的简化手工版：数据量小，每日全量重算足够。方法同源：让统计量而非人脑承载"正常"的定义。

## 原理清单

- **解剖 + 复刻学习法**：只读代码获得静态知识，运行并修复问题获得动态理解，复刻最小版本是检验理解的唯一标准。本月用它消化 Hermes Agent。
- **Tech Plan 只写文件名**：规划阶段禁止陷入函数级细节，强制先想清模块划分。防过早优化的实用技巧。
- **自建 vs 集成的判据**：看项目生命周期与可控性要求。长期迭代的核心系统值得自建（OpsMind 的 RAG 只有三个模块：解析检索、LLM 对话、Rerank 重排序）；一次性原型用框架。没有普适答案，只有场景匹配。
- **两层测试互补不互替**：单元测试用 Mock 隔离外部依赖、验证逻辑；API 集成测试禁止 Mock、真调外部服务验证端到端。Mock 测不出依赖的契约变化，真调测不出分支覆盖——各守各的阵地。
- **时序攻击与常量时间比较**：逐字节比较、提前返回的写法会泄露"前缀匹配了多长"——攻击者据此逐字符爆破 token。所有密钥/token 比较必须用常量时间函数（Node 的 `crypto.timingSafeEqual`）。时间本身是侧信道。
- **支付 API 三要素**：认证安全（Bearer + 验签 + app_id + 金额三重校验）、状态机穷尽（`trade_status` 四态各有处置，非终态返回 success 阻止支付宝重试）、错误可诊断（SDK 错误信息完整透传——一个模糊的"失败"在线上排查时代价极高）。
- **语义拆解替代分隔符**：逗号分隔拆字段的失败是必然的——字段内容里就有逗号。本质是"结构化信息用非结构化手段处理"的固有缺陷。改为按字段出现顺序 8 路并行识别，越界内容归 `other`。
- **精确文档的价值在强制理解**：`docs/flow.md` 要求每一步写出具体函数名——写不出函数名，就说明理解还有模糊地带。格式不重要，精确性重要。
- **新环境先搞定三件事**：环境（工具链）、目标（方向对齐）、人（待确认事项）。边开发边补环境，成本最高。
- **先画链路再学组件**：用"电商 10 亿日志"案例串起 Flume → Kafka → HDFS → Spark → Hive → Flink → MySQL。组件的价值只有放进整条流水线才看得见。
- **代码重复不是罪，错误抽象才是**：不确定正确的抽象是什么时，宁愿保留重复——错误抽象一旦固化，后续所有改动都要绕弯。

## 反例与边界

- **分隔符拆解（反例）**：用逗号切分含逗号的字段，不是参数问题，是手段选错了。
- **过早兼容（反例）**：v1 未稳就设计 v2 兼容层，是过度设计。
- **分位数阈值的冷启动**：见深读边界——没有数据分布就没有动态阈值，过渡期要诚实用固定值。

## 参考资料

- [Hermes Agent](https://github.com/NousResearch/hermes-agent) — 本月解剖与复刻的对象，自进化 agent（技能创作闭环）。
- [Hermes Agent Architecture](https://hermes-agent.nousresearch.com/docs/developer-guide/architecture) — 官方架构文档：多入口共用同一核心循环、tools 自注册、SQLite 持久化。
- [GitHub Spec Kit](https://github.com/github/spec-kit) — 规范驱动开发工具包：Constitution → Specify → Plan → Tasks → Implement，现以 /speckit-converge 循环收敛收尾。
- [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) — Parallelization（任务拆分并行跑）的权威描述，对应提示词 8 路并行拆解。
- [Building RAG from Scratch (LlamaIndex)](https://developers.llamaindex.ai/python/examples/low_level/oss_ingestion_retrieval/) — 全开源栈手写 RAG 各层，"自建 vs 集成"的官方参照。
- [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) — 本地推理引擎，Qwen3 双模型部署的底层。
- [Node.js crypto.timingSafeEqual](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b) — 常量时间比较的官方 API 与"先比长度"用法。
- [支付宝异步通知验签](https://opendocs.alipay.com/open/200/106120) — 官方验签流程：剔除 sign 字段、字典序排序、RSA2 校验。
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) — "比较函数必须常量时间返回"的安全清单依据。
- [Computing extremely accurate quantiles using t-digests](https://github.com/tdunning/t-digest/blob/main/docs/t-digest-paper/histo.pdf) — 流式分位数估计的标准论文，动态阈值的算法基础。
- [Apache Flink 官方文档](https://nightlies.apache.org/flink/flink-docs-stable/) / [Apache Spark 官方文档](https://spark.apache.org/docs/latest/) — 大数据链路两个核心计算引擎的权威参考。
- [鲲鹏 BoostKit 大数据](https://www.hikunpeng.com/boostkit/big-data) — ARM/鲲鹏生态下大数据组件的官方套件页。
- [Qwen3-4B](https://huggingface.co/Qwen/Qwen3-4B) / [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) — 本月部署的对话与向量模型官方卡。
