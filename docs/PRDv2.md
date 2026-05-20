# PRD v2 — 博客改造

> 基于 [RESEARCH.md](RESEARCH.md) 调研结论，本文档为最终产品需求规格。
> 2026-05-20

---

## 1. 产品概述

基于 Hexo 8.x 的个人技术博客改造。当前为自定义 landscape 主题，需要从视觉风格、文章阅读体验、主页信息架构、分发与工程四个维度进行系统升级。

**核心原则：**
- 纯静态，零前端框架
- 所有交互功能手写原生 JS，总量 < 6KB
- 仅引入 4 个轻量 Hexo 插件用于后端生成类功能
- 本地写 Markdown，手动 push 部署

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
| `--color-surface-dark-soft` | `#1e2130` | 深色代码背景 |
| `--color-code-text` | `#e6edf8` | 代码文字 |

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
| `--color-surface-dark-soft` | `#131418` |

### 2.2 字体

沿用当前 Claude 字体栈，不改动：

```css
--font-display: "Tiempos Headline", "Cormorant Garamond", "EB Garamond", Garamond, serif;
--font-body:    Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--font-code:    "JetBrains Mono", "Fira Code", Consolas, monospace;
```

与 Claude 的视觉差异通过色板（蓝灰替代珊瑚）实现，字体保持不变。

### 2.3 排版与间距

保留现有设计令牌体系：

| 令牌 | 值 | 说明 |
|------|-----|------|
| `--content-max-width` | `720px` | 正文列宽 |
| `--text-h1` | `36px` | 文章标题 |
| `--text-h2` | `28px` | 二级标题 |
| `--text-h3` | `22px` | 三级标题 |
| `--text-body` | `16px` | 正文 |
| `--spacing-xs` ~ `--spacing-2xl` | `4px` ~ `48px` | 4px 基准间距体系 |
| `--leading-body` | `1.6` | 正文行高 |

---

## 3. 页面需求

### 3.1 主页 (`/`)

```
┌─────────────────────────────────┐
│         Header (全局)            │
├─────────────────────────────────┤
│                                 │
│     ┌─────────────────┐         │
│     │   头像 (圆形)     │         │
│     │   作者名          │         │
│     │   一句话简介       │         │
│     │   GitHub · RSS   │         │
│     │                 │         │
│     │ Home Tags        │         │
│     │ Archives About   │         │
│     │ RSS              │         │
│     └─────────────────┘         │
│                                 │
│     ┌─────────────────┐         │
│     │ 搜索文章...      │         │
│     └─────────────────┘         │
│                                 │
│     ┌─────────────────┐         │
│     │ All blog design  │         │
│     │ life hexo  ...   │ ← 标签栏
│     └─────────────────┘         │
│                                 │
│     ┌─────────────────┐         │
│     │ 文章标题          │         │
│     │ 日期 · 标签       │         │
│     │ 摘要             │         │
│     └─────────────────┘         │
│     ... (文章卡片列表)           │
│                                 │
│     ← Newer    Older →          │
│                                 │
├─────────────────────────────────┤
│         Footer                  │
└─────────────────────────────────┘
```

**需求清单：**

| ID | 需求 | 优先级 |
|----|------|--------|
| H1 | 头像 + 作者名 + 简介，数据来自 `_config.landscape.yml` | P0 |
| H2 | 功能导航栏：Home / Tags / Archives / About / RSS | P0 |
| H3 | 标题搜索框，实时过滤文章列表，复用 `.hidden` 类 | P0 |
| H4 | 标签筛选栏（已有，保留） | — |
| H5 | 文章卡片列表，每卡片含标题/日期/标签/摘要 | — |
| H6 | 置顶文章优先排序（frontmatter `sticky: true`） | P2 |
| H7 | 键盘导航：`j`/`k` 移动焦点到文章卡片，`Enter` 打开 | P1 |

### 3.2 文章页 (`/:year/:month/:day/:title/`)

```
宽屏 (≥1201px)：
┌──────────────────────────────────────────────┐
│  Header                                       │
├────────┬───────────────────┬──────────────────┤
│ 相关文章 │      正文          │    TOC 大纲       │
│ (240px) │    (720px)        │   (240px)        │
│         │                   │   sticky 吸附     │
│         │                   │   当前高亮        │
├────────┴───────────────────┴──────────────────┤
│  Footer                                       │
└──────────────────────────────────────────────┘

窄屏 (<1200px) — 默认状态：
┌─────────────────────┐
│  [相关] Header [目录]│ ← 左上/右上浮动按钮
├─────────────────────┤
│      正文            │
│    (全宽)            │
│                     │
│                     │
├─────────────────────┤
│  Footer         [↑] │ ← 右下角返回顶部
└─────────────────────┘

点击 [相关] — 左侧滑入相关文章面板；点击 [目录] — 右侧滑入 TOC 面板：
   ┌──────┐                    ┌──────┐
   │相关文章│                    │ 目录  │
   │ 文章A │                    │ 标题1 │
   │ 文章B │                    │ 标题2 │
   │ 文章C │                    │ 标题3 │
   └──────┘                    └──────┘
   ← 各自独立呼出，互不覆盖
```

**需求清单：**

| ID | 需求 | 优先级 |
|----|------|--------|
| A1 | CSS Grid 三列布局，正文列宽 720px | P0 |
| A2 | 左侧侧边栏：相关文章，标签交集计分，最多 5 篇 | P0 |
| A3 | 右侧侧边栏：TOC 目录，h2/h3，sticky 定位 | P0 |
| A4 | TOC 当前阅读位置高亮（IntersectionObserver） | P0 |
| A5 | 文章阅读位置指示器：左侧竖线标记当前段落（单 IntersectionObserver + 多 threshold） | P0 |
| A6 | 阅读进度条：页面顶部 2px 色条 | P1 |
| A7 | 代码块复制按钮：每 `<pre>` 右上角 | P1 |
| A8 | 标题锚点链接：h2/h3 悬浮 `#` | P1 |
| A9 | 图片懒加载：`<img loading="lazy">` | P1 |
| A10 | 文章过期提醒：> 365 天顶部横幅 | P1 |
| A11 | 返回顶部按钮：滚动超过一屏出现，右下角固定 | P1 |
| A12 | 上一篇/下一篇导航（已有，保留） | — |
| A13 | 文章底部标签（已有，保留） | — |
| A14 | 键盘导航：`j`/`k` 跳转上一篇/下一篇。搜索框聚焦时禁用全局快捷键 | P1 |
| A15 | 键盘导航：`/` 聚焦搜索，`?` 弹出快捷键面板 | P1 |
| A16 | 移动端相关文章面板：< 1200px 时左上角浮动按钮，点击左侧滑入 | P0 |
| A17 | 移动端 TOC 面板：< 1200px 时右上角浮动按钮，点击右侧滑入 | P0 |

### 3.3 Tags 页面 (`/tags/`)

| ID | 需求 | 优先级 |
|----|------|--------|
| T1 | 标签云：每个标签名 + 文章数，点击进入 `/tags/<name>/` | P0 |
| T2 | 标签文章列表：按标签过滤，显示文章卡片 | P0 |

### 3.4 归档页面 (`/archives/`)

| ID | 需求 | 优先级 |
|----|------|--------|
| AR1 | 按年/月分组展示所有文章 | P2 |

### 3.5 关于页面 (`/about/`)

| ID | 需求 | 优先级 |
|----|------|--------|
| AB1 | 已有页面，去除"部署在 Vercel"字样（已完成） | — |

### 3.6 404 页面 (`/404.html`)

| ID | 需求 | 优先级 |
|----|------|--------|
| NF1 | 友好的"页面未找到"提示 + 搜索框 + 最近文章链接 | P2 |

---

## 4. 交互功能规格

### 4.1 标题搜索

- **触发：** 在搜索框输入文字
- **行为：** 实时过滤首页文章卡片，标题不匹配则 `display: none`（复用 `.hidden` 类）
- **防抖：** 200ms
- **实现：** `<input>` keyup → 匹配 `data-title` → toggle `.hidden`
- **JS 预算：** < 1KB

### 4.2 TOC 高亮

- **触发：** 滚动文章正文
- **行为：** IntersectionObserver 监听所有 h2/h3，当前可见标题在 TOC 中高亮
- **实现：** 每个 TOC 项绑定目标标题 ID，`rootMargin: -80px 0px -80% 0px`
- **JS 预算：** ~500B

### 4.3 文章阅读位置指示器

- **触发：** 滚动文章正文
- **行为：** 单个 IntersectionObserver + 多 threshold（如 `[0, 0.25, 0.5, 0.75, 1]`），监听正文内各逻辑区域，确定当前阅读段落，左侧出现竖线指示器
- **独立于 TOC 高亮：** TOC 跟踪标题级，指示器跟踪段落级
- **JS 预算：** < 400B

### 4.4 阅读进度条

- **触发：** 滚动文章正文
- **行为：** 页面顶部固定 2px 色条，宽度 = 当前滚动比例
- **实现：** `scroll` 事件，`throttle` 优化
- **JS 预算：** ~300B

### 4.5 代码块复制按钮

- **触发：** 点击代码块右上角复制图标
- **行为：** `navigator.clipboard.writeText()`，图标短暂变为 ✓
- **实现：** 遍历所有 `<pre>`，注入按钮元素
- **JS 预算：** ~400B

### 4.6 键盘导航

- **首页：** `j` 下移焦点 → 文章卡片 `:focus-visible` 高亮，`k` 上移，`Enter` 打开
- **文章页：** `j` 下一篇，`k` 上一篇
- **全局：** `/` 聚焦搜索框，`?` 弹出快捷键面板（半透明遮罩 + 快捷键列表）
- **安全规则：** 搜索框 `<input>` 聚焦时，全局快捷键（`j`/`k`/`/`/`?`）全部禁用，恢复默认输入行为
- **Firefox 已知问题：** `?` 键可能被 Firefox 内置帮助拦截，不做特殊处理
- **JS 预算：** ~1KB

### 4.7 移动端侧边栏面板

- **两个独立浮动按钮：** 左上角「相关文章」、右上角「目录」（< 1200px 时出现）
- **相关文章面板：** 点击左上角按钮，从左侧滑入，展示相关文章列表
- **TOC 面板：** 点击右上角按钮，从右侧滑入，展示目录大纲
- **关闭：** 各自点击遮罩或面板内 ✕ 关闭
- **实现：** CSS `transform: translateX()` 动画，`transition: 0.2s ease`
- **与返回顶部不冲突：** 返回顶部按钮在右下角
- **JS 预算：** ~400B

---

## 5. 工程需求

### 5.1 插件依赖

| 插件 | 用途 |
|------|------|
| `hexo-generator-feed` | RSS / Atom feed |
| `hexo-generator-sitemap` | XML sitemap |
| `hexo-filter-copywriting` | 中英文自动空格 + 标点规范 |
| `hexo-filter-nofollow` | 外链 `rel="nofollow noreferrer"` |

### 5.2 SEO

| ID | 需求 | 优先级 |
|----|------|--------|
| SEO1 | `<meta name="description">` 使用 `config.description` 或 `page.excerpt` | P2 |
| SEO2 | Open Graph 标签：`og:title` / `og:description` / `og:type` / `og:url` | P2 |
| SEO3 | Twitter Card：`twitter:card` / `twitter:title` / `twitter:description` | P2 |
| SEO4 | canonical URL：`<link rel="canonical">` | P2 |

### 5.3 性能约束

| 指标 | 目标 |
|------|------|
| JS 总量 | < 6KB |
| CSS 总量 | < 20KB |
| 页面总大小（不含图片） | < 100KB |
| 运行时依赖 | 0（零前端框架） |
| 动画性能 | 仅 `transform` + `opacity`，无 layout/paint 触发 |
| 观察者 | IntersectionObserver 代替 scroll 轮询 |

---

## 6. 文件变更清单

| 文件 | 操作 | 内容 |
|------|------|------|
| `themes/landscape/source/css/variables.css` | 修改 | 替换为方案 B 色板（字体栈不变） |
| `themes/landscape/source/css/base.css` | 修改 | 三列布局、双面板侧边栏、个人信息区、搜索框、快捷键面板 |
| `themes/landscape/layout/layout.ejs` | 修改 | SEO meta、canonical、快捷键面板 DOM |
| `themes/landscape/layout/index.ejs` | 修改 | 个人信息区、搜索框、置顶排序 |
| `themes/landscape/layout/post.ejs` | 修改 | 三列布局、TOC、相关文章、阅读指示器、双面板按钮 |
| `themes/landscape/layout/tag.ejs` | **新建** | 标签云 + 标签文章列表 |
| `themes/landscape/layout/archive.ejs` | **新建** | 按年/月分组归档 |
| `themes/landscape/source/js/main.js` | 修改 | 搜索、进度条、TOC 高亮、复制按钮、键盘导航、阅读指示器、双面板交互 |
| `_config.landscape.yml` | 修改 | 新增 `author` 配置节 |
| `_config.yml` | 修改 | 新增 RSS/sitemap 插件配置 |
| `package.json` | 修改 | 新增 4 个 devDependencies |
| `source/tags/index.md` | **新建** | Tags 页面入口 |
| `source/404.html` | **新建** | 404 页面 |

---

## 7. 开发阶段

```
Phase 1 — 视觉 + 布局（P0）
├── variables.css 色板重写 + 字体栈
├── 三列布局 + 响应式 + 移动端抽屉
├── TOC 目录（sticky + 高亮）
├── 相关文章（标签交集计分）
├── Tags 页面
└── 阅读位置指示器

Phase 2 — 主页 + 交互（P1）
├── 个人信息区 + 导航栏
├── 标题搜索
├── 阅读进度条
├── 代码块复制
└── 键盘导航

Phase 3 — 分发 + 打磨（P2）
├── RSS + Sitemap
├── SEO Meta + canonical
├── 中英文空格 + nofollow
├── 404 + 归档
└── 移动端适配 + 性能检查
```

---

## 8. 不做（Out of Scope）

| 功能 | 原因 |
|------|------|
| 评论系统 | 纯静态，管理成本高 |
| PWA / Service Worker | 过度工程化 |
| 链接悬浮预览卡 | JS 复杂度高 |
| 暗色多阶段（dawn~night） | 开发成本高 |
| 滚动驱动动画 | 可能影响滚动性能 |
| `/now/` `/uses/` 等新页面 | 不需要 |
| 数学公式 / Mermaid | 等实际需要再加 |
| 阅读时间 | 中文阅读速度与英文不同，估算不可靠 |
| 社交分享按钮 | 浏览器自带 |
| Email 订阅 | 无订阅者基础 |
| Webmention | 中文圈不流行 |
| Permalink 拼音化 | 中文 URL 可接受 |
| 繁简切换 / 多语言 | 仅简体中文 |
