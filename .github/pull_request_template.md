## Summary

- 简述本次改动的目的与核心变化。
- 关联 Issue：`Closes #<id>`（如无则删除或标注原因）。

## Evidence

- 本地/CI 验证命令与结果：
  - [ ] `npm run build` 通过
  - [ ] `node --test` 通过
- 说明关键输出或边界覆盖情况（本仓库无需浏览器截图 / Playwright）。

## Code Review（PR 前必审）

- [ ] Standards 轴：符合 [CODING_STANDARDS.md](../../CODING_STANDARDS.md) 与 [AGENTS.md](../../AGENTS.md)
- [ ] Spec 轴：与关联 Issue / 设计文档一致，无未声明的副作用
- [ ] 安全检查：未提交 `.env`、密钥、Cookie 或无关的 `public/` 产物

> 审查结论：（合并前填写）

## Merge Danger

- **部署影响**：本仓库为 public，合并到 `main` 会自动触发 Vercel 生产部署。
- **风险等级**：`低 / 中 / 高`（简述回滚方式与潜在影响，如是否涉及周报管线 `lib/weekly-sources.cjs`、`lib/weekly-terms.json` 或主题核心布局）。
