# AGENTS.md — 二途序（blogs）

基于 Hexo 8.x 与自定义 `landscape` 主题构建的纯静态个人技术博客。

## 关键目录与入口

- `source/_posts/` — Markdown 正式文章（周报命名 `YYYY-MM-DD-weekly-digest.md`）
- `themes/landscape/` — 自定义主题布局（`layout/`）与静态资源（`source/css/`、`source/js/`）
- `scripts/` — 构建期脚本（搜索索引、内容增强、vendor 复制、周报生成与校验、`taxonomy-name.js`）
- `lib/` — 周报数据源与词条配置（`weekly-sources.cjs`、`weekly-terms.json`）
- `tests/` — `node --test` 单元测试（含静态产物校验）
- `docs/` — 产品与技术设计文档（`PRD.md`、`PLAN.md`、`TECH.md`、`RESEARCH.md`、`WEEKLY_PROMPT.md`）
- `.github/workflows/` — `ci.yml`（PR/主分支构建与测试）、`weekly-blog.yml`（周日周报自动生成）、`llm-check.yml`（端点检查）、`deep-module-audit.yml`（每周只读热点扫描）

## 协作与发布规则

- **公开仓库与部署**：本仓库为 **public**；推送 `main` 会自动触发 **Vercel** 生产部署。严禁直推 `main`，所有改动通过临时分支提 PR 合并至 `main`。
- **隐私与安全**：严禁读取、打印或提交任何 `.env`、密钥、Token、Cookie 或未脱敏的私人配置。
- **周报任务**：由 `.github/workflows/weekly-blog.yml` 在每周日北京时间 10:17 自动触发（14:47 / 20:23 为幂等兜底窗口），读取上游产出并维护 `lib/weekly-terms.json` 与 `lib/weekly-sources.cjs` 所定义的数据源与术语规范。
- **无浏览器测试**：测试不需要打开浏览器截图，禁止引入 Playwright 或浏览器截图步骤。
- **生成产物**：`public/` 与 `db.json` 为构建产物/缓存（已在 `.gitignore` 中），提交 PR 前不要遗留未跟踪的脏文件。
- **PR 规范**：按 `.github/pull_request_template.md` 填写 `Summary`、`Evidence`、`Code Review（PR 前必审）` 与 `Merge Danger`，并附 `Closes #<id>`。

## 本地验证命令

```bash
npm ci
npm run build   # 先执行 Hexo 构建（Mermaid 等测试依赖 public/ 产物）
node --test     # 运行全部单元测试
```

## 索引

- 编码规范：[CODING_STANDARDS.md](./CODING_STANDARDS.md)
- PR 模板：[.github/pull_request_template.md](./.github/pull_request_template.md)
- 既有约束：[CLAUDE.md](./CLAUDE.md)
- 周报提示词：[docs/WEEKLY_PROMPT.md](./docs/WEEKLY_PROMPT.md)
