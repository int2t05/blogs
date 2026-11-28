# PRD — 产品需求规格

> 合并自 PRDv2（视觉翻新 + 阅读体验基线）与 PRDv3（全站搜索 + MD 展示增强），反映当前状态。
> 2026-08-05

---

## 1. 产品概述

基于 Hexo 8.x 的个人技术博客。自定义 landscape 主题，历经两轮改造：v2 完成视觉翻新与阅读体验（三列布局、TOC、相关文章、交互增强），v3 完成全站搜索与 MD 展示功能全面化（Mermaid 图表、数学公式、图片放大、任务列表、告警块）。

**核心原则：**
- 纯静态，零前端框架
- 所有交互功能手写原生 JS；第三方库（mermaid/katex）仅按需加载，不计入首屏
- 算法与构建期转换逻辑为纯函数，node 可单测（不开浏览器）
- 本地写 Markdown，push 触发 Vercel 自动部署

---

## 2. 设计系统

### 2.1 配色方案 —「石板 + 靛蓝」

偏蓝的冷灰底色，靛蓝点缀。气质：克制、理性、工具感。

#### 浅色模式

| 令牌 | 色值 | 用途 |
|------|------|------|
| `--color-canvas` | `#f4f5f7` | 页面背景 |
| `--color-surface-card` | `#eaecf0` | 卡片/代码块背景 |
| `--color-primary` | `#5b7ab8` | 链接、按钮、强调色 |
| `--color-primary-rgb` | `91, 122, 184` | rgba() 引用 |
| `--color-ink` | `#1a1c20` | 标题、高对比文字 |
| `--color-body` | `#454952` | 正文 |
| `--color-muted` | `#727784` | 辅助文字、页脚 |
| `--color-hairline` | `#dfe1e6` | 分割线、边框 |

#### 深色模式

| 令牌 | 色值 |
|------|------|
| `--color-canvas` | `#181a1f` |
| `--color-surface-card` | `#22242b` |
| `--color-primary` | `#7d9ad4` |
| `--color-primary-rgb` | `125, 154, 212` |
| `--color-ink` | `#eceef2` |
| `--color-body` | `#b0b3bc` |
| `--color-muted` | `#858994` |
| `--color-hairline` | `#2c2e36` |

全部色值集中于 `variables.css`（唯一真相来源），其他 CSS 文件不写死色值。

### 2.2 字体

```css
--font-display: "Tiempos Headline", "Cormorant Garamond", "EB Garamond", Garamond, serif;
--font-body:    Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--font-code:    "JetBrains Mono", "Fira Code", Consolas, monospace;
```

### 2.3 排版与间距

| 令牌 | 值 | 说明 |
|------|-----|------|
| `--content-max-width` | `720px` | 正文列宽 |
| `--list-max-width` | `960px` | 列表页（主页）列宽 |
| `--text-h1` ~ `--text-h3` | `36px` ~ `22px` | 标题层级 |
| `--text-body` | `16px` | 正文 |
| `--spacing-xs` ~ `--spacing-2xl` | `4px` ~ `48px` | 4px 基准间距体系 |
| `--leading-body` | `1.6` | 正文行高 |

---

## 3. 页面需求

### 3.1 主页 (`/`)

- 作者卡片：头像 + 作者名 + 简介 + 社交链接，数据来自 `_config.landscape.yml`
- 单列紧凑卡片列表（标题/日期+标签同行/2 行摘要截断），`max-width 960px`（`--list-max-width`，列表页专属；正文阅读宽度仍 720px）
- 顶部标签筛选栏：点击过滤文章，**过滤先于分页在数据层发生**（复用 `search.json`，`list-core.js` 纯函数）；状态写入 URL `?tag=&page=`；标签栏限 top 12（按文章数降序），长尾标签仍见诸卡片 meta 与 `/tags/` 页
- 数字分页（`‹ 1 2 … 7 ›`）：无刷新切换，`pushState`/`popstate` 管理历史；无 JS 时服务端渲染首屏 + 静态 `‹ ›` 兜底
- 服务端首屏兜底：Hexo 渲染第 1 页保证 SEO 与无 JS 可用，`list.js` 加载后接管
- 键盘导航：`j`/`k` 移动焦点，`Enter` 打开

### 3.2 文章页 (`/:year/:month/:day/:title/`)

宽屏（>1200px）三列布局：左 240px 相关文章 / 中 720px 正文 / 右 240px TOC；窄屏侧边栏隐藏，左上/右上浮动按钮滑出面板。

| ID | 需求 | 优先级 |
|----|------|--------|
| A1 | CSS Grid 三列布局，正文列宽 720px | P0 |
| A2 | 左侧边栏：相关文章，标签交集计分，最多 5 篇 | P0 |
| A3 | 右侧边栏：TOC 目录，h2/h3，sticky 定位 | P0 |
| A4 | TOC 当前阅读位置高亮（IntersectionObserver，`rootMargin: -80px 0px -80% 0px`） | P0 |
| A5 | 阅读位置指示器：左侧竖线标记当前段落 | P0 |
| A6 | 阅读进度条：页面顶部 2px 色条 | P1 |
| A7 | 代码块复制按钮：每 `<pre>` 右上角，1.5s ✓ 反馈 | P1 |
| A8 | 标题锚点链接：h2/h3 悬浮 `#` | P1 |
| A9 | 图片懒加载：`<img loading="lazy">` | P1 |
| A10 | 文章过期提醒：> 365 天顶部横幅 | P1 |
| A11 | 返回顶部按钮 | P1 |
| A12 | 上一篇/下一篇导航 + 文章底部标签 | — |
| A13 | 键盘导航：`j`/`k` 上一篇/下一篇；`/` 聚焦搜索，`?` 快捷键面板 | P1 |
| A14 | 移动端双面板：左相关文章 / 右 TOC 滑入，遮罩关闭 | P0 |

### 3.3 Tags 页面 (`/tags/`)

标签云（标签名 + 文章数）+ 按标签文章列表。

### 3.4 归档页面 (`/archives/`)

按年/月分组展示全部文章 + 标签过滤栏。标签栏从 `site.tags` 动态生成（非硬编码），按文章数取 top 12，过滤后隐藏空年/月标题。标签命名约定：缩写大写（`AI`/`LLM`），普通词小写（`agent`），技术概念统一英文（`open-source`/`quantization`/`semiconductor`），避免大小写与中英文混用产生重复。

### 3.5 关于页面 (`/about/`) / 404 页面

关于页为静态卡片；404 页为独立静态页（含返回首页入口与最近文章链接）。

---

## 4. 交互功能规格

### 4.1 全站搜索（header）

- **入口：** header 搜索框，所有页面可见
- **索引：** 构建期生成 `search.json`（标题/URL/日期/标签/摘要，不含全文；摘要优先 frontmatter，回退自动截取 200 字符）
- **算法：** 查询按空白/标点切词，多关键词 AND；大小写不敏感子串匹配 标题∪标签∪摘要；标题命中优先，其余日期降序；最多 8 条
- **行为：** 输入 200ms 防抖，索引首拉后内存缓存；下拉面板展示 标题+日期+标签+摘要，命中词 `<mark>` 高亮（先转义防 XSS）
- **键盘：** ↑/↓ 导航、Enter 打开、Esc 关闭；输入框聚焦时全局快捷键禁用
- **实现：** 算法为纯函数（`search-core.js`，node 可单测）；UI 为 `search.js`
- **共享数据源：** `search.json` 同时供全站搜索（§4.1）与首页列表（§3.1）使用，单一索引零冗余。

### 4.2 Mermaid 图表

- **构建期：** ```mermaid 围栏转为图表视图结构，源码保留于 `<pre>`（防 copywriting 空格规则污染中文 label）
- **加载：** 仅含图表的页面注入 `mermaid-viewer.js`；动态 import 按需下载 mermaid（分块 ESM 全套 3.6MB）；IntersectionObserver 进入视口（提前 200px）才渲染
- **交互：** 工具栏放大/缩小/复位/全屏（Fullscreen API）；滚轮缩放 0.25x–4x 以鼠标为中心；放大后拖拽平移；1x 时滚轮交还页面滚动
- **主题：** 渲染跟随明暗；切换主题后重渲染
- **容错：** 渲染失败（语法错误）还原源码展示

### 4.3 数学公式（KaTeX）

- **构建期：** 行内 `$…$` / 块级 `$$…$$` 标记（跳过代码块）
- **加载：** 仅含公式页面注入 katex css/js/字体（按需加载）
- **容错：** 渲染失败保留原文本；块级居中、行内融入正文

### 4.4 其他交互

| ID | 需求 | 实现 |
|----|------|------|
| I1 | 正文图片点击全屏查看，Esc/点击关闭，放大后可拖拽缩放 | main.js + `BlogTools.initPanzoom` |
| T1 | 任务列表 checkbox 可点击，勾选态划线（纯前端，刷新还原） | CSS `:has(input:checked)` |
| A1 | 告警块 `> [!NOTE/TIP/WARNING/DANGER]` 四色样式 | 构建期转换 |
| TB1 | 表格外包横向滚动容器，窄屏不挤压 | 构建期包裹 |

### 4.5 通用交互

- 主题切换（localStorage 记忆 + 防闪烁内联脚本）
- 代码复制按钮、TOC 高亮、阅读指示器、进度条（rAF 节流 + passive 监听）
- 键盘导航安全规则：输入框聚焦时 `j`/`k`/`/`/`?` 全部禁用

---

## 5. 工程需求

### 5.1 插件依赖

| 插件 | 用途 |
|------|------|
| `hexo-generator-feed` | RSS / Atom feed |
| `hexo-generator-sitemap` | XML sitemap |
| `hexo-filter-copywriting` | 中英文自动空格 + 标点规范（保护 pre/code 内文本） |
| `hexo-filter-nofollow` | 外链 `rel="nofollow noreferrer"` |

### 5.2 构建期脚本（scripts/）

| 脚本 | 职责 |
|------|------|
| `generate-search-index.js` | generator 输出 `search.json`（日期按站点时区格式化） |
| `enhance-markdown.js` | before_post_render 围栏→mermaid tag；after_post_render math/告警/表格标记 + hasMermaid/hasMath；纯函数可单测 |
| `vendor-assets.js` | 复制 mermaid（含 chunks/mermaid.esm.min 全套）与 katex（含字体）到 `public/js/vendor/` |
| `code-lang-badge.js` / `strip-html-wrapper.js` / `generate-weekly-blogs.js` | 语言徽章、RSS 兼容及七日科技与科研周报生成。周报归档入口为 `/weekly/`。 |

### 5.3 第三方库（按需加载，不计首屏）

| 包 | 用途 | 加载时机 |
|----|------|----------|
| `mermaid` ^11 | 图表渲染 | 含图表的页面 + 图表进入视口 |
| `katex` ^0.16 | 公式渲染 | 含公式的页面 |

### 5.4 预算

| 指标 | 目标 |
|------|------|
| 基础 JS（可读代码，不压缩） | < 25KB（main + search-core + search） |
| CSS | < 50KB |
| 基础页面 | < 150KB |
| 运行时依赖 | 0（mermaid/katex 按需，不计首屏） |
| 动画性能 | 仅 transform + opacity（panzoom 不触发布局） |
| 观察者 | IntersectionObserver 代替 scroll 轮询 |

### 5.5 SEO

`meta description`（frontmatter excerpt 回退站点描述）、Open Graph 四件套、Twitter Card、canonical URL。

---

## 6. 文件结构

```
├── source/                      # 内容（纯 Markdown）
├── themes/landscape/
│   ├── layout/                  # 6 个 EJS 模板
│   └── source/
│       ├── css/                 # variables/base/header/post-list/post-detail/about
│       └── js/
│           ├── main.js          # 基础交互 + panzoom 工具 + 图片放大 + 任务列表
│           ├── list-core.js     # 列表过滤/分页纯函数（node 可单测）
│           ├── list.js          # 首页列表渲染 + history（按需，仅首页加载）
│           ├── search-core.js   # 搜索匹配纯函数（node 可单测）
│           ├── search.js        # header 全站搜索 + 下拉面板
│           ├── mermaid-viewer.js# 图表渲染 + 拖拽/缩放/全屏（按需）
│           └── katex-render.js  # 公式渲染（按需）
├── scripts/                     # 构建期脚本（索引/增强/vendor）
├── tests/                       # 单测（node --test）
└── docs/                        # PRD/PLAN/TECH/RESEARCH + prompts
```

---

## 7. 不做（Out of Scope）

| 功能 | 原因 |
|------|------|
| 全文搜索 / 拼音搜索 / 相关性评分 | 保持索引小、算法简 |
| Mermaid 构建期预渲染 | 需无头浏览器（违逆项目约束） |
| 搜索历史 / 任务列表状态持久化 | 静态站无后端 |
| 评论系统 / PWA / 链接悬浮预览卡 | 纯静态，管理成本高 |
| 暗色多阶段 / 滚动驱动动画 | 开发成本与性能风险 |
| 阅读时间 / 社交分享 / Email 订阅 / Webmention | 不需要 |
| 繁简切换 / 多语言 | 仅简体中文 |
