# PLAN — 实施计划

> 合并自 PLANv2（M1–M3 视觉与阅读基线）与 PLANv3（P0–P3 搜索与 MD 展示增强），全部里程碑已完成。
> 2026-08-05
>
> 2026-12-14 新增 v4 轮次（视觉重塑），见 §5。

---

## 1. 项目概况

| 项 | 内容 |
|----|------|
| 项目 | 个人技术博客 Hexo 主题改造（两轮：v2 视觉/阅读 + v3 搜索/MD 展示） |
| 基线 | Hexo 8.x + landscape 自定义主题 |
| 原则 | 纯静态，零前端框架；算法纯函数可单测（不开浏览器）；第三方库按需加载 |
| 部署 | Vercel Git 集成（push main 自动构建部署，仓库零部署配置） |

---

## 2. 里程碑总览（已完成）

```
v2 轮次                              v3 轮次                              v4
M1 视觉+布局  M2 主页+交互  M3 分发    P0 重构  P1 搜索  P2 MD 展示  P3 工程    视觉重塑
─────●───────●───────────●───────●─────────●───────●──────────●───────▶──────●──▶
```

## 3. v2 轮次（M1–M3，已完成）

### M1 — 视觉翻新 + 文章页布局

- variables.css 色板切换（方案 B 靛蓝）；三列布局 + 响应式 + 移动端抽屉；TOC（sticky + 高亮）；相关文章（标签交集计分）；Tags 页面；阅读位置指示器
- **验收：** 全部通过

### M2 — 主页改造 + 阅读交互

- 作者卡片（`_config.landscape.yml` 数据驱动）；首页标题搜索；阅读进度条；代码复制；`j`/`k`/`/`/`?` 键盘导航；输入聚焦时全局快捷键禁用
- **验收：** 全部通过（标题搜索后续被 v3 全站搜索取代）

### M3 — 工程化 + 分发 + 打磨

- RSS/Sitemap 插件；SEO meta + canonical；copywriting/nofollow；归档页；404 页；移动端适配
- **验收：** 全部通过

## 4. v3 轮次（P0–P3，已完成）

### P0 — 纯净原则重构（行为不变）

- main.js 压缩风格 → 可读代码（语义命名、why 注释、功能分块；修复 dataset.tags 崩溃与 localStorage 保护）
- CSS 清扫（死样式/重复选择器/过时注释）；模板检查；删除 v1 文档
- **验收：** `hexo generate` 无错；旧功能逐项可用

### P1 — 全站搜索

- `generate-search-index.js`（索引生成，时区修正）；`search-core.js`（纯函数算法）；`search.js`（header 面板）；layout/index 模板改造；base.css 面板样式
- **验收：** search.json 36 条正确；11 项单测通过

### P2 — MD 展示增强

- `enhance-markdown.js`（mermaid 围栏→tag；math/告警/表格标记）；`mermaid-viewer.js`（懒渲染 + 拖拽/缩放/全屏）；`katex-render.js`；main.js 增 panzoom/图片放大/任务列表；`vendor-assets.js`（分块 ESM 全套复制）；按需注入模板
- **验收：** 14 篇 mermaid 文章全部转换；10 项单测通过；vendor 引用全部可解析

### P3 — 工程与文档

- 依赖 +mermaid/katex；TECH.md 漂移修正（部署对齐 Vercel 实际）；prompts 引用清理；README 更新；PRD/PLAN 合并
- **验收：** 文档与实现一致

## 5. v4 轮次（视觉重塑，2026-12-14）

设计系统由「石板 + 靛蓝」换为「墨与朱」，版式在保留信息架构的前提下重做，功能范围不变。设计规范见 PRD §2–§3。

- **令牌**：暖纸底、墨色字、朱砂为唯一强调色；标题改衬线（中文宋体），正文仍为系统无衬线；色值、语法高亮色、遮罩全部集中到 `variables.css`
- **页首**：站名首字朱砂；当前导航项朱砂下划线；页首改为 sticky；窄屏两行
- **首页**：三栏保留；文章流改为「左日期 + 右正文」条目，首篇放大为头条；信息源改为编号索引（去掉七个彩色圆点）
- **文章页**：三栏与页首同宽（160 / 740 / 220）；头部改为分类 + 日期 → 标题 → 标签，标签从页脚移到头部；h2 上方细线分节；表格改为只有横线；告警块加文字标签
- **列表页**：归档、周报、分类、标签、信息源统一标题区与日期栏
- **分类**：由 2 个（技术/生活）扩为 6 个——AI 工程、工程实践、科研训练、生活、周报、月报；显示名与顺序集中在 `scripts/taxonomy-name.js`，单测守卫文章分类
- **归档**：取消分页与标签筛选，改为单页列出全部文章，年、月各一层原生 `<details>` 折叠（`archive_generator.per_page: 0`）
- **页脚**：三栏版权页
- **条目模板**：`cardHTML` 移入 `list-core.js` 成为可单测的纯函数，与 `index.ejs` / `taxonomy.ejs` 的服务端输出同构

顺带修复的既有缺陷：

| 缺陷 | 根因 | 修复 |
|------|------|------|
| 归档页标签筛选不隐藏条目 | 作者样式 `display:flex` 盖过浏览器默认的 `[hidden]` | 全局 `[hidden] { display: none !important }` |
| 目录高亮对中文标题失效 | 目录链接地址经 `encodeURI` 编码，标题 id 是原文 | `main.js` 比较前先解码 |
| 目录跳转后标题被页首遮住 | 缺滚动偏移 | `h2` / `h3` 加 `scroll-margin-top` |
| 阅读位置指示线不可见 | 只有宽度没有高度 | 补高度与位置 |
| 标题锚点是空链接 | 渲染器输出无内容的 `<a>` | 构建期补 `aria-label` 并移出 Tab 顺序 |
| 主题色在两处硬编码 | 模板脚本与 `main.js` 各写一份 | 统一读 `meta[data-*]` |

**验收：** `hexo clean && hexo generate` 无警告；`node --test` 54 项通过；构建产物结构核对 296 个页面无异常。

## 6. 风险与教训

| 风险/坑 | 应对 |
|---------|------|
| hexo 增量缓存导致新 filter 不执行 | 改动 scripts 后 `hexo clean` 再 generate（缓存键不含脚本变更） |
| hexo 8 generator API 变化 | generator 接收 `locals` 参数（扁平结构：`locals.posts`），非 `this.site.posts` |
| 块级 tag 不生效 | `hexo.extend.tag.register(name, fn, { ends: true })` |
| copywriting 污染图表源码 | mermaid 源码放 `<pre><code>`（copywriting 保护 pre/code 文本节点） |
| mermaid v11 分块 ESM | 入口相对引用 `./chunks/mermaid.esm.min/`，须整套复制（103 文件/3.6MB）；dist 下另两套重复产物不复制 |
| UTC 日期偏移 | `post.date.format('YYYY-MM-DD')`（moment 站点时区）而非 toISOString |
| node 24 的 `--test` 目录参数 | 用 glob：`node --test "tests/*.test.js"` |

## 7. 验收检查清单

- [x] `hexo clean && hexo generate` 无警告无错误
- [x] 21 项单测通过（搜索 11 + 内容增强 10）
- [x] search.json 36 条，日期与文章一致
- [x] 14 篇 mermaid 文章全部转换（viewer 结构 + 按需脚本注入）
- [x] vendor 引用解析（入口 import 的 chunk 全部存在）
- [x] katex 仅在含公式页面注入
- [x] v2 轮次全部验收项（见各里程碑）
- [x] v4：`hexo clean && hexo generate` 无警告无错误
- [x] v4：`node --test` 54 项通过
- [x] v4：构建产物结构核对（页首/页脚/文章页/列表页/按需脚本/目录链接/锚点/体积），296 个页面无异常
- [x] v4：分类 6 个的入口、顺序与篇数核对；归档单页 98 篇，年/月折叠层级与篇数核对
- [ ] v4：浏览器手动验收（用户执行）：首页三栏与头条、标签筛选与分页、搜索面板、目录高亮与跳转、归档筛选、深色模式、窄屏两行页首
- [ ] 浏览器手动验收（用户执行）：搜索面板交互、mermaid 拖拽/缩放/全屏、图片放大、任务列表、旧功能回归
