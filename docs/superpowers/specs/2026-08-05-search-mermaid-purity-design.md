# 设计文档 — 全站搜索 + MD 展示增强 + 纯净原则重构

> 2026-08-05 | 状态：已批准
> 基线文档：[PRDv2](PRDv2.md) · [PLANv2](PLANv2.md) · [TECH.md](TECH.md)（修订后）

---

## 1. 背景与目标

### 1.1 重构目标：纯净原则

CLAUDE.md 定义的最高代码伦理。现状违逆点：

| 违逆项 | 现状 |
|--------|------|
| 自文档化代码 | `main.js` 为压缩风格（单字母变量 `$`/`$$`/`hs`/`ob`…、无注释） |
| 无残留痕迹 | `docs/PRD.md`、`docs/PLAN.md` 为 v1，已被 v2 取代 |
| 文档与实现一致 | TECH.md 描述 Hexo 7 + Cloudflare Pages + GitHub Actions CI；实际为 Hexo 8 + Vercel 集成（push 自动部署，无任何部署工作流）；README 与实际一致 |
| 无陈旧引用 | `docs/prompts/plan.md` 引用已不存在的 `docs/DB.md`、`docs/API/`、`docs/WORK/`；`prdv1.md` 被 prdv2 取代且含旧用户路径 |

### 1.2 开发目标

1. **全站搜索算法**：支持标题关键词、tag 等匹配；简洁快速；搜索框入 header，下拉面板展示结果。
2. **MD 展示功能全面**：对标主流 md 展示软件；Mermaid 图表（拖拽、全屏、放大缩小）+ KaTeX 数学公式 + 图片点击放大 + 任务列表交互 + 表格/脚注/告警样式。

### 1.3 决策记录（已确认）

| # | 决策 | 选择 | 理由 |
|---|------|------|------|
| D1 | 搜索范围 | 全站搜索 | 构建期生成 search.json 索引，覆盖所有文章，可跨分页 |
| D2 | 匹配算法 | 简单 AND + 标题优先 | "简洁快速"硬指标；不引入打分排序与拼音库 |
| D3 | 搜索 UX | Header 搜索框 + 下拉面板 | 所有页面可见，对标文档软件体验 |
| D4 | Mermaid 渲染 | 客户端按需渲染 | 自托管 + 懒加载；构建期预渲染需无头浏览器（违逆"不要 playwright"约束）；CDN 违逆零外部依赖 |
| D5 | MD 功能范围 | KaTeX + 图片放大 + 任务列表 + 表格/脚注/告警样式 | 对标主流 md 软件 |
| D6 | 实现方案 | 主题内自实现 + npm 托管第三方库 | 零新增插件，行为可控；mermaid/katex 作为 devDependencies 构建期复制到 public/ |
| D7 | 重构范围 | 全面清扫（JS/CSS/模板/文档） | 用户指令"大胆重构，包括项目文档" |
| D8 | 部署事实 | 以 README 为准：Vercel 集成，push main 自动部署 | 仓库无部署配置与工作流；TECH.md 的 CI/CD 章节为未落地设想 |

---

## 2. Phase 0 — 全面清扫重构（行为不变）

### 2.1 JS 层：main.js 重写

- 语义化命名，功能块自文档化，注释只讲 **why**（中文，与模板注释风格一致）
- 结构：主题切换 / 标签过滤 / TOC 高亮 / 阅读指示器 / 进度条 / 代码复制 / 键盘导航 / 侧边栏面板 / header 折叠
- 保留行为细节：`rootMargin: -80px 0px -80% 0px`、200ms 防抖、rAF 节流、被动监听、`isEditing()` 输入安全规则
- 新增可复用工具：`panzoom(el)`（拖拽 + 滚轮缩放，供 mermaid 与图片放大共用）、`debounce(fn, ms)`

### 2.2 CSS 层

- 5 个文件逐文件清扫：删死样式、陈旧注释、硬编码色值（统一走 variables.css 令牌）
- 视觉呈现零变化

### 2.3 模板层

- 6 个 .ejs 清扫：删死代码、陈旧注释；注释统一为中文 why 风格

### 2.4 文档层（Phase 0 先删后立）

| 操作 | 文件 | 依据 |
|------|------|------|
| 删除 | `docs/PRD.md`、`docs/PLAN.md` | v1，已被 v2 取代（纯净原则：擦除过时设计痕迹） |
| 删除 | `docs/prompts/prdv1.md` | 被 prdv2 取代，含旧用户路径 |
| 保留 | RESEARCH.md / ui.md / prompts 其余 | 调研依据 / 风格参考 / 活跃协作模板 |

### 2.5 明确不动

`scripts/` 现有 3 个脚本、`.github/workflows/weekly-blog.yml`、`dictionary.json`、`source/` 全部内容、站点与主题配置文件。

### 2.6 验收

- `npx hexo generate` 无警告无错误
- `npx hexo server` 手动核对：主题切换、标签过滤、TOC 高亮、阅读指示器、进度条、代码复制、键盘导航、双面板、header 折叠、搜索框清空态、分页

---

## 3. Phase 1 — 全站搜索

### 3.1 构建期索引（新增 `scripts/generate-search-index.js`，hexo script）

- 输出 `public/search.json`：`[{ title, url, date, tags[], excerpt }]`
- 数据源 `site.posts`；excerpt 优先 frontmatter，回退自动截取 200 字符
- **不含全文**：匹配范围 = 标题 ∪ 标签 ∪ 摘要（D2 范围内成立；全文搜索为 Out of Scope）
- 不索引非 post 页面（关于/标签/归档页）

### 3.2 匹配算法（新增 `themes/landscape/source/js/search.js`）

- **纯函数模块**，浏览器 / node 双环境可用（node 直跑单测，不开浏览器）
- `tokenize(query)`：按空白与常见标点切分
- `search(query, index)`：
  1. 多关键词 **AND**：每个关键词在 标题/标签/摘要 任一命中即通过
  2. 大小写不敏感子串匹配
  3. 排序：标题命中者优先（标题命中的关键词数多者更前），其余按日期降序
  4. 最多返回 8 条

### 3.3 UX（layout.ejs + js/search.js）

- header 注入搜索框，所有页面可见
- 输入 ≥1 字符触发，200ms 防抖，`fetch('/search.json')` 首次成功后内存缓存
- 下拉面板：标题 + 日期 + 标签 + 摘要，命中词 `<mark>` 高亮
- 键盘：↑/↓ 导航焦点、Enter 打开、Esc 关闭；输入框聚焦时全局快捷键禁用（沿用现有 `isEditing()` 规则）
- 空态：未输入不弹面板；无结果：显示"未找到与 'xxx' 相关的文章"
- 首页侧边栏旧搜索框移除；标签过滤保留
- `?` 快捷键面板登记：`/` 聚焦搜索、↑/↓/Enter/Esc 面板导航

---

## 4. Phase 2 — MD 展示增强

### 4.1 构建期内容增强（新增 `scripts/enhance-markdown.js`，hexo filter，输出前处理文章 HTML）

| 处理 | 规则 | 标记 |
|------|------|------|
| Mermaid | ` ```mermaid ` 代码块 → `<div class="mermaid">`（保留源码于其中） | `page.hasMermaid` |
| 数学公式 | 行内 `$…$` / 块级 `$$…$$` → `<span class="math-inline">` / `<div class="math-block">`，跳过代码块 | `page.hasMath` |
| 任务列表 | `- [ ]` / `- [x]` → `<li class="task-list-item">` + 可交互 checkbox | 无（CSS 生效） |
| 告警块 | `> [!NOTE]` `> [!TIP]` `> [!WARNING]` `> [!DANGER]` → `<div class="alert alert-*">` | 无 |
| 表格 | `<table>` 外包 `<div class="table-wrap">`（窄屏横滚） | 无 |

### 4.2 Mermaid（新增 `themes/landscape/source/js/mermaid-viewer.js`，仅 `page.hasMermaid` 页面注入）

- 注入方式：`<script type="module">` 动态 `import('/js/vendor/mermaid.esm.min.mjs')`
- 懒渲染：IntersectionObserver 图表进入视口才 `mermaid.run()`；主题跟随站点明暗色（渲染时按 `data-theme` 选 mermaid theme；用户切换主题后对已渲染图表重跑 `mermaid.run()` 更新配色）
- 工具栏（图表右上角悬浮）：放大 / 缩小 / 复位 / 全屏
- 缩放：滚轮 0.25x–4x，以鼠标位置为中心（`transform-origin` 动态计算）
- 拖拽：放大态可拖拽平移（指针事件 + 位移换算）；1x 时滚轮交还页面滚动
- 全屏：Fullscreen API；Esc 原生退出
- 复用 main.js 的 `panzoom` 工具（单一实现，纯净原则）

### 4.3 KaTeX（仅 `page.hasMath` 页面注入）

- 注入 `katex.min.css` + `katex.min.js`（vendor 复制），DOMContentLoaded 后 auto-render
- 块级公式居中、行内垂直对齐；公式字号跟随正文（--text-body）
- 渲染失败显示原样公式文本（容错，不抛错）

### 4.4 图片点击放大（并入 main.js）

- 正文图片点击 → 全屏遮罩展示原图，点击 / Esc 关闭
- 放大后可滚轮缩放 + 拖拽（复用 `panzoom`）

### 4.5 任务列表（CSS + 少量 JS）

- 点击 checkbox 切换 checked 与划线样式（纯前端展示，静态站不持久化，状态刷新即还原——文档中说明此边界）

### 4.6 新增 CSS（base.css 或拆分）

- mermaid 容器 / 工具栏、表格斑马纹 + 表头 + 悬停、任务列表勾选态、告警块四色、脚注分隔线 + 回链、图片遮罩层

---

## 5. Phase 3 — 工程与文档

### 5.1 依赖（package.json）

- devDependencies 新增：`mermaid` ^11、`katex` ^0.16
- 新增 `scripts/vendor-assets.js`（hexo script）：构建时复制 dist → `public/js/vendor/`：
  - `mermaid/dist/mermaid.esm.min.mjs` → `vendor/mermaid.esm.min.mjs`
  - `katex/dist/katex.min.js`、`katex.min.css`、`fonts/*` → `vendor/katex/`

### 5.2 预算修订（写入 PRDv3，替代 PRDv2 §5.3）

| 指标 | PRDv2 旧 | v3 新 |
|------|----------|-------|
| 基础 JS | < 6KB | < 12KB 可读代码（不压缩；按需模块不计入） |
| CSS | < 20KB | < 25KB |
| 基础页面 | < 100KB | < 150KB |
| 运行时依赖 | 0 | mermaid / katex 按需加载，仅含图表/公式页面且进入视口才下载；不计首屏 |
| 动画性能 | 仅 transform + opacity | 保持（panzoom 只改 transform） |
| 观察者 | IntersectionObserver | 保持 |

### 5.3 文档重构

| 操作 | 文件 | 内容 |
|------|------|------|
| 删除 | docs/PRD.md、docs/PLAN.md、docs/prompts/prdv1.md | v1 残迹 |
| 修改 | docs/TECH.md | Hexo 7→8；CI/CD 章节改为真实部署（Vercel 集成，push 自动部署）；JS 预算章节同步 v3；删除未落地的工作流描述 |
| 修改 | docs/prompts/plan.md 等 | 清理对不存在文件的引用 |
| 修改 | README.md | 设计文档链接更新；新增搜索 / 图表 / 公式能力说明 |
| 新增 | docs/PRDv3.md | 本次功能需求 + 预算修订（本文档 §3/§4/§5 的需求化） |
| 新增 | docs/PLANv3.md | 实施计划（由 writing-plans 生成） |
| 新增 | docs/superpowers/specs/2026-08-05-*.md | 本文档 |

---

## 6. 实施顺序与验收

```
Phase 0 重构清扫（行为不变）
  验收: hexo generate 无错 + server 手动核对 11 项旧功能
Phase 1 全站搜索
  验收: search.json 内容正确 + 算法 node 单测通过 + 面板交互（输入/导航/高亮/空态）手动验证
Phase 2 MD 展示增强
  验收: mermaid 渲染/拖拽/缩放/全屏（用现有 1 篇含 mermaid 文章）+ katex + 图片放大 + 任务列表 + 表格/告警样式
Phase 3 工程与文档
  验收: PRDv3/PLANv3/TECH/README 与实现一致；hexo generate 无错
```

每阶段完成向用户总结改动代码，最终由用户审计后 push。

## 7. 不做（Out of Scope）

| 功能 | 原因 |
|------|------|
| 全文搜索 / 拼音搜索 / 相关性评分 | D2：简洁快速；索引保持 ~10KB |
| Mermaid 构建期预渲染 | D4：需无头浏览器 |
| 搜索历史 / 本地存储 | 静态站无持久化价值 |
| 任务列表状态持久化 | 静态站无后端 |
| 评论系统 / 链接预览卡 / 其他 PRDv2 §8 已列项 | 维持 PRDv2 立场 |
| 暗色多阶段、滚动驱动动画 | 维持 PRDv2 立场 |
