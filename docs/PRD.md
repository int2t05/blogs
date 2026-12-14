# PRD — 产品需求规格

> 合并自 PRDv2（视觉翻新 + 阅读体验基线）与 PRDv3（全站搜索 + MD 展示增强），反映当前状态。
> 2026-08-05
>
> 2026-12-14 视觉重塑：设计系统由「石板 + 靛蓝」改为「墨与朱」（§2），页面版式在保留信息架构的前提下重做（§3）。功能范围不变。

---

## 1. 产品概述

基于 Hexo 8.x 的个人技术博客。自定义 landscape 主题，历经三轮改造：v2 完成视觉翻新与阅读体验（三列布局、TOC、相关文章、交互增强），v3 完成全站搜索与 MD 展示功能全面化（Mermaid 图表、数学公式、图片放大、任务列表、告警块），v4 完成视觉重塑（见 §2、§3）。

**核心原则：**
- 纯静态，零前端框架
- 所有交互功能手写原生 JS；第三方库（mermaid/katex）仅按需加载，不计入首屏
- 算法与构建期转换逻辑为纯函数，node 可单测（不开浏览器）
- 本地写 Markdown，push 触发 Vercel 自动部署

---

## 2. 设计系统

### 2.1 配色方案 —「墨与朱」

暖纸底、墨色字、一抹朱砂。气质：克制、书卷气、编辑部感。朱砂是全站唯一强调色，只用在站名首字、当前导航、链接、进度条与少数分隔记号上；纸面不靠阴影分层，靠细线与留白。

#### 浅色模式

| 令牌 | 色值 | 用途 |
|------|------|------|
| `--color-canvas` | `#f7f5ef` | 页面背景（暖纸） |
| `--color-surface-card` | `#fffdf9` | 浮层与卡片（搜索面板、快捷键面板、告警块） |
| `--color-surface-subtle` | `#efece3` | 弱填充：代码块、输入框、悬浮底色 |
| `--color-ink` | `#1b1a17` | 标题、高对比文字 |
| `--color-body` | `#45423b` | 正文 |
| `--color-muted` | `#6f6a5f` | 辅助文字、页脚 |
| `--color-hairline` | `rgba(27,26,23,.12)` | 分割线、边框 |
| `--color-primary` | `#b23a22` | 朱砂：链接、当前项、强调 |

#### 深色模式

| 令牌 | 色值 |
|------|------|
| `--color-canvas` | `#141311` |
| `--color-surface-card` | `#1c1b18` |
| `--color-surface-subtle` | `#262420` |
| `--color-ink` | `#ece8df` |
| `--color-body` | `#bdb8ab` |
| `--color-muted` | `#8f8a7d` |
| `--color-hairline` | `rgba(236,232,223,.12)` |
| `--color-primary` | `#f0806a` |

正文、辅助文字与朱砂在两种模式下对背景的对比度均 ≥ 4.5:1。全部色值（含语法高亮、遮罩）集中于 `variables.css`，其他 CSS 文件不写死色值。

### 2.2 字体

```css
--font-display: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia,
  "Songti SC", "STZhongsong", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", SimSun, serif;
--font-body:    -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB",
  "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif;
--font-code:    "JetBrains Mono", "SF Mono", "Cascadia Mono", "Fira Code", Consolas, ui-monospace, monospace;
```

- 标题用衬线：拉丁衬线在前、中文宋体在后，按字符逐个回退；字重固定 500（中文衬线多数只有常规体，给 600 会触发浏览器伪粗体）
- 正文用系统无衬线；日期、编号、统计数字与代码用等宽
- 全部走系统字体，不发字体请求

### 2.3 排版与间距

| 令牌 | 值 | 说明 |
|------|-----|------|
| `--content-max-width` | `740px` | 正文列宽 |
| `--list-max-width` | `920px` | 独立列表页（信息源）列宽 |
| `--wide-max-width` | `1240px` | 页首、页脚、首页三栏与文章页外框 |
| `--header-height` | `56px` | 页首高度（sticky） |
| `--text-display` | `36px` | 文章与页面主标题（窄屏 28px） |
| `--text-h2` / `--text-h3` | `24px` / `19px` | 标题层级 |
| `--text-lead` | `17px` | 文章正文（窄屏 16px） |
| `--text-body` | `16px` | 其余正文 |
| `--spacing-2xs` ~ `--spacing-3xl` | `2px` ~ `64px` | 4px 基准间距体系 |
| `--leading-body` | `1.85` | 文章正文行高（中文长文比西文宽松） |

### 2.4 固定记号

- **「二」字标记**：上短下长两道朱砂横，作为章节小标题（分类、信息源、目录等）的固定前缀
- **朱砂短横**：48px 宽、3px 高，压在文章与独立页面标题下的分隔线上
- **日期栏**：列表与归档的日期用等宽数字排在左缘，标题与摘要在右

---

## 3. 页面需求

### 3.1 主页 (`/`)

宽屏三栏（`1240px`）：左栏 252px 作者与分类 | 中栏文章流 | 右栏 252px 信息源与近期周报；≤1140px 右栏落到下方，≤860px 单列。

- 作者名片：头像 + 作者名 + 简介 + 统计（文章/分类/信息源）+ 社交链接，数据来自 `_config.landscape.yml`
- 文章流：日期在左缘、标题与摘要在右的条目列表（不用卡片，靠细线分隔）；第一篇放大为头条（摘要 3 行），其余摘要 2 行截断
- 顶部标签筛选栏：点击过滤文章，**过滤先于分页在数据层发生**（复用 `search.json`，`list-core.js` 纯函数）；状态写入 URL `?tag=&page=`；标签栏限 top 12（按文章数降序），长尾标签仍见诸条目 meta 与 `/tags/` 页
- 数字分页（`‹ 1 2 … 7 ›`）：无刷新切换，`pushState`/`popstate` 管理历史；无 JS 时服务端渲染首屏 + 静态 `‹ ›` 兜底
- 服务端首屏兜底：Hexo 渲染第 1 页保证 SEO 与无 JS 可用，`list.js` 加载后接管。条目模板由 `list-core.js` 的 `cardHTML` 给出，与 `index.ejs` 的服务端输出同构（单测保证）
- 键盘导航：`j`/`k` 移动焦点，`Enter` 打开
- 页面唯一 `h1` 为「最新文章」

### 3.2 文章页 (`/:year/:month/:day/:title/`)

宽屏（>1080px）三列布局：左 160px 相关文章 / 中 740px 正文 / 右 220px TOC，外框与页首同宽 1240px；≤1080px 侧边栏隐藏，右下角两个浮动按钮滑出面板。

文章头部自上而下：分类 + 日期（等宽小字）→ 标题（衬线）→ 标签。

| ID | 需求 | 优先级 |
|----|------|--------|
| A1 | CSS Grid 三列布局，正文列宽 740px | P0 |
| A2 | 左侧边栏：相关文章，标签交集计分，最多 5 篇，附日期 | P0 |
| A3 | 右侧边栏：TOC 目录，h2/h3，sticky 定位 | P0 |
| A4 | TOC 当前阅读位置高亮（IntersectionObserver，`rootMargin: -80px 0px -80% 0px`；目录链接地址经 encodeURI 编码，比较前先解码） | P0 |
| A5 | 阅读位置指示器：正文左缘短竖线标记当前小节 | P0 |
| A6 | 阅读进度条：页面顶部 2px 色条 | P1 |
| A7 | 代码块复制按钮：每 `<pre>` 右上角，1.5s ✓ 反馈；平时兼作语言徽章 | P1 |
| A8 | 标题锚点链接：h2 悬浮 `#`（空链接带 `aria-label`，不在 Tab 顺序） | P1 |
| A12 | 上一篇/下一篇导航；标签在文章头部 | — |
| A13 | 键盘导航：`j`/`k` 上一篇/下一篇；`/` 聚焦搜索，`?` 快捷键面板 | P1 |
| A14 | 移动端双面板：左相关文章 / 右 TOC 滑入，遮罩关闭 | P0 |

未实现、本轮不做：A9 图片懒加载、A10 文章过期提醒、A11 返回顶部按钮。

### 3.3 分类与标签（`/categories/`、`/tags/`）

分类共 6 个，显示名与顺序登记在 `scripts/taxonomy-name.js`：

| slug | 显示名 | 收录 |
|------|--------|------|
| `ai` | AI 工程 | 智能体、提示词、RAG、模型接入与训练的落地实践 |
| `tech` | 工程实践 | 架构、调试、测试、文档、安全、硬件等通用工程经验 |
| `research` | 科研训练 | 读文献、做研究、学术工具与科研工作流 |
| `life` | 生活 | 理财、旅行、订阅等非技术记录 |
| `weekly` | 周报 | 每周汇总：早期 AI 新闻、GitHub 趋势，以及现行的科技与科研周报 |
| `monthly` | 月报 | 每月方法论沉淀 |

显示顺序先文章（按主题），再期刊（周报、月报）。slug 用英文短词，改显示名不改地址（`/categories/tech/` 沿用）。

入口按文章数排列，显示各分类或标签的文章数。进入具体分类、标签后按时间翻页，条目与首页文章流同构。

单测 `post-categories.test.js` 守卫：每篇文章的分类必须已登记；周刊与月报按文件名系列归类。

### 3.4 归档页面 (`/archives/`)

单页列出全部文章（`archive_generator.per_page: 0`），年、月各是一层原生 `<details>` 折叠，不依赖 JS。年份默认展开，每个年份的最新一个月默认展开，其余收起；每层标题带篇数。`/archives/2026/`、`/archives/2026/12/` 仍按范围列出。标签命名约定保留 `AI`、`LLM` 等常见缩写，普通技术概念统一拼写。

### 3.5 关于页面 (`/about/`) / 404 页面

关于页介绍博客方向、代表文章、信息源和订阅方式。404 页共用站点导航与搜索，提供首页、归档和周报入口，标题上方显示 `404`（frontmatter `kicker`）。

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
| A1 | 告警块 `> [!NOTE/TIP/WARNING/DANGER]` 四色样式 + 文字标签（注意/提示/警告/危险），不单靠颜色区分 | 构建期转换 + CSS `::before` |
| TB1 | 表格外包横向滚动容器，窄屏不挤压；表格只有横线 | 构建期包裹 |

### 4.5 通用交互

- 主题切换（localStorage 记忆 + 防闪烁内联脚本）；浏览器工具栏主题色由 `meta[name=theme-color]` 的 `data-light` / `data-dark` 统一提供
- 页首 sticky（留在文档流里占位，不靠 `padding-top` 补偿）；窄屏两行：站名 + 搜索 + 主题 / 导航横滚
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
| 基础 JS（可读代码，不压缩） | < 25KB（main + search-core + search）；2026-12-14 实测 24.6KB |
| CSS（可读代码，含注释） | < 60KB；2026-12-14 实测 57.8KB，其中注释 11.2KB |
| 基础页面 | < 150KB |
| 运行时依赖 | 0（mermaid/katex 按需，不计首屏） |
| 动画性能 | 仅 transform + opacity（panzoom 不触发布局） |
| 观察者 | IntersectionObserver 代替 scroll 轮询 |

CSS 预算说明：原定 < 50KB 在视觉重塑前（60KB）即未达到。本轮保留注释与可读格式，按实测上调；若要压到 50KB，只能去掉注释或精简格式，由维护者决定。

### 5.5 SEO

`meta description`（frontmatter excerpt 回退站点描述）、Open Graph 四件套、Twitter Card、canonical URL。

---

## 6. 文件结构

```
├── source/                      # 内容（纯 Markdown）
│   ├── favicon.svg              # 站标：朱砂底「二」字
├── themes/landscape/
│   ├── layout/                  # EJS 模板
│   │   ├── layout.ejs           #   基础 HTML（SEO meta、页首、页脚、快捷键面板）
│   │   ├── index.ejs            #   首页三栏
│   │   ├── post.ejs             #   文章页（三列 + 浮动面板）
│   │   ├── page.ejs             #   通用静态页面（关于、404）
│   │   ├── archive.ejs          #   归档（年/月分组 + 标签筛选）
│   │   ├── category.ejs / tag.ejs → _partial/taxonomy.ejs
│   │   ├── weekly.ejs           #   周报归档
│   │   ├── sources.ejs          #   信息源索引
│   │   └── _partial/pagination.ejs
│   └── source/
│       ├── css/                 # variables / base / header / post-list / post-detail
│       └── js/
│           ├── main.js          # 基础交互 + panzoom 工具 + 图片放大 + 任务列表
│           ├── list-core.js     # 列表过滤/分页/条目模板纯函数（node 可单测）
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
