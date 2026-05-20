# 二途序

基于 [Hexo](https://hexo.io/) 8.x 构建的个人技术博客，自定义 landscape 主题。纯静态，零前端框架。

## 快速开始

```bash
npm install
npx hexo server
```

访问 `http://localhost:4000`。生产构建：`npx hexo generate`，输出到 `public/`。

## 写文章

```bash
npx hexo new post "文章标题"
# 编辑 source/_posts/文章标题.md
```

### Frontmatter

```yaml
---
title: 文章标题
date: 2026-05-19
tags:
  - tech
  - design
categories: tech
excerpt: 文章摘要，显示在首页卡片。
sticky: true   # 置顶（可选）
---
```

### 图片

使用图床 URL，不放入项目仓库：

```markdown
![](https://your-image-host/example.jpg)
```

## 自定义主题

主题位于 `themes/landscape/`，基于 Hexo 默认 landscape 深度定制。

### 配置

| 文件 | 说明 |
|------|------|
| `_config.yml` | Hexo 站点配置（标题、URL、插件） |
| `_config.landscape.yml` | 主题覆盖配置（菜单、作者、社交链接） |

### 作者信息

编辑 `_config.landscape.yml`：

```yaml
author:
  name: 你的名字
  avatar: https://your-image-host/avatar.jpg
  bio: 一句话简介

social:
  GitHub: https://github.com/your-username
  Email: mailto:your@email.com
```

### 项目结构

```
├── source/
│   ├── _posts/              # Markdown 文章
│   ├── about/index.md       # 关于页面
│   ├── tags/index.md        # 标签入口
│   └── 404.html             # 独立 404 页面
├── themes/landscape/
│   ├── layout/
│   │   ├── layout.ejs       #   基础 HTML（SEO meta、快捷键面板）
│   │   ├── index.ejs        #   首页（作者卡片 + 搜索 + 文章列表）
│   │   ├── post.ejs         #   文章页（三列布局 + TOC + 相关文章）
│   │   ├── tag.ejs          #   标签云 + 标签文章列表
│   │   ├── archive.ejs      #   归档页（年/月分组）
│   │   └── page.ejs         #   通用静态页面
│   └── source/
│       ├── css/
│       │   ├── variables.css    # 设计令牌（靛蓝色板、字体、间距）
│       │   ├── base.css         # 基础样式 + 所有页面组件样式
│       │   ├── header.css       # 导航栏 + 主题切换
│       │   ├── post-list.css    # 文章卡片
│       │   ├── post-detail.css  # 文章排版 + 代码块 + 表格
│       │   └── about.css        # 关于页面
│       └── js/
│           └── main.js          # 所有交互逻辑（< 6KB）
├── _config.yml
├── _config.landscape.yml
└── package.json
```

### 插件

| 插件 | 用途 |
|------|------|
| `hexo-generator-feed` | `/atom.xml` RSS feed |
| `hexo-generator-sitemap` | `/sitemap.xml` |
| `hexo-filter-copywriting` | 中英文空格 + 标点规范化 |
| `hexo-filter-nofollow` | 外链 `rel="nofollow noreferrer"` |

## 特性

- **RSS 订阅** — `/atom.xml`，支持任意 RSS 阅读器
- **靛蓝色板** — 石板冷灰底色 + 靛蓝点缀，浅色/深色模式
- **三列文章布局** — 左相关文章 / 中正文 / 右 TOC 大纲，宽屏自适应
- **TOC 高亮** — IntersectionObserver 跟踪当前阅读位置
- **相关文章** — 标签交集计分排序
- **作者卡片** — 头像 + 简介 + 社交链接，数据驱动
- **搜索** — 实时过滤文章卡片，200ms 防抖
- **阅读进度条** — 页面顶部 2px 色条
- **代码复制** — 代码块右上角一键复制
- **键盘导航** — `j`/`k` 浏览文章，`/` 搜索，`?` 快捷键面板
- **移动端** — 浮动面板、横滚导航、44px 触摸目标
- **SEO** — Open Graph、Twitter Card、canonical URL
- **纯静态** — 零前端框架，JS < 6KB
- **无障碍** — 语义 HTML、prefers-reduced-motion、键盘可操作

## RSS 订阅

博客提供 Atom feed，URL 为 `https://你的域名/atom.xml`。**Hexo 生成时会自动包含全部文章**（最新 20 篇，可在 `_config.yml` 的 `feed.limit` 调整）。

### 阅读器订阅

将 `/atom.xml` 链接粘贴到任意 RSS 阅读器即可订阅：

- **在线**: [Feedly](https://feedly.com)、[Inoreader](https://www.inoreader.com)、[Miniflux](https://miniflux.app)
- **macOS/iOS**: [Reeder](https://reederapp.com)、[NetNewsWire](https://netnewswire.com)
- **Android**: [Read You](https://github.com/Ashinch/ReadYou)、[Feeder](https://feeder.co)

### 发现 RSS 链接

博客 `<head>` 不含 `<link rel="alternate" type="application/atom+xml">` 自动发现标签，但主页个人信息区已放置 RSS 链接，RSS 阅读器直接输入博客域名即可自动发现 `/atom.xml`。

### 配置

```yaml
# _config.yml
feed:
  type: atom
  path: /atom.xml
  limit: 20
```

## 部署

本博客部署在 Vercel。推送 `main` 分支自动触发部署。

```bash
git add .
git commit -m "描述变更"
git push
```

## 设计文档

- [PRDv2](docs/PRDv2.md) — 产品需求规格
- [PLANv2](docs/PLANv2.md) — 实施计划（M1–M3）
- [RESEARCH](docs/RESEARCH.md) — 技术调研

## 性能目标

| 指标 | 目标 | 现状 |
|------|------|------|
| JS 大小 | < 6KB | 6.0KB |
| CSS 大小 | < 20KB | 18.9KB (base.css) |
| 运行时依赖 | 0 | 0 |
| 插件数量 | 4 | 4 |
