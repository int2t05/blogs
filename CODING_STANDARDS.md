# CODING_STANDARDS.md — 二途序（blogs）

## 架构与代码原则

- **纯静态、零前端框架**：保持 Hexo 8.x + 原生 JS/CSS 架构，不引入运行时前端框架；重型依赖（Mermaid、KaTeX）坚持按需加载。
- **遵循设计文档**：改动前先对照 `docs/`（`PRD.md`、`TECH.md`、`WEEKLY_PROMPT.md`）与 `README.md` 中的设计与性能目标。
- **注释注重 Why**：关键逻辑、构建期转换、兼容性处理与边界条件需补充简洁注释，说明“为什么这样做（why to do）”而非复述代码字面含义。
- **最小改动**：只修改与当前任务直接相关的文件，不顺带重写无关模块或主题样式。

## 数据与周报规范

- **分类登记**：新增或调整文章分类时，必须在 `scripts/taxonomy-name.js` 登记 slug 与显示名；`node --test` 会校验文章分类合法性。
- **周报数据源与词条**：周报生成脚本依赖 `lib/weekly-sources.cjs` 与 `lib/weekly-terms.json`。调整来源、术语链接或提示词时，须与 `docs/WEEKLY_PROMPT.md` 保持一致。
- **图片外链**：文章图片使用图床 URL，不向仓库提交大图或本地截图资源。
- **密钥隔离**：禁止在源码、测试、文档或工作流日志中硬编码或打印 `OPENAI_API_KEY`、`OPENAI_BASE_URL`、`OPENAI_MODEL` 等凭据。

## 测试与验证

- **构建优先**：`npm run build`（即 `npx hexo generate`）必须先于 `node --test` 执行，因为部分渲染测试直接读取 `public/` 中的生成产物。
- **禁止浏览器截图测试**：所有验证保持在 Node / `jsdom` / 静态产物层面，**不跑 Playwright 或浏览器截图**。
- **纯函数可测**：主题脚本中的过滤、分页与搜索逻辑保持纯函数拆分（如 `list-core.js`、`search-core.js`），便于 `node --test` 直接覆盖。
