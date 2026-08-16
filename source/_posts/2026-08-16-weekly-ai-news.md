---
title: AI周报：开源模型一周三连发，Qwen 2.4T 领跑，算力与隐私争议同步升温
date: 2026-08-16
tags:
  - news
  - AI weekly
  - 开源模型
  - 大语言模型
  - AI 算力
  - 隐私
categories: tech
excerpt: 本周阿里 Qwen 2.4T、DeepSeek V4、GLM-5.3 密集发布，开源模型下载量超 30 亿；算力基地、月球工厂与隐私监控争议同时升级。
---

开源模型这周很挤。  
阿里、DeepSeek、智谱、小红书都发了新模型。  
先看最重的 Qwen。

## 开源模型混战

```mermaid
graph TD
    A[阿里 Qwen 家族] -->|开源权重| B[Qwen3.8-2.4T]
    A --> C[Qwen 3.8 27B]
    D[DeepSeek] --> E[V4 Pro 0813]
    F[智谱 Z.ai] --> G[GLM-5.3]
    H[小红书] --> I[dots3-note]
    B & C & I --> J[Hugging Face 下载]
    E --> K[OpenRouter API]
    G --> L[Z.ai 平台]
```

**Qwen3.8-2.4T-A95B** 是阿里最大的开源模型