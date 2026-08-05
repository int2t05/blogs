# PLAN — 实施计划

> 合并自 PLANv2（M1–M3 视觉与阅读基线）与 PLANv3（P0–P3 搜索与 MD 展示增强），全部里程碑已完成。
> 2026-08-05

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
v2 轮次                              v3 轮次
M1 视觉+布局  M2 主页+交互  M3 分发    P0 重构  P1 搜索  P2 MD 展示  P3 工程
─────●───────●───────────●───────●─────────●───────●──────────●───────▶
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

## 5. 风险与教训

| 风险/坑 | 应对 |
|---------|------|
| hexo 增量缓存导致新 filter 不执行 | 改动 scripts 后 `hexo clean` 再 generate（缓存键不含脚本变更） |
| hexo 8 generator API 变化 | generator 接收 `locals` 参数（扁平结构：`locals.posts`），非 `this.site.posts` |
| 块级 tag 不生效 | `hexo.extend.tag.register(name, fn, { ends: true })` |
| copywriting 污染图表源码 | mermaid 源码放 `<pre><code>`（copywriting 保护 pre/code 文本节点） |
| mermaid v11 分块 ESM | 入口相对引用 `./chunks/mermaid.esm.min/`，须整套复制（103 文件/3.6MB）；dist 下另两套重复产物不复制 |
| UTC 日期偏移 | `post.date.format('YYYY-MM-DD')`（moment 站点时区）而非 toISOString |
| node 24 的 `--test` 目录参数 | 用 glob：`node --test "tests/*.test.js"` |

## 6. 验收检查清单

- [x] `hexo clean && hexo generate` 无警告无错误
- [x] 21 项单测通过（搜索 11 + 内容增强 10）
- [x] search.json 36 条，日期与文章一致
- [x] 14 篇 mermaid 文章全部转换（viewer 结构 + 按需脚本注入）
- [x] vendor 引用解析（入口 import 的 chunk 全部存在）
- [x] katex 仅在含公式页面注入
- [x] v2 轮次全部验收项（见各里程碑）
- [ ] 浏览器手动验收（用户执行）：搜索面板交互、mermaid 拖拽/缩放/全屏、图片放大、任务列表、旧功能回归
