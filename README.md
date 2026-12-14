# 二途序

基于 [Hexo](https://hexo.io/) 8.x 构建的个人技术博客，自定义 landscape 主题。纯静态，零前端框架。

## 快速开始

```bash
npm ci
npm run server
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
---
```

### 分类

| slug | 名称 | 收录 |
|------|------|------|
| `ai` | AI 工程 | 智能体、提示词、RAG、模型接入与训练的落地实践 |
| `tech` | 工程实践 | 架构、调试、测试、文档、安全、硬件等通用工程经验 |
| `research` | 科研训练 | 读文献、做研究、学术工具与科研工作流 |
| `life` | 生活 | 理财、旅行、订阅等非技术记录 |
| `weekly` | 周报 | 每周汇总：早期 AI 新闻、GitHub 趋势，以及现行的科技与科研周报 |
| `monthly` | 月报 | 每月方法论沉淀 |

slug 用英文短词，改显示名不改地址。显示名与顺序在 `scripts/taxonomy-name.js` 登记；`node --test` 会检查每篇文章的分类是否已登记。

### 图片

使用图床 URL，不放入项目仓库：

```markdown
![](https://your-image-host/example.jpg)
```

### 高级语法

```markdown
<!-- Mermaid 图表：自动渲染，支持拖拽/缩放/全屏 -->
```mermaid
flowchart TD
    A[开始] --> B{判断}
    B -->|是| C[处理]
    B -->|否| D[跳过]
```
<!-- 数学公式：行内与块级 -->
行内公式 $E = mc^2$，块级公式：
$$ \int_0^1 x^2 dx = \frac{1}{3} $$
<!-- 告警块 -->
> [!NOTE] 普通提示
> [!WARNING] 注意警告
<!-- 任务列表 -->
- [x] 已完成
- [ ] 待办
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
│   ├── about/index.md       # 博客介绍与阅读入口
│   ├── categories/index.md  # 分类入口
│   ├── weekly/index.md      # 周报归档入口
│   ├── tags/index.md        # 标签入口
│   └── not-found.md         # 渲染为 /404.html，共用导航和搜索
├── themes/landscape/
│   ├── layout/
│   │   ├── layout.ejs       #   基础 HTML（SEO meta、页首、页脚、快捷键面板）
│   │   ├── index.ejs        #   首页（作者名片 + 文章流 + 信息源与周报）
│   │   ├── post.ejs         #   文章页（三列布局 + 相关文章 + 目录）
│   │   ├── tag.ejs          #   标签入口与标签文章
│   │   ├── category.ejs     #   分类入口与分类文章
│   │   ├── archive.ejs      #   归档页（年/月分组）
│   │   ├── weekly.ejs       #   周报归档
│   │   ├── sources.ejs      #   信息源索引
│   │   ├── page.ejs         #   通用静态页面
│   │   └── _partial/        #   分页与分类/标签列表片段
│   └── source/
│       ├── css/
│       │   ├── variables.css    # 设计令牌（墨与朱色板、字体、间距）
│       │   ├── base.css         # 基础样式 + 布局骨架 + 浮层 + 页脚
│       │   ├── header.css       # 页首（站名、导航、搜索、主题切换）
│       │   ├── post-list.css    # 首页三栏、文章条目、分页、归档/分类/标签/信息源
│       │   └── post-detail.css  # 文章排版 + 代码块 + 表格 + 告警 + 图表
│       └── js/
│           ├── main.js          # 基础交互（主题/标签/TOC/进度条/复制/键盘/图片放大）
│           ├── list-core.js     # 列表过滤/分页/条目模板纯函数（node 可单测）
│           ├── list.js          # 首页列表渲染（按需，仅首页加载）
│           ├── search-core.js   # 搜索匹配纯函数（node 可单测）
│           ├── search.js        # header 全站搜索 + 下拉面板
│           ├── mermaid-viewer.js# 图表渲染 + 拖拽/缩放/全屏（按需加载）
│           └── katex-render.js  # 数学公式渲染（按需加载）
├── scripts/                     # 构建期脚本（搜索索引/内容增强/vendor 复制）
├── tests/                       # 算法与内容增强单测（node --test）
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

- **全站搜索** — header 搜索框，标题/标签/摘要多关键词 AND 匹配，命中高亮，键盘导航
- **Mermaid 图表** — 代码块自动渲染，拖拽平移、滚轮缩放（0.25x–4x）、全屏，按需加载
- **数学公式** — 行内 `$…$` 与块级 `$$…$$`，KaTeX 渲染，按需加载
- **任务列表** — `- [ ]` / `- [x]` 可点击勾选（纯前端展示）
- **告警块** — GitHub 风格 `> [!NOTE]` / `[!TIP]` / `[!WARNING]` / `[!DANGER]`
- **图片点击放大** — 全屏遮罩查看，放大后可拖拽/缩放
- **RSS 订阅** — `/atom.xml`，支持任意 RSS 阅读器
- **墨与朱配色** — 暖纸底、墨色字、朱砂点缀，衬线标题，浅色/深色模式
- **三列文章布局** — 左相关文章 / 中正文 / 右 TOC 大纲，宽屏自适应
- **TOC 高亮** — IntersectionObserver 跟踪当前阅读位置
- **相关文章** — 标签交集计分排序
- **作者卡片** — 头像 + 简介 + 社交链接，数据驱动
- **阅读进度条** — 页面顶部 2px 色条
- **代码复制** — 代码块右上角一键复制
- **键盘导航** — `j`/`k` 浏览文章，`/` 搜索，`?` 快捷键面板
- **移动端** — 浮动面板、横滚导航、44px 触摸目标
- **SEO** — Open Graph、Twitter Card、canonical URL
- **纯静态** — 零前端框架，基础 JS < 25KB，图表/公式库按需加载
- **无障碍** — 语义 HTML、prefers-reduced-motion、键盘可操作

## RSS 订阅

博客提供 Atom feed，URL 为 `https://你的域名/atom.xml`。**Hexo 生成时会自动包含全部文章**（最新 20 篇，可在 `_config.yml` 的 `feed.limit` 调整）。

### 阅读器订阅

将 `/atom.xml` 链接粘贴到任意 RSS 阅读器即可订阅：

- **在线**: [Feedly](https://feedly.com)、[Inoreader](https://www.inoreader.com)、[Miniflux](https://miniflux.app)
- **macOS/iOS**: [Reeder](https://reederapp.com)、[NetNewsWire](https://netnewswire.com)
- **Android**: [Read You](https://github.com/Ashinch/ReadYou)、[Feeder](https://feeder.co)

### 发现 RSS 链接

博客 `<head>` 含 `<link rel="alternate" type="application/atom+xml">` 自动发现标签，RSS 阅读器直接输入博客域名即可自动发现 `/atom.xml`。主页个人信息区也放置了 RSS 链接。

### 配置

```yaml
# _config.yml
feed:
  type: atom
  path: /atom.xml
  limit: 20
```

## 科技与科研周报

[周报归档](https://blog.int2t.com/weekly/)收录科技与科研周报及历期 AI、GitHub 趋势周报。GitHub Actions 每周日北京时间 10:17 读取上周日至周六的上游产出（14:47、20:23 为兜底窗口，当天已有周报则跳过），生成一篇 `source/_posts/YYYY-MM-DD-weekly-digest.md`。文件日期固定为出刊周的周日，同周补跑复用已有文章，保留人工修改；手动触发可用 `force` 覆盖重生成。

| 来源 | 读取方式 |
|---|---|
| rss-reader、Auto-Trend、Zotero arXiv Daily | 按日期读取仓库原始 Markdown。Zotero 保留每天优先排序与补充命中调度、进化计算和复现的论文 |
| StarDissect | 按报告创建日期读取公开 Markdown 导出 |
| FeedMerge | 读取按日发布的 `archive-data.json` |
| FluxSift | 从站点月份目录读取近期报告，以报告页元信息日期过滤 |
| rss-feed | 从公开仪表盘读取带日期的条目，每天每个来源最多 3 条、合计最多 24 条候选 |
| Horizon | 读取公开日报正文和原文链接 |

编辑规则维护在 [周报提示词](docs/WEEKLY_PROMPT.md)。合并重复链接后，模型按价值和证据从 AI 新闻、GitHub 热门项目、科研进展及工作流中取舍。事实链接取自上游，术语链接从已核对的词条中选取并在生成时再次请求。文章列出实际读到的来源和覆盖不足的天数。

~~~bash
npm ci
node scripts/generate-weekly-blogs.js --date 2026-11-23 --check-sources
# 配好 OPENAI_API_KEY 等环境变量后，审阅真实生成内容。
node scripts/generate-weekly-blogs.js --date 2026-11-23 --stdout
npm run build
node --test
~~~

Actions 复用仓库已有的 `OPENAI_API_KEY`、`OPENAI_BASE_URL` 和 `OPENAI_MODEL`。缺刊可从 [周报工作流](https://github.com/int2t05/blogs/actions/workflows/weekly-blog.yml)手动填入目标出刊周内的任一天。通过引用和结构校验后构建 Hexo，再测试生成的静态资源。通过后工作流只提交该期的一篇周报。

## 部署

本博客部署在 Vercel。推送 `main` 分支自动触发部署。

```bash
git add .
git commit -m "描述变更"
git push
```

## 设计文档

- [PRD](docs/PRD.md) — 产品需求规格（完整，含搜索与 MD 展示增强）
- [PLAN](docs/PLAN.md) — 实施计划（两轮里程碑全部完成）
- [TECH](docs/TECH.md) — 技术架构
- [RESEARCH](docs/RESEARCH.md) — 技术调研

## 性能目标

| 指标 | 目标 | 现状 |
|------|------|------|
| 基础 JS（可读代码，不压缩） | < 25KB | ~23KB（main + search-core + search） |
| CSS 大小 | < 50KB | ~46KB |
| 页面基础大小 | < 150KB | ✓ |
| mermaid / KaTeX | 按需加载 | 仅含图表/公式页面、进入视口才下载 |
| 运行时框架依赖 | 0 | 0 |
| 构建期 npm 插件 | 4 | 4 |
