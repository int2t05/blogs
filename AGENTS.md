# AGENTS.md — 二途序（blogs）

基于 Hexo 8.x 与自定义 `landscape` 主题构建的纯静态个人技术博客。跨仓库协作、PR 与审查规范见 `../AGENTS.md`、[CODING_STANDARDS.md](./CODING_STANDARDS.md) 与 [CLAUDE.md](./CLAUDE.md)。

## 关键目录与入口

- `source/_posts/` — Markdown 正式文章（周报命名 `YYYY-MM-DD-weekly-digest.md`）
- `themes/landscape/` — 自定义主题布局与静态资源
- `scripts/` — 构建期脚本（含周报生成与校验、`taxonomy-name.js`）
- `lib/` — `weekly-sources.cjs`、`weekly-terms.json`
- `tests/` — `node --test` 单元测试（依赖 `public/` 构建产物）
- `docs/` — 产品、技术设计与 [WEEKLY_PROMPT.md](./docs/WEEKLY_PROMPT.md)
- `.github/workflows/` — `ci.yml`、`weekly-blog.yml`、`llm-check.yml`、`deep-module-audit.yml`

## 本仓硬约束

- **公开仓库与部署**：仓库为 **public**，合入 `main` 自动触发 **Vercel** 生产部署。
- **周报任务**：`weekly-blog.yml` 每周日北京时间 10:17 自动触发（14:47 / 20:23 为幂等兜底）；多来源必须用 Markdown bullet 列表换行（`markdown.render.breaks: false`）。
- **无浏览器测试**：禁止引入 Playwright 或浏览器截图步骤；`public/` 与 `db.json` 为构建产物，不入库。

## 验证命令

```bash
npm ci
npm run build
node --test
```
