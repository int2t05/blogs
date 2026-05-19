# Blog

基于 [Hexo](https://hexo.io/) 构建的个人博客，自定义主题，部署在 Cloudflare Pages。

## 快速开始

```bash
npm install
npx hexo server
```

访问 `http://localhost:4000`。

## 创建文章

```bash
npx hexo new post "文章标题"
# 编辑 source/_posts/文章标题.md
```

文章 Frontmatter 模板：

```yaml
---
title: 文章标题
date: 2026-05-19
tags:
  - tech
  - design
categories: tech
excerpt: 文章摘要，显示在首页卡片中。
---
```

## 项目结构

```
├── source/_posts/         # Markdown 文章
├── source/about/          # 关于页面
├── source/images/         # 本地图片
├── themes/landscape/      # 自定义主题
│   ├── layout/            # EJS 模板
│   │   ├── layout.ejs     #   基础 HTML 骨架
│   │   ├── index.ejs      #   首页（文章列表 + 标签筛选）
│   │   ├── post.ejs       #   文章详情页
│   │   └── page.ejs       #   通用静态页面
│   └── source/
│       ├── css/
│       │   ├── variables.css  # 设计令牌（颜色、字体、间距）
│       │   ├── base.css       # 基础样式 + 响应式断点
│       │   ├── header.css     # 头部导航 + 主题切换
│       │   ├── post-list.css  # 文章卡片 + 标签筛选栏
│       │   ├── post-detail.css# 文章排版 + 代码块 + 表格
│       │   └── about.css      # 关于页面样式
│       └── js/
│           └── main.js        # 主题切换 + 标签筛选（~2KB）
├── _config.yml            # Hexo 站点配置
├── _config.landscape.yml  # 主题配置（菜单、摘要长度）
└── .github/workflows/     # CI/CD
    └── deploy.yml         # 推送 main → 构建 → 部署
```

## 特性

- **纯静态** — 无 JavaScript 框架，原生 JS < 3KB
- **设计令牌** — CSS 自定义属性驱动，浅色/深色模式一键切换
- **标签筛选** — 客户端即时过滤，URL 状态保持
- **代码高亮** — highlight.js 语法着色，深色背景
- **响应式** — 320px ~ 1440px 全覆盖，适配移动端
- **无障碍** — 语义 HTML、prefers-reduced-motion 适配

## 性能目标

| 指标 | 目标 |
|------|------|
| Lighthouse Performance | ≥ 98 |
| 页面总大小（不含图片） | < 100KB |
| JS 大小 | < 5KB |
| CSS 大小 | < 15KB |
| FCP | < 1s |

## 部署

推送至 `main` 分支自动触发 GitHub Actions → Hexo 构建 → Cloudflare Pages 部署。

手动部署：

```bash
npm run build     # 生成 public/ 目录
npm run deploy    # 需要 CLOUDFLARE_API_TOKEN 环境变量
```

### 前置条件

1. GitHub 仓库 Settings → Secrets → 添加 `CLOUDFLARE_API_TOKEN`
2. Cloudflare Pages 中创建项目 `blog`

## 设计文档

- [PRD](docs/PRD.md) — 产品需求文档
- [TECH](docs/TECH.md) — 技术方案文档
- [PLAN](docs/PLAN.md) — 实施计划（M0–M6 里程碑）
