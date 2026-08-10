# 首页列表重构 + 筛选修复 + HIG 审计 + 纯净化

> 2026-08-10 · 状态：待审计
> 范围：全项目（主题层 + 构建脚本 + 测试 + 文档）

---

## 1. 背景与问题

四个诉求合并为一次重构：首页列表布局优化、标签筛选 bug、归档筛选 bug、HIG 全量审计、纯净原则重构。

### 1.1 三个 Bug 的根因（已定位）

**Bug A — 主页标签筛选"不能筛选"**
不是简单 JS bug，是架构缺陷：服务端分页与客户端 DOM 过滤的顺序错位。

- Hexo `index_generator` 每页渲染 10 篇（`_config.yml` `per_page: 10`），全站约 40 篇。
- `themes/landscape/source/js/main.js:49` 的 `filterByTag()` 只对**当前 DOM 里的 10 张卡片**做 `hidden` 过滤。
- 点 "news" → 仅显示当前 10 篇里的 news，其余 30 篇在其他分页页根本不在 DOM → 看似"筛不出来"。
- 卡片标签徽章链接 `/?tag=news`（`index.ejs:57`）会整页刷新到第 1 页，再只过滤第 1 页的 10 篇。
- **根因：在分页子集上做 DOM 过滤。过滤必须先于分页，在数据层发生。**

**Bug B — 归档页三个 tag 筛选"也有 bug"**
硬编码 + 覆盖不全。

- `themes/landscape/layout/archive.ejs:5-7` 写死 `blog`/`news`/`github` 三个按钮。
- 全站实际标签 15+ 个（agent, llm, security, rag, flink, cpp, ai-agent, agent-memory, MCP, 开源趋势…）。
- 这 3 个虽存在所以"能筛"，但仅覆盖一小部分内容，其余标签无法筛选。
- **根因：硬编码而非从 `site.tags` 动态生成。违背纯净原则（No residual artifacts）。**

**Bug C — 分页交互**
当前为 `← Newer / Older →`（`index.ejs:64-77`），整页刷新跳转 `/page/2/`。诉求：数字分页 + 无刷新切换。

### 1.2 纯净原则违背（文档-实现脱节）

| 来源 | 设计语言 | 主色 | 画布色 |
|------|---------|------|--------|
| `docs/ui.md` | Anthropic 奶油+珊瑚 | `#cc785c` | `#faf9f5` |
| `docs/PRD.md` §2.1 + `themes/landscape/source/css/variables.css` | 石板+靛蓝 | `#5b7ab8` | `#f4f5f7` |

`docs/ui.md` 描述的是一套与实际构建完全不同的设计系统。文档与代码不一致，属纯净原则缺陷。

### 1.3 设计决策（已与用户确认）

1. **视觉基准**：保留「石板+靛蓝」身份，以 Apple HIG 原则做审计微调；删除过期 `docs/ui.md`；PRD 成为唯一真相。
2. **列表架构**：JSON 驱动客户端分页+筛选（复用 `search.json`）。
3. **首页布局**：单列紧凑卡片 + 顶部筛选栏。
4. **重构范围**：全项目含构建脚本 + 测试 + 文档。

---

## 2. Apple HIG 审计基准

依据 Apple Human Interface Guidelines（Design Principles 页 + iOS Themes + WWDC17 Essential Design Principles）提炼。HIG 不规定具体色值，而是原则；原则用于审计现有「石板+靛蓝」实现，不替换其身份。

### 2.1 三主题

- **Clarity（清晰）**：文字在任意尺寸下可读；图标精确；装饰克制；负空间、颜色、字体、图形微妙地突出重要内容并传达可交互性。
- **Deference（顺从）**：UI 帮助用户理解并与内容交互，但从不与内容竞争。内容填满主体，半透明/模糊仅暗示更多。极少使用边框、渐变、阴影，保持界面轻盈。
- **Depth（层次）**：分明的视觉层 + 真实的运动传达层级、赋予活力、辅助理解。

### 2.2 设计原则

- **Consistency（一致性）**：相似功能用相似方式表现；内部一致性（控件共享观感、有限字体/字号/颜色）。
- **Feedback（反馈）**：清晰、及时、可理解的反馈回答"我能做什么/刚发生什么/正发生什么/将发生什么"。
- **Progressive Disclosure（渐进披露）**：隐藏次要复杂度，让基本任务用更简单的界面完成；遵循 80/20。
- **Mapping（映射）**：控件 resembling 它所作用的对象。
- **Proximity（邻近）**：控件与其影响对象的距离传达关系；分组给设计结构。
- **Visibility（可见性）**：关键功能可见，但不过度（过度可见 = 干扰）。

### 2.3 可落地数值

- 触控目标 ≥ 44pt（移动端按钮/链接最小可点区域）。
- 字体层级有限（display/body/code 三栈，层级用尺寸而非无限新增）。
- 间距系统统一基准（项目现有 4px 基准合规）。

---

## 3. 架构

### 3.1 数据流

```
构建期  generate-search-index.js  →  /search.json  （全站文章元数据，已存在）
              │                        {title, url, date, tags[], excerpt}
              │
运行期  index.ejs 服务端渲染第 1 页（SEO / 无 JS 兜底）
              │
        list.js fetch search.json（一次，内存缓存）
              │
        用户操作（点标签 / 点页码 / 浏览器前进后退）
              │
        list-core.js 纯函数：filter → paginate → pageRange
              │
        list.js 渲染卡片列表 + 分页条 + 高亮当前标签
              │
        history.pushState(?tag=&page=)  /  popstate 恢复
```

**关键不变量**：过滤永远先于分页，在数据层（纯函数）完成。DOM 层只负责渲染结果。这是 Bug A 的根治。

### 3.2 模块清单

| 模块 | 职责 | 环境 |
|------|------|------|
| `list-core.js`（新增） | 过滤/分页/页码序列纯函数 | 浏览器 + node 双环境（UMD，可单测） |
| `list.js`（新增） | DOM 渲染 + 事件 + history | 浏览器 |
| `search.json`（复用） | 全站文章元数据数据源 | 静态资源 |
| `index.ejs`（重构） | 单列布局 + 顶部标签栏 + 数字分页容器 + 服务端首屏兜底 | 构建期 |
| `archive.ejs`（重构） | 动态标签栏 | 构建期 |
| `main.js`（瘦身） | 移除旧 `filterByTag`/`initTagFilter`，仅留全局交互 | 浏览器 |
| `post-list.css`（重构） | 紧凑卡片 + 顶部栏 + 数字分页样式 | 构建期 |
| `variables.css`（微调） | 补 `--color-on-primary` 等缺失令牌 | 构建期 |

### 3.3 与现有搜索的关系

`search.json` 已是全站文章索引，搜索功能（`search-core.js` + `search.js`）依赖它。列表功能复用同一索引，不新建第二个 JSON。单一真相，零冗余（纯净原则）。两个功能读同一数据、写各自逻辑，互不干扰。

---

## 4. 模块 1 — 首页列表

### 4.1 `list-core.js`（纯函数，UMD 双环境）

仿 `search-core.js` 的 UMD 模式：node 可 `require` 单测，浏览器挂 `window.ListCore`。

```js
// 过滤：空 tag 返回全部副本（不污染原数组）
filterByTag(posts, tag)

// 分页：返回 { items: [...], total: N }
paginate(posts, page, perPage)

// 数字页码序列：含省略号，如 [1, 2, '...', 6, 7, 8, '...', 20]
// 边界：总页数 ≤ 7 全显；否则当前页居中带省略号
pageRange(current, total)
```

- 输入 `posts` 为 `search.json` 数组项 `{title, url, date, tags[], excerpt}`。
- `filterByTag` 按 `tags` 数组包含判定，**大小写不敏感**——与 `search-core.js` 的 `fieldHit` 语义一致，且容忍源数据大小写不一（全站存在 `AI`/`ai`、`Agent`/`agent` 等混用）。匹配时统一 `toLowerCase` 比对。
- 标签栏聚合显示时，同一标签（大小写不同）合并为一个按钮，取首次出现的大小写形式作为显示名，文章数累加。
- 源 frontmatter 大小写不一属既有数据问题，本次不清洗（Out of Scope），但过滤层须容忍。
- 全部纯函数，无 DOM、无副作用。

### 4.2 `list.js`（DOM 层）

职责：fetch 索引 → 渲染 → 响应交互 → 管理 URL 状态。

- **初始化**：`DOMContentLoaded` 后 fetch `/search.json`（内存缓存），从 `location.search` 读 `tag`/`page` 恢复状态，渲染首屏。
- **标签栏**：从索引动态聚合全部标签 + 文章数（不依赖服务端 `site.tags`，保证与列表数据同源）。
- **渲染**：`render(tag, page)` 调 `filterByTag` → `paginate` → 生成卡片 HTML + 分页条 HTML，注入容器。
- **交互**：标签点击 / 页码点击 → 更新状态 → `render()` → `pushState`。
- **history**：`popstate` 读 `tag`/`page` → `render()`。前进后退无刷新。
- **反馈**（HIG Feedback）：分页切换时列表区淡入（opacity transition，≤150ms），无骨架屏（数据已在内存，切换瞬时）。
- **无 JS 兜底**：index.ejs 服务端渲染第 1 页卡片 + 静态分页链接（`/page/N/`），list.js 加载后接管替换。SEO 与可用性双保。

### 4.3 `index.ejs` 重构

- 移除右侧 `.home-sidebar`（`index.ejs:82-91`）。
- 移除 `.home-layout` 双栏 grid（`base.css:745-756`）。
- 单列容器 `max-width: 720px` 居中（复用现有 `--content-max-width`）。
- 顶部 `.tag-filter-bar`（横向，标签按钮 + 文章数徽标）。
- `.post-list` 卡片容器（list.js 渲染目标）；服务端首屏渲染第 1 页作为兜底。
- `.pagination` 数字分页容器（`‹ 1 2 … 7 ›`）。
- 保留作者卡片 + 社交链接（`index.ejs:1-32`）。

### 4.4 紧凑卡片设计（HIG Clarity + Progressive Disclosure）

```
┌─────────────────────────────────────────────┐
│ 为什么 Claude Code 不用 ReAct                 │  ← serif 标题
│ 2026-05-31  · blog · agent · llm             │  ← 日期 + 标签同行（muted）
│ 拆解 Claude Code 源码后发现，它放弃了 ReAct…  │  ← 摘要 2 行 clamp
└─────────────────────────────────────────────┘
```

- 标题：`--font-display`，`--text-h3`（22px），weight 400，负字距（serif 必备）。
- 日期 + 标签同行：`--text-caption`（13px），`--color-muted`；标签为非交互文本（交互在顶部栏）。
- 摘要：`-webkit-line-clamp: 2`，`--color-body`。
- 卡片：`--color-surface-card` 底，`--rounded-lg`，内边距 `--spacing-md --spacing-lg`。
- 悬停：背景→`--color-hairline`（已有，保持 Deference——不引阴影）。

### 4.5 数字分页（HIG Feedback + Consistency）

```
‹   1   2   …   6   [7]   8   …   20   ›
```

- 当前页高亮：`--color-primary` 底 + `--color-on-primary` 字。
- 其余页码：`--color-surface-card` 底，可点。
- 省略号 `…` 为纯文本，不可点。
- `‹` `›` 首末页禁用时降透明度 + `aria-disabled`。
- 触控目标：移动端每页码 ≥ 44×44px（HIG）。
- `aria-label`："第 7 页，当前页" / "下一页"；`aria-current="page"`。

---

## 5. 模块 2 — 归档页筛选

`archive.ejs` 重构：

- 删除硬编码 3 按钮（`archive.ejs:5-7`）。
- 改 `<% site.tags.each(function(tag){ %>` 动态生成标签栏，含文章数。
- 归档页全量文章已在 DOM（按年/月分组），客户端过滤逻辑保留（`main.js` 的 archive 分支）。
- 过滤时隐藏不匹配的 `.archive-item`，同时隐藏空年/月标题（新增逻辑：遍历 `.archive-year`/`.archive-month`，若其后无可见 item 则隐藏）。

---

## 6. 模块 3 — HIG 审计与视觉微调

基于 §2 审计现有实现。身份不变（石板+靛蓝），仅令牌化与一致性收敛。

| HIG 原则 | 现状问题 | 位置 | 微调 |
|---|---|---|---|
| Clarity | 多处硬编码字号（20/15/12/11px） | `post-list.css:55,73,79,812` 等 | 收敛到 `--text-*` 令牌 |
| Consistency | active 态 `#fff` 硬编码 | `post-list.css:35`, `base.css:808` 等 | 新增 `--color-on-primary` 令牌，统一引用 |
| Consistency | `--color-on-dark` 缺失（暗面文字无令牌） | `variables.css` | 补令牌 |
| Deference | 右侧栏争空间 | `index.ejs` | 模块 1 已移除 |
| Feedback | 分页无切换反馈 | `list.js` | 切换淡入 ≤150ms |
| Feedback | 悬停态分散定义 | 各 CSS | 统一 transition 时长 0.15s（已大部分合规） |
| 触控目标 | 移动端标签按钮 <44px | `base.css:841-847` | 提至 44px min-height |
| Depth | 卡片色块分层 | — | 已合规，保持，不引阴影 |
| Progressive Disclosure | 摘要全显 | `index.ejs:53` | 2 行 clamp |
| Accessibility | 分页/筛选缺 aria | `index.ejs`, `list.js` | 补 `aria-label`/`aria-current`/`role` |
| Mapping | 标签徽章链接 `/?tag=` 误导为刷新 | `index.ejs:57` | 移除卡片标签链接，改为顶部栏交互 |

---

## 7. 模块 4 — 纯净重构

### 7.1 文档

- **删除** `docs/ui.md`（奶油珊瑚系统 ≠ 实现，文档-实现脱节）。
- **更新** `docs/PRD.md`：
  - §3.1 主页需求同步新分页/筛选架构（JSON 驱动、单列、顶部栏、数字分页）。
  - §2.1 确认「石板+靛蓝」为唯一设计语言。
  - 移除对 `docs/ui.md` 的任何引用。
- **更新** `docs/PLAN.md`、`docs/TECH.md` 若有列表架构描述则同步。
- **CLAUDE.md 项目约束**：保持不变（已合规）。

### 7.2 CSS 纯净化

- 删除 `.home-layout`/`.home-sidebar`/`.tag-filter-sidebar` 及其响应式分支（`base.css:745-856`）——模块 1 后为孤儿。
- 硬编码字号/色值收敛令牌（§6 表）。
- `post-list.css` 按新卡片/分页结构重写，删除旧 `.post-card-tags`/`.tag-badge`（卡片标签不再可点链接）。

### 7.3 JS 纯净化

- `main.js`：移除 `filterByTag`（`main.js:46-58`）、`initTagFilter`（`main.js:61-64`）、装配块中的标签监听（`main.js:375-382`）。归档过滤逻辑保留但重构为读动态栏。
- `main.js` 装配块移除标签相关后，仅留：主题切换、TOC、阅读指示器、侧边栏面板、进度条、代码复制、键盘、header 折叠、图片放大、任务列表。
- `list-core.js`/`list.js` 为新增净代码。

### 7.4 构建脚本审查（`scripts/`）

逐文件审查 6 个脚本：`generate-search-index.js`、`enhance-markdown.js`、`vendor-assets.js`、`code-lang-badge.js`、`strip-html-wrapper.js`、`generate-weekly-blogs.js`。

审查项：死代码、过期注释、命名一致性、why 注释完整性、与 PRD §5.2 一致性。发现问题就地修复（纯净原则：No residual artifacts）。`generate-search-index.js` 已审查合规（why 注释完整、纯函数）。

### 7.5 测试

- **新增** `tests/list-core.test.js`：`filterByTag`/`paginate`/`pageRange` 纯函数单测（`node --test`，不开浏览器）。
- **保留** `tests/search-core.test.js`、`tests/enhance-markdown.test.js`、`tests/mermaid-viewer.test.js`。
- DOM 层（`list.js`）不写自动化测试（项目约束：不开浏览器、不用 playwright），手动验证。

### 7.6 死文件核查

- `dictionary.json`（4 字节）——核查是否残留，无用则删。
- `scaffolds/` 模板——核查与当前 frontmatter 约定一致。

---

## 8. 文件变更清单

| 文件 | 操作 |
|------|------|
| `themes/landscape/source/js/list-core.js` | 新增 |
| `themes/landscape/source/js/list.js` | 新增 |
| `themes/landscape/layout/index.ejs` | 重构 |
| `themes/landscape/layout/archive.ejs` | 重构（动态标签） |
| `themes/landscape/layout/layout.ejs` | 接入 `list-core.js`/`list.js` |
| `themes/landscape/source/js/main.js` | 瘦身（移除标签过滤） |
| `themes/landscape/source/css/post-list.css` | 重写 |
| `themes/landscape/source/css/base.css` | 删 `.home-*` 孤儿，令牌化 |
| `themes/landscape/source/css/variables.css` | 补 `--color-on-primary`/`--color-on-dark` |
| `themes/landscape/source/css/header.css` | 令牌化微调（若有） |
| `tests/list-core.test.js` | 新增 |
| `docs/ui.md` | 删除 |
| `docs/PRD.md` | 更新 §2.1/§3.1 |
| `docs/PLAN.md`、`docs/TECH.md` | 同步（若有相关描述） |
| `scripts/*.js` | 审查修复 |
| `dictionary.json` | 核查后删或留 |

---

## 9. 不做（Out of Scope）

| 项 | 原因 |
|----|------|
| 全文搜索 / 拼音搜索 | PRD §7 已排除，保持索引小 |
| 搜索结果分页 | 搜索上限 8 条，无需分页 |
| 归档页分页 | 全量文章按年月分组，长度可接受 |
| 列表虚拟滚动 | 40 篇规模无需 |
| 视觉身份重做（奶油珊瑚/HIG 配色） | 用户决策保留靛蓝 |
| mermaid/katex 按需加载改造 | 不在本次诉求 |
| playwright/E2E 测试 | 项目约束禁止 |

---

## 10. 验收标准

1. 主页点任意标签 → 仅显示含该标签的全站文章（跨分页），分页数字随筛选结果更新。
2. 主页点页码 → 列表无刷新切换，URL `?tag=&page=` 更新，前进后退可用。
3. 无 JS 时主页可见服务端渲染的第 1 页 + 静态分页链接。
4. 归档页标签栏列出全站全部标签（非 3 个硬编码），点标签正确过滤。
5. 归档页过滤后空年/月标题隐藏。
6. `tests/list-core.test.js` 全绿（`npx node --test tests/`）。
7. 现有测试全绿。
8. `docs/ui.md` 已删；PRD 与实现一致；无硬编码色值/字号残留（grep 验证）。
9. 移动端触控目标 ≥ 44px；分页/筛选控件有 aria 属性。
10. `scripts/` 审查记录留档。
