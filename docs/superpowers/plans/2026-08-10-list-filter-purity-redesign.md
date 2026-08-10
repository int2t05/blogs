# 首页列表重构 + 筛选修复 + HIG 审计 + 纯净化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 根治首页/归档页标签筛选 bug（过滤先于分页），首页改 JSON 驱动数字无刷新分页 + 单列紧凑布局，按 Apple HIG 审计微调，全项目纯净化（删过期文档、令牌化、脚本审查、补测试）。

**Architecture:** 复用现有 `search.json`（全站文章元数据）作为列表数据源，新增 `list-core.js`（纯函数，UMD 双环境，node 可单测）做过滤/分页/页码序列，`list.js` 做 DOM 渲染与 history。过滤在数据层先于分页发生——这是筛选 bug 的根治。EJS 服务端渲染首屏作为无 JS 兜底。

**Tech Stack:** Hexo 8.x、EJS 模板、原生 JS（无框架）、CSS 自定义属性、`node --test` 单测。

**Spec:** `docs/superpowers/specs/2026-08-10-list-filter-purity-redesign-design.md`

## Global Constraints

- 纯静态，零前端框架；所有交互手写原生 JS；第三方库（mermaid/katex）仅按需加载，不计首屏。
- 算法与构建期转换逻辑为纯函数，node 可单测；**测试不开浏览器、不用 playwright**（CLAUDE.md 项目约束）。
- 设计令牌唯一真相来源为 `themes/landscape/source/css/variables.css`；其他 CSS 不写死任何色值或字号（纯净原则）。
- 视觉身份：石板+靛蓝（`--color-primary: #5b7ab8`，`--color-canvas: #f4f5f7`），不替换。
- 注释只解释 why，不重复 what；中文注释齐整。
- 每完成任务由用户审计后再 push（CLAUDE.md）。
- 源 frontmatter 标签大小写不一属既有数据问题，本次不清洗，但过滤层须容忍（大小写不敏感）。
- Hexo 测试运行命令：`npx node --test tests/`。
- 本地预览：`npx hexo server`（端口 4000）；构建：`npx hexo generate`。

---

## File Structure

| 文件 | 操作 | 职责 |
|------|------|------|
| `themes/landscape/source/js/list-core.js` | 创建 | 过滤/分页/页码序列纯函数（UMD 双环境） |
| `themes/landscape/source/js/list.js` | 创建 | 首页 DOM 渲染 + 事件 + history |
| `themes/landscape/layout/index.ejs` | 重写 | 单列布局 + 顶部标签栏 + 列表/分页容器 + 服务端首屏 |
| `themes/landscape/layout/archive.ejs` | 修改 | 动态标签栏（删硬编码 3 按钮） |
| `themes/landscape/layout/layout.ejs` | 修改 | 接入 list-core.js / list.js（首页） |
| `themes/landscape/source/js/main.js` | 修改 | 移除旧 filterByTag/initTagFilter；归档过滤改读动态栏 + 隐藏空年月 |
| `themes/landscape/source/css/post-list.css` | 重写 | 紧凑卡片 + 顶部筛选栏 + 数字分页 |
| `themes/landscape/source/css/base.css` | 修改 | 删 .home-* 孤儿；令牌化硬编码 |
| `themes/landscape/source/css/variables.css` | 修改 | 补 --color-on-primary / --color-on-dark |
| `tests/list-core.test.js` | 创建 | list-core 纯函数单测 |
| `docs/ui.md` | 删除 | 奶油珊瑚系统 ≠ 实现（文档-实现脱节） |
| `docs/PRD.md` | 修改 | §2.1/§3.1 同步新架构，移除 ui.md 引用 |
| `scripts/*.js` | 审查 | 死代码/命名/why 注释（code-lang-badge.js / strip-html-wrapper.js 注释英中混用，统一中文） |
| `dictionary.json` | 删除 | 空文件残留（`{}`，无用） |

**边界说明**：`list-core.js`（纯函数，无 DOM）与 `list.js`（DOM 层）分离——前者 node 可单测，后者手动验证。两者通过 `window.ListCore` 接口耦合。`search.json` 由现有 `generate-search-index.js` 产出，列表与搜索共用，不新建索引。

---

## Task 1: list-core.js 纯函数 + 单测（TDD）

**Files:**
- Create: `themes/landscape/source/js/list-core.js`
- Test: `tests/list-core.test.js`

**Interfaces:**
- Consumes: `search.json` 数组项 `{title, url, date, tags[], excerpt}`（由 `generate-search-index.js` 产出，字段定义见 `scripts/generate-search-index.js:14-21`）
- Produces: `window.ListCore`（浏览器）/ `module.exports`（node）含 `filterByTag(posts, tag)`、`paginate(posts, page, perPage)`、`pageRange(current, total)`、`collectTags(posts)`

- [ ] **Step 1: Write the failing tests**

Create `tests/list-core.test.js`:

```js
/* ============================================================
 * list-core.test.js — 列表过滤/分页纯函数单测（node --test，无需浏览器）
 * 运行：npx node --test tests/
 * ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert');
const { filterByTag, paginate, pageRange, collectTags } =
  require('../themes/landscape/source/js/list-core.js');

/* 构造与 search.json 同结构的测试索引 */
const posts = [
  { title: 'A', url: '/a/', date: '2026-08-01', tags: ['blog', 'agent'], excerpt: '' },
  { title: 'B', url: '/b/', date: '2026-07-01', tags: ['news', 'AI'], excerpt: '' },
  { title: 'C', url: '/c/', date: '2026-06-01', tags: ['blog', 'llm'], excerpt: '' },
  { title: 'D', url: '/d/', date: '2026-05-01', tags: ['github'], excerpt: '' },
  { title: 'E', url: '/e/', date: '2026-04-01', tags: ['AI', 'agent'], excerpt: '' },
];

test('filterByTag：空标签返回全部副本', () => {
  assert.strictEqual(filterByTag(posts, '').length, 5);
  assert.strictEqual(filterByTag(posts, null).length, 5);
  // 不污染原数组
  assert.strictEqual(filterByTag(posts, 'blog').length, 2);
  assert.strictEqual(posts.length, 5);
});

test('filterByTag：大小写不敏感（容忍源数据 AI/ai 混用）', () => {
  assert.strictEqual(filterByTag(posts, 'ai').length, 2); // B, E
  assert.strictEqual(filterByTag(posts, 'AI').length, 2);
});

test('filterByTag：精确按标签数组包含判定', () => {
  const hits = filterByTag(posts, 'agent');
  assert.deepStrictEqual(hits.map((p) => p.title), ['A', 'E']);
});

test('filterByTag：不存在的标签返回空数组', () => {
  assert.deepStrictEqual(filterByTag(posts, 'rust'), []);
});

test('paginate：返回切片与总数', () => {
  const r = paginate(posts, 1, 2);
  assert.strictEqual(r.items.length, 2);
  assert.strictEqual(r.items[0].title, 'A');
  assert.strictEqual(r.total, 3);
});

test('paginate：第二页', () => {
  const r = paginate(posts, 2, 2);
  assert.strictEqual(r.items[0].title, 'C');
  assert.strictEqual(r.total, 3);
});

test('paginate：超出范围的页返回空 items', () => {
  const r = paginate(posts, 99, 2);
  assert.deepStrictEqual(r.items, []);
  assert.strictEqual(r.total, 3);
});

test('paginate：page 从 1 开始，非正数兜底为 1', () => {
  assert.strictEqual(paginate(posts, 0, 2).items[0].title, 'A');
  assert.strictEqual(paginate(posts, -1, 2).items[0].title, 'A');
});

test('pageRange：总页数 ≤ 7 全显', () => {
  assert.deepStrictEqual(pageRange(1, 5), [1, 2, 3, 4, 5]);
  assert.deepStrictEqual(pageRange(3, 7), [1, 2, 3, 4, 5, 6, 7]);
});

test('pageRange：总页数 > 7，当前页靠前带右侧省略号', () => {
  // current=2：1 2 3 … 20
  assert.deepStrictEqual(pageRange(2, 20), [1, 2, 3, '...', 20]);
});

test('pageRange：总页数 > 7，当前页靠后带左侧省略号', () => {
  // current=19：1 … 18 19 20
  assert.deepStrictEqual(pageRange(19, 20), [1, '...', 18, 19, 20]);
});

test('pageRange：总页数 > 7，当前页居中双侧省略号', () => {
  // current=10：1 … 9 10 11 … 20
  assert.deepStrictEqual(pageRange(10, 20), [1, '...', 9, 10, 11, '...', 20]);
});

test('pageRange：current=1 且 total>7', () => {
  assert.deepStrictEqual(pageRange(1, 20), [1, 2, 3, '...', 20]);
});

test('collectTags：聚合全部标签 + 文章数，大小写合并', () => {
  const tags = collectTags(posts);
  // AI 与 ai 合并为 AI（取首次出现形式），blog×2, agent×2, AI×2, news×1, llm×1, github×1
  const ai = tags.find((t) => t.name.toLowerCase() === 'ai');
  assert.ok(ai);
  assert.strictEqual(ai.count, 2);
  const blog = tags.find((t) => t.name === 'blog');
  assert.strictEqual(blog.count, 2);
});

test('collectTags：按文章数降序，同数按名字字母序', () => {
  const tags = collectTags(posts);
  // blog(2) 与 AI(2) 与 agent(2) 同数；字母序 agent < blog < ... 但 AI 大写在前
  // 约定：count 降序优先，同 count 按 name 小写字母序
  const names = tags.map((t) => t.name.toLowerCase());
  assert.strictEqual(names[0], 'agent'); // count 2, alpha first
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx node --test tests/list-core.test.js`
Expected: FAIL — `Cannot find module '../themes/landscape/source/js/list-core.js'`

- [ ] **Step 3: Implement list-core.js**

Create `themes/landscape/source/js/list-core.js`:

```js
/* ============================================================
 * list-core.js — 列表过滤/分页纯函数（浏览器 / node 双环境）
 *
 * 设计决策（why）：
 * - 算法与 DOM 分离成独立文件：node 可直接 require 做单测，
 *   无需打开浏览器（项目测试约束）。模式仿 search-core.js。
 * - 过滤先于分页：这是筛选 bug 的根治——旧实现在服务端分页的
 *   DOM 子集上做 hidden 过滤，跨页文章根本不在 DOM 里，筛不出来。
 *   这里在数据层先 filter 再 paginate，DOM 层只渲染结果。
 * - 大小写不敏感：容忍源 frontmatter 标签大小写不一（AI/ai），
 *   与 search-core.js 的 fieldHit 语义一致。
 * ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api; // node：供单测引用
  } else {
    root.ListCore = api; // 浏览器：供 list.js 引用
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* 过滤：空/null 标签返回全部副本（不污染原数组）。
   * 大小写不敏感——源标签可能 AI/ai 混用 */
  function filterByTag(posts, tag) {
    if (!tag) return posts.slice();
    const lower = tag.toLowerCase();
    return posts.filter((p) =>
      (p.tags || []).some((t) => t.toLowerCase() === lower)
    );
  }

  /* 分页：page 从 1 开始，非正数兜底为 1。
   * 返回 { items, total }——total 供页码栏渲染 */
  function paginate(posts, page, perPage) {
    const safePage = Math.max(1, page || 1);
    const total = Math.ceil(posts.length / perPage) || 1;
    const start = (safePage - 1) * perPage;
    return { items: posts.slice(start, start + perPage), total };
  }

  /* 数字页码序列：总页数 ≤ 7 全显；否则当前页居中 + 省略号。
   * 省略号用字符串 '...'，DOM 层据此渲染不可点占位 */
  function pageRange(current, total) {
    if (total <= 7) return range(1, total);
    if (current <= 3) return [1, 2, 3, '...', total];
    if (current >= total - 2) return [1, '...', total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  /* 聚合全部标签 + 文章数，大小写合并（取首次出现的大小写形式）。
   * 排序：文章数降序，同数按 name 小写字母序。
   * 供标签栏动态生成，与列表数据同源（不依赖服务端 site.tags） */
  function collectTags(posts) {
    const map = new Map(); // key = 小写名，value = { name, count }
    posts.forEach((p) => {
      (p.tags || []).forEach((t) => {
        const key = t.toLowerCase();
        const existing = map.get(key);
        if (existing) existing.count++;
        else map.set(key, { name: t, count: 1 });
      });
    });
    return Array.from(map.values()).sort((a, b) =>
      b.count !== a.count ? b.count - a.count : a.name.localeCompare(b.name)
    );
  }

  function range(start, end) {
    const out = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  return { filterByTag, paginate, pageRange, collectTags };
});
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx node --test tests/list-core.test.js`
Expected: PASS — all 15 tests green.

- [ ] **Step 5: Run full test suite to confirm no regression**

Run: `npx node --test tests/`
Expected: PASS — list-core + search-core + enhance-markdown + mermaid-viewer all green.

- [ ] **Step 6: Commit**

```bash
git add themes/landscape/source/js/list-core.js tests/list-core.test.js
git commit -m "$(cat <<'EOF'
feat: add list-core pure functions for filter/paginate/pageRange

TDD-built UMD dual-environment module (node + browser), tested via
node --test. Filtering happens before pagination at the data layer —
root fix for the tag-filter bug where cross-page posts were invisible.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: variables.css 补缺失令牌

**Files:**
- Modify: `themes/landscape/source/css/variables.css`

**Interfaces:**
- Produces: `--color-on-primary`（主色按钮上的文字色）、`--color-on-dark`（暗面文字色）——供后续 Task 的 CSS 引用，消除 `#fff` 硬编码

- [ ] **Step 1: Add on-primary / on-dark tokens to light and dark schemes**

In `themes/landscape/source/css/variables.css`, find the `:root` block. After `--color-hairline: #dfe1e6;` add:

```css
  --color-on-primary:        #ffffff;
  --color-on-dark:           #eceef2;
```

Then in the `html[data-theme="dark"]` block, after `--color-hairline: #2c2e36;` add:

```css
  --color-on-primary:        #1a1c20;
  --color-on-dark:           #eceef2;
```

**Why**: 浅色模式主色按钮 `#5b7ab8` 上用白字；深色模式主色 `#7d9ad4` 变浅，按钮应反转为深字（`#1a1c20`）保证对比度。当前 active 态写死 `#fff` 在深色主色上对比不足。`--color-on-dark` 为未来暗面组件预留（当前 footer 等未用，但令牌先立）。

- [ ] **Step 2: Verify build still works**

Run: `npx hexo generate 2>&1 | tail -5`
Expected: build succeeds, no CSS errors.

- [ ] **Step 3: Commit**

```bash
git add themes/landscape/source/css/variables.css
git commit -m "$(cat <<'EOF'
feat(tokens): add --color-on-primary / --color-on-dark

Replaces hardcoded #fff on active states; dark-mode primary is light
so its on-color must invert to dark ink for contrast.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: post-list.css 重写（紧凑卡片 + 顶部栏 + 数字分页）

**Files:**
- Modify: `themes/landscape/source/css/post-list.css`

**Interfaces:**
- Consumes: `--color-on-primary`（Task 2）、现有间距/圆角/字体令牌
- Produces: `.post-list`、`.post-card`（紧凑）、`.tag-filter-bar`（顶部横栏）、`.pagination`（数字页码）、`.pagination-link`/`.pagination-ellipsis`/`.pagination-active` 样式，供 Task 5 的 index.ejs 和 Task 4 的 list.js 渲染目标使用

- [ ] **Step 1: Rewrite post-list.css**

Replace the entire contents of `themes/landscape/source/css/post-list.css` with:

```css
/* ═══════════════════════════════════════════════
   文章列表 — 顶部标签筛选栏、紧凑卡片、数字分页
   设计基准：Apple HIG Clarity / Deference / Consistency
   ═══════════════════════════════════════════════ */

/* ── 顶部标签筛选栏（横向，单列布局专属） ── */
.tag-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-xl);
}

.tag-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-medium);
  color: var(--color-muted);
  background: var(--color-surface-card);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-full);
  padding: var(--spacing-xs) var(--spacing-md);
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
  line-height: 1.4;
}

.tag-filter-btn:hover {
  color: var(--color-ink);
  border-color: var(--color-muted);
}

/* 激活态：主色底 + on-primary 字色（深色模式自动反转） */
.tag-filter-btn.active {
  background: var(--color-primary);
  color: var(--color-on-primary);
  border-color: var(--color-primary);
}

.tag-count {
  font-size: var(--text-caption);
  opacity: 0.7;
}

/* ── 文章列表容器 ── */
.post-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

/* ── 紧凑卡片：标题 + 日期/标签同行 + 摘要 2 行截断 ── */
.post-card {
  background: var(--color-surface-card);
  border-radius: var(--rounded-lg);
  padding: var(--spacing-md) var(--spacing-lg);
  transition: background 0.15s;
}

.post-card:hover {
  background: var(--color-hairline);
}

.post-card-title {
  font-family: var(--font-display);
  font-size: var(--text-h3);
  font-weight: var(--weight-normal);
  line-height: var(--leading-snug);
  margin: 0 0 var(--spacing-xs);
  letter-spacing: -0.01em; /* serif 负字距，编辑感 */
}

.post-card-title a {
  color: var(--color-ink);
  text-decoration: none;
}

.post-card-title a:hover {
  color: var(--color-primary);
  text-decoration: none;
}

/* 日期 + 标签同行：muted，非交互（交互在顶部栏） */
.post-card-meta {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--spacing-xs) var(--spacing-sm);
  font-family: var(--font-code);
  font-size: var(--text-caption);
  color: var(--color-muted);
  margin-bottom: var(--spacing-sm);
}

/* 摘要 2 行截断：Progressive Disclosure */
.post-card-excerpt {
  font-size: var(--text-caption);
  color: var(--color-body);
  line-height: var(--leading-body);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ── 数字分页 ── */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-2xl);
  padding-top: var(--spacing-xl);
  border-top: 1px solid var(--color-hairline);
}

.pagination-link,
.pagination-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 0 var(--spacing-sm);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: var(--weight-medium);
  color: var(--color-muted);
  background: var(--color-surface-card);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.pagination-link:hover {
  color: var(--color-ink);
  border-color: var(--color-muted);
}

.pagination-ellipsis {
  background: none;
  border: none;
  cursor: default;
  color: var(--color-muted);
}

/* 当前页：主色底高亮 */
.pagination-active {
  background: var(--color-primary);
  color: var(--color-on-primary);
  border-color: var(--color-primary);
  cursor: default;
}

.pagination-active:hover {
  color: var(--color-on-primary);
  border-color: var(--color-primary);
}

/* 首末页禁用：降透明度 + aria-disabled */
.pagination-link[aria-disabled="true"] {
  opacity: 0.4;
  cursor: not-allowed;
  pointer-events: none;
}

/* ── 列表切换淡入（HIG Feedback） ── */
.post-list.fade-in {
  animation: list-fade 0.15s ease-out;
}

@keyframes list-fade {
  from { opacity: 0; }
  to   { opacity: 1; }
}

/* ── 文章卡片键盘焦点 ── */
.post-card:focus,
.post-card.focused {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* ═══════════════════════════════════════════════
   响应式
   ═══════════════════════════════════════════════ */
@media (max-width: 768px) {
  .post-card {
    padding: var(--spacing-md);
  }

  .post-card-title {
    font-size: var(--text-h3);
  }

  .tag-filter-bar {
    gap: var(--spacing-xs);
    margin-bottom: var(--spacing-lg);
  }

  /* 触控目标 ≥ 44px（HIG） */
  .tag-filter-btn {
    min-height: 44px;
    padding: var(--spacing-sm) var(--spacing-md);
  }

  .pagination-link,
  .pagination-ellipsis {
    min-width: 44px;
    height: 44px;
  }
}
```

- [ ] **Step 2: Verify build works**

Run: `npx hexo generate 2>&1 | tail -5`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add themes/landscape/source/css/post-list.css
git commit -m "$(cat <<'EOF'
refactor(css): rewrite post-list for compact cards + numeric pagination

Single-column dense cards, top tag filter bar, numeric pagination with
ellipsis, 2-line excerpt clamp, 44px touch targets on mobile. All values
tokenized (no hardcoded hex/sizes). HIG Clarity/Deference/Consistency.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: list.js DOM 渲染 + history

**Files:**
- Create: `themes/landscape/source/js/list.js`

**Interfaces:**
- Consumes: `window.ListCore`（Task 1：`filterByTag`/`paginate`/`pageRange`/`collectTags`）、`/search.json`（由 `generate-search-index.js` 产出）
- Produces: 渲染 `#post-list`（卡片）、`#tag-filter-bar`（标签栏）、`#pagination`（分页条）；管理 URL `?tag=&page=`

**DOM 契约**（Task 5 的 index.ejs 必须提供这些容器与首屏结构）：
- `#tag-filter-bar` — 标签栏容器（list.js 填充按钮）
- `#post-list` — 卡片列表容器（list.js 替换内容）
- `#pagination` — 分页条容器（list.js 填充页码）
- 服务端首屏：index.ejs 渲染第 1 页卡片进 `#post-list`，list.js 加载后接管替换

- [ ] **Step 1: Create list.js**

Create `themes/landscape/source/js/list.js`:

```js
/* ============================================================
 * list.js — 首页列表 DOM 渲染 + 事件 + history
 *
 * 依赖：ListCore（list-core.js，过滤/分页纯函数）、search.json
 *
 * 数据流：fetch search.json → 读 URL(tag/page) → filter → paginate → 渲染
 * 交互：点标签/页码 → 更新状态 → 渲染 → pushState；popstate → 渲染
 * 无 JS 兜底：index.ejs 服务端渲染首屏，本脚本加载后接管
 * ============================================================ */
(function () {
  'use strict';

  if (!window.ListCore) return; // list-core 未加载则保持服务端首屏

  var PER_PAGE = 10;
  var bar = document.getElementById('tag-filter-bar');
  var list = document.getElementById('post-list');
  var pager = document.getElementById('pagination');
  if (!list) return; // 非首页不装配

  var allPosts = null;

  /* ── HTML 转义：标签/标题可能含 < &，防 XSS ── */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── 卡片 HTML ── */
  function cardHTML(p) {
    var tags = (p.tags || []).join(' · ');
    return '<article class="post-card" data-permalink="' + esc(p.url) + '" tabindex="0">' +
      '<h2 class="post-card-title"><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></h2>' +
      '<div class="post-card-meta">' +
        '<time datetime="' + esc(p.date) + '">' + esc(p.date) + '</time>' +
        (tags ? '<span class="sep">·</span><span class="tag-chip">' + esc(tags) + '</span>' : '') +
      '</div>' +
      (p.excerpt ? '<p class="post-card-excerpt">' + esc(p.excerpt) + '</p>' : '') +
    '</article>';
  }

  /* ── 标签栏 HTML：含 All + 各标签 ── */
  function barHTML(activeTag, tags) {
    var html = btnHTML('', 'All', allPosts.length, activeTag);
    tags.forEach(function (t) {
      html += btnHTML(t.name, t.name, t.count, activeTag);
    });
    return html;
  }

  function btnHTML(tag, label, count, activeTag) {
    var isActive = (tag || '') === (activeTag || '');
    return '<button class="tag-filter-btn' + (isActive ? ' active' : '') + '" ' +
      'data-tag="' + esc(tag) + '" aria-pressed="' + isActive + '">' +
      esc(label) + '<span class="tag-count">' + count + '</span>' +
    '</button>';
  }

  /* ── 分页条 HTML ── */
  function pagerHTML(current, total, tag) {
    if (total <= 1) return '';
    var range = ListCore.pageRange(current, total);
    var html = '';
    html += navBtn('‹', current - 1, current > 1, '上一页', tag);
    range.forEach(function (item) {
      if (item === '...') {
        html += '<span class="pagination-ellipsis">…</span>';
      } else {
        var isActive = item === current;
        // 当前页用 aria-current 标记（语义正确），不用 aria-disabled——
        // CSS [aria-disabled] 会降透明度，会错误压暗高亮的当前页。
        // 点击拦截在 onClick 里按 .pagination-active 判定。
        html += '<a class="pagination-link' + (isActive ? ' pagination-active' : '') + '" ' +
          'href="' + pageHref(tag, item) + '" data-page="' + item + '" ' +
          (isActive ? 'aria-current="page"' : 'aria-label="第 ' + item + ' 页"') +
          '>' + item + '</a>';
      }
    });
    html += navBtn('›', current + 1, current < total, '下一页', tag);
    return html;
  }

  function navBtn(sym, page, enabled, label, tag) {
    return '<a class="pagination-link"' + (enabled ? '' : ' aria-disabled="true"') +
      ' href="' + (enabled ? pageHref(tag, page) : '#') + '" data-page="' + page + '"' +
      ' aria-label="' + label + '">' + sym + '</a>';
  }

  function pageHref(tag, page) {
    var q = '';
    if (tag) q += 'tag=' + encodeURIComponent(tag) + '&';
    q += 'page=' + page;
    return location.pathname + '?' + q;
  }

  /* ── 主渲染：filter → paginate → 注入 ── */
  function render(tag, page) {
    var filtered = ListCore.filterByTag(allPosts, tag);
    var pag = ListCore.paginate(filtered, page, PER_PAGE);

    list.innerHTML = pag.items.map(cardHTML).join('');
    list.classList.remove('fade-in');
    void list.offsetWidth; // 重启动画
    list.classList.add('fade-in');

    if (bar) bar.innerHTML = barHTML(tag, ListCore.collectTags(allPosts));
    if (pager) pager.innerHTML = pagerHTML(page, pag.total, tag);

    if (pag.items.length === 0) {
      list.innerHTML = '<p class="post-list-empty">没有符合条件的文章。</p>';
    }
  }

  /* ── 状态读取/写入 URL ── */
  function readState() {
    var tag = new URLSearchParams(location.search).get('tag') || '';
    var page = parseInt(new URLSearchParams(location.search).get('page'), 10) || 1;
    return { tag: tag, page: page };
  }

  function pushState(tag, page) {
    var url = location.pathname;
    var params = [];
    if (tag) params.push('tag=' + encodeURIComponent(tag));
    params.push('page=' + page);
    if (params.length) url += '?' + params.join('&');
    history.pushState({ tag: tag, page: page }, '', url);
  }

  /* ── 事件委托：标签栏 + 分页条 ── */
  function onClick(e) {
    var tagBtn = e.target.closest('.tag-filter-btn');
    if (tagBtn) {
      e.preventDefault();
      var tag = tagBtn.dataset.tag;
      pushState(tag, 1); // 切标签回到第 1 页
      render(tag, 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    var pageLink = e.target.closest('.pagination-link');
    if (pageLink && !pageLink.classList.contains('pagination-active') &&
        !pageLink.getAttribute('aria-disabled')) {
      e.preventDefault();
      var st = readState();
      var page = parseInt(pageLink.dataset.page, 10) || 1;
      pushState(st.tag, page);
      render(st.tag, page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ── 装配 ── */
  document.addEventListener('click', onClick, false);
  window.addEventListener('popstate', function () {
    var st = readState();
    render(st.tag, st.page);
  });

  /* fetch 索引后首屏渲染 */
  fetch('/search.json').then(function (r) { return r.json(); }).then(function (data) {
    allPosts = data;
    var st = readState();
    render(st.tag, st.page);
  }).catch(function () {
    /* fetch 失败则保持服务端首屏，不接管 */
  });
})();
```

- [ ] **Step 2: Verify build works**

Run: `npx hexo generate 2>&1 | tail -5`
Expected: build succeeds, `public/js/list.js` generated.

- [ ] **Step 3: Commit**

```bash
git add themes/landscape/source/js/list.js
git commit -m "$(cat <<'EOF'
feat: add list.js for client-side list rendering + history

Fetches search.json, renders tag bar + cards + numeric pagination,
manages ?tag=&page= via pushState/popstate. Graceful no-JS fallback:
server-rendered first page stays visible if fetch fails.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: index.ejs 重写（单列 + 顶部栏 + 服务端首屏）

**Files:**
- Modify: `themes/landscape/layout/index.ejs`

**Interfaces:**
- Consumes: Task 4 的 DOM 契约（`#tag-filter-bar`/`#post-list`/`#pagination`）、Hexo `page.posts`（服务端首屏，无 JS 兜底）
- Produces: 服务端渲染的第 1 页卡片（SEO + 无 JS 可用），list.js 接管后替换

- [ ] **Step 1: Rewrite index.ejs**

Replace the entire contents of `themes/landscape/layout/index.ejs` with:

```ejs
<!-- 作者卡片 -->
<% if (theme.author) { %>
<section class="author-card">
  <% if (theme.author.avatar) { %>
    <img class="author-avatar" src="<%= theme.author.avatar %>" alt="<%= theme.author.name %>" width="72" height="72">
  <% } %>
  <h2 class="author-name"><%= theme.author.name %></h2>
  <% if (theme.author.bio) { %>
    <p class="author-bio"><%= theme.author.bio %></p>
  <% } %>
</section>

<div class="author-social">
  <%
    var icons = { GitHub: '&#x25C6;', Email: '&#x2709;', RSS: '&#x21BB;' };
    if (theme.social) {
      for (var label in theme.social) {
        var url = theme.social[label];
        var display = url.replace('https://', '').replace('mailto:', '');
  %>
      <a class="social-link" href="<%= url %>">
        <span class="social-icon"><%- icons[label] || '&#x25CF;' %></span>
        <span><%= display %></span>
      </a>
  <%  }
    } %>
  <a class="social-link" href="/atom.xml">
    <span class="social-icon"><%- icons.RSS %></span>
    <span>/atom.xml</span>
  </a>
</div>
<% } %>

<!-- 顶部标签筛选栏：list.js 动态填充按钮；无 JS 时为空（首屏全量） -->
<div class="tag-filter-bar" id="tag-filter-bar"></div>

<!-- 文章列表：服务端渲染首屏兜底，list.js 加载后替换 -->
<div class="post-list" id="post-list">
  <% page.posts.each(function(post){ %>
    <article class="post-card" data-permalink="<%= url_for(post.path) %>" tabindex="0">
      <h2 class="post-card-title">
        <a href="<%= url_for(post.path) %>"><%= post.title %></a>
      </h2>
      <div class="post-card-meta">
        <time datetime="<%= date(post.date, 'YYYY-MM-DD') %>"><%= date(post.date, 'YYYY-MM-DD') %></time>
        <% if (post.tags.length) { %>
          <span class="sep">·</span>
          <span class="tag-chip"><%- post.tags.map(t => t.name).join(' · ') %></span>
        <% } %>
      </div>
      <% if (post.excerpt) { %>
        <p class="post-card-excerpt"><%= post.excerpt %></p>
      <% } %>
    </article>
  <% }); %>
</div>

<!-- 数字分页：list.js 动态填充；无 JS 时降级为 Hexo 默认链接 -->
<nav class="pagination" id="pagination" aria-label="文章分页">
  <% if (page.prev || page.next) { %>
    <% if (page.prev) { %>
      <a class="pagination-link" href="<%= url_for(page.prev_link) %>" rel="prev" aria-label="上一页">‹</a>
    <% } %>
    <% if (page.next) { %>
      <a class="pagination-link" href="<%= url_for(page.next_link) %>" rel="next" aria-label="下一页">›</a>
    <% } %>
  <% } %>
</nav>
```

- [ ] **Step 2: Verify build + serve**

Run: `npx hexo generate 2>&1 | tail -3 && npx hexo server &`
Expected: build succeeds; server starts on :4000. Visit `http://localhost:4000/` — first page cards render server-side, tag bar empty (list.js not yet wired in layout.ejs until Task 6).

- [ ] **Step 3: Stop server and commit**

```bash
kill %1 2>/dev/null
git add themes/landscape/layout/index.ejs
git commit -m "$(cat <<'EOF'
refactor(index): single-column layout + top tag bar + server-rendered fallback

Removes right sidebar; single 720px column. Server renders first page as
no-JS fallback + SEO; list.js (wired next) takes over on load. Cards now
compact: title + date/tags row + 2-line excerpt.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: layout.ejs 接入 list-core.js / list.js（首页）

**Files:**
- Modify: `themes/landscape/layout/layout.ejs:98-100`

**Interfaces:**
- Consumes: Task 1/4 的 JS 文件
- Produces: 首页（`page.__index`）加载 list-core + list；其他页面不加载

- [ ] **Step 1: Wire list scripts for index pages only**

In `themes/landscape/layout/layout.ejs`, find the script block (around line 98-100):

```ejs
  <script src="/js/search-core.js"></script>
  <script src="/js/search.js"></script>
  <script src="/js/main.js"></script>
```

Replace with:

```ejs
  <script src="/js/search-core.js"></script>
  <script src="/js/search.js"></script>
  <% if (page.__index) { %>
  <script src="/js/list-core.js"></script>
  <script src="/js/list.js"></script>
  <% } %>
  <script src="/js/main.js"></script>
```

**Why**：list 脚本仅首页需要，按需加载避免其他页面多拉两个文件。`page.__index` 是 Hexo 标识首页分页页（`/`、`/page/2/`）的内置标志。

- [ ] **Step 2: Verify end-to-end**

Run: `npx hexo clean && npx hexo generate 2>&1 | tail -3 && npx hexo server &`
Visit `http://localhost:4000/`:
- Expected: tag filter bar populates with all tags + counts.
- Click "news" → list shows all news posts across pagination (root bug fix).
- Click page 2 → no full reload, URL becomes `?page=2`, list swaps with fade.
- Browser back → previous state restored.
- Disable JS → first page cards + ‹ › links still work.

- [ ] **Step 3: Stop server and commit**

```bash
kill %1 2>/dev/null
git add themes/landscape/layout/layout.ejs
git commit -m "$(cat <<'EOF'
feat(layout): wire list-core.js + list.js on index pages

Loaded only on page.__index to avoid extra fetch on other pages.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: main.js 移除旧标签过滤 + 归档过滤增强

**Files:**
- Modify: `themes/landscape/source/js/main.js`

**Interfaces:**
- Consumes: 归档页 DOM（`.tag-filter-bar` 含动态生成的 `.tag-filter-btn`、`.archive-item` 带 `data-tags`、`.archive-year`/`.archive-month` 标题）
- Produces: 归档页标签过滤（含隐藏空年月标题）；移除旧的首页 `filterByTag`/`initTagFilter`

- [ ] **Step 1: Remove home tag-filter code, keep archive filtering**

In `themes/landscape/source/js/main.js`, replace the tag-filter section (lines 45-64):

```js
  /* ---------- 标签过滤（首页卡片 / 归档行 / 侧边栏按钮） ---------- */
  function filterByTag(tag) {
    const matched = (el) => (el.dataset.tags || '').split(',').indexOf(tag) !== -1;
    // tag 为空表示"全部"，取消隐藏；archive 页卡片无 data-tags 属性，须防御
    $$('.post-card').forEach((card) => { card.hidden = !!tag && !matched(card); });
    $$('.archive-item').forEach((item) => { item.hidden = !!tag && !matched(item); });
    $$('.tag-filter-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tag === tag);
    });
    // 标签状态写入 URL，刷新/分享后仍可恢复
    try {
      history.pushState(null, '', location.pathname + (tag ? '?tag=' + encodeURIComponent(tag) : ''));
    } catch (e) { /* 部分浏览器对 file:// 等场景禁止改 URL */ }
  }

  /* 从 URL 恢复上次的标签过滤状态 */
  function initTagFilter() {
    const m = location.search.match(/[?&]tag=([^&]*)/);
    if (m) filterByTag(decodeURIComponent(m[1]));
  }
```

with:

```js
  /* ---------- 归档页标签过滤 ----------
   * 仅归档页：全量文章已在 DOM，按 data-tags 过滤 .archive-item，
   * 并隐藏过滤后无可见项的年/月标题。
   * 首页列表过滤已由 list.js（数据层 filter→paginate）接管。 */
  function filterArchiveByTag(tag) {
    const matched = (el) => (el.dataset.tags || '').split(',').indexOf(tag) !== -1;
    $$('.archive-item').forEach((item) => { item.hidden = !!tag && !matched(item); });
    $$('.tag-filter-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tag === tag);
    });
    // 隐藏空年/月：某标题之后直到下一同级标题间无可见 item，则隐藏该标题
    hideEmptyArchiveHeadings();
  }

  function hideEmptyArchiveHeadings() {
    // 年标题（h2.archive-year）与其后到下一个年标题间的所有 item/月标题
    const years = $$('.archive-year');
    years.forEach((year, i) => {
      const nextYear = years[i + 1];
      const siblings = [];
      let el = year.nextElementSibling;
      while (el && el !== nextYear) { siblings.push(el); el = el.nextElementSibling; }
      const hasVisible = siblings.some((s) =>
        s.classList.contains('archive-item') && !s.hidden
      );
      year.hidden = !hasVisible;
      // 月标题同理：其后到下一月/年标题间无可见 item 则隐藏
      const months = siblings.filter((s) => s.classList.contains('archive-month'));
      months.forEach((m, mi) => {
        const nextMonth = months[mi + 1];
        let me = m.nextElementSibling;
        const items = [];
        while (me && me !== nextMonth && me !== nextYear && !me.classList.contains('archive-year')) {
          if (me.classList.contains('archive-item')) items.push(me);
          me = me.nextElementSibling;
        }
        m.hidden = !items.some((it) => !it.hidden);
      });
    });
  }
```

- [ ] **Step 2: Update the assembly block**

In the same file, find the DOMContentLoaded assembly block (around line 373-382):

```js
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    const filterBar = $('.tag-filter-bar, .tag-filter-sidebar');
    if (filterBar) {
      filterBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.tag-filter-btn');
        if (btn) filterByTag(btn.dataset.tag);
      });
      initTagFilter();
    }
```

Replace with:

```js
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    // 归档页标签过滤（首页列表由 list.js 接管，此处只处理归档）
    const filterBar = $('.archive-filter-bar');
    if (filterBar) {
      filterBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.tag-filter-btn');
        if (btn) filterArchiveByTag(btn.dataset.tag);
      });
    }
```

- [ ] **Step 3: Verify build + archive filter works**

Run: `npx hexo generate 2>&1 | tail -3 && npx hexo server &`
Visit `http://localhost:4000/archives/`:
- Expected: tag bar shows all tags (Task 8 will make them dynamic; for now the hardcoded 3 still work as a smoke test).
- Click a tag → items filter, empty year/month headings hide.
- Visit `http://localhost:4000/` → home list still works (list.js handles it, main.js no longer interferes).

- [ ] **Step 4: Stop server and commit**

```bash
kill %1 2>/dev/null
git add themes/landscape/source/js/main.js
git commit -m "$(cat <<'EOF'
refactor(main.js): remove home tag-filter, enhance archive filter

Home list filtering now handled by list.js (data-layer). Archive filter
keeps DOM-based approach (all posts in DOM) but now hides empty year/
month headings after filtering. Removes pushState URL logic from
archive (archive keeps static URL).

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: archive.ejs 动态标签栏

**Files:**
- Modify: `themes/landscape/layout/archive.ejs`

**Interfaces:**
- Consumes: `site.tags`（Hexo 内置，全站标签）
- Produces: 动态生成的 `.archive-filter-bar` + `.tag-filter-btn`（带 `data-tag` 与文章数）

- [ ] **Step 1: Replace hardcoded tags with dynamic generation**

In `themes/landscape/layout/archive.ejs`, find (lines 3-8):

```ejs
<div class="tag-filter-bar archive-filter-bar">
  <button class="tag-filter-btn active" data-tag="">All</button>
  <button class="tag-filter-btn" data-tag="blog">Blog</button>
  <button class="tag-filter-btn" data-tag="news">News</button>
  <button class="tag-filter-btn" data-tag="github">GitHub</button>
</div>
```

Replace with:

```ejs
<div class="tag-filter-bar archive-filter-bar">
  <button class="tag-filter-btn active" data-tag="">All</button>
  <% site.tags.each(function(tag){ %>
    <button class="tag-filter-btn" data-tag="<%= tag.name %>"><%= tag.name %><span class="tag-count"><%= tag.posts.length %></span></button>
  <% }); %>
</div>
```

**Why**：硬编码 3 个标签仅覆盖一小部分内容，违背纯净原则（No residual artifacts）。从 `site.tags` 动态生成，全站标签均可筛选，且新增文章的标签自动出现，零维护。

- [ ] **Step 2: Verify archive shows all tags**

Run: `npx hexo generate 2>&1 | tail -3 && npx hexo server &`
Visit `http://localhost:4000/archives/`:
- Expected: tag bar now lists all 15+ tags (agent, llm, security, rag, flink, cpp, AI, ai-agent…), not just 3.
- Click "agent" → only agent-tagged posts show, empty year/month headings hidden.
- Click "All" → everything restores.

- [ ] **Step 3: Stop server and commit**

```bash
kill %1 2>/dev/null
git add themes/landscape/layout/archive.ejs
git commit -m "$(cat <<'EOF'
fix(archive): generate tag filter dynamically from site.tags

Replaces 3 hardcoded buttons (blog/news/github) that only covered a
fraction of content. All site tags now filterable; new post tags appear
automatically. Purity: no hardcoded content artifacts.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: base.css 删 .home-* 孤儿 + 令牌化

**Files:**
- Modify: `themes/landscape/source/css/base.css`

**Interfaces:**
- Consumes: 现有令牌
- Produces: 无 `.home-layout`/`.home-sidebar`/`.tag-filter-sidebar` 孤儿；剩余硬编码字号/色值令牌化

- [ ] **Step 1: Remove .home-* orphan styles**

In `themes/landscape/source/css/base.css`, delete these blocks entirely (lines 743-856, from `/* Homepage 2-col: posts + sidebar */` through the end of the `.tag-filter-sidebar` responsive block at `}` before `/* Archives */`):

Delete from:
```css
/* Homepage 2-col: posts + sidebar */

.home-layout {
```
through the last line of:
```css
  .tag-filter-sidebar .tag-count {
    display: none; /* 窄屏隐藏文章计数 */
  }
}
```

Keep the `/* Archives */` comment and everything after it.

- [ ] **Step 2: Tokenize remaining hardcoded values in archives/tag-cloud section**

In the same file, find the `.tag-cloud-item` rule:

```css
.tag-cloud-item {
  display: inline-block;
  padding: 3px 14px;
  margin: 0 4px 8px 0;
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-full);
  font-size: 13px;
  color: var(--color-body);
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
}
```

Replace `font-size: 13px;` with `font-size: var(--text-caption);`

Find `.tag-cloud-item:hover`:

```css
.tag-cloud-item:hover {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
  text-decoration: none;
}
```

Replace `color: #fff;` with `color: var(--color-on-primary);`

Find `.tag-posts h2`:

```css
.tag-posts h2 {
  font-size: 18px;
  font-weight: var(--weight-medium);
  color: var(--color-muted);
  margin-bottom: var(--spacing-lg);
}
```

Replace `font-size: 18px;` with `font-size: var(--text-h3);`

- [ ] **Step 3: Tokenize .archive-item time font-size**

Find:

```css
.archive-item time {
  font-family: var(--font-code);
  font-size: 12px;
  color: var(--color-muted);
  flex-shrink: 0;
  min-width: 80px;
}
```

Replace `font-size: 12px;` with `font-size: var(--text-caption);`

Find `.archive-item a`:

```css
.archive-item a {
  font-size: 15px;
  color: var(--color-body);
  text-decoration: none;
}
```

Replace `font-size: 15px;` with `font-size: var(--text-body);`

- [ ] **Step 4: Verify no hardcoded #fff / hex / px font-sizes remain in CSS**

Run: `npx hexo generate 2>&1 | tail -3`
Then grep for violations (excluding variables.css which is the token source):

```bash
grep -rnE '#[0-9a-fA-F]{3,6}|font-size:\s*[0-9]+px' themes/landscape/source/css/ --include=*.css | grep -v variables.css
```

Expected: zero matches (or only comments). If any remain, tokenize them.

- [ ] **Step 5: Verify build + visual**

Run: `npx hexo server &`
Visit `http://localhost:4000/`, `/archives/`, `/tags/`:
- Expected: no broken layout; home single column; archives/tags render correctly; dark mode toggle works (on-primary inverts correctly).

- [ ] **Step 6: Stop server and commit**

```bash
kill %1 2>/dev/null
git add themes/landscape/source/css/base.css
git commit -m "$(cat <<'EOF'
refactor(css): remove home-sidebar orphans + tokenize hardcoded values

Deletes .home-layout/.home-sidebar/.tag-filter-sidebar (orphaned by
single-column refactor). Tokenizes remaining 13/15/18/12px font-sizes
and #fff to --text-*/--color-on-primary. variables.css is now the only
file with raw values.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: 删除 docs/ui.md + 同步 PRD

**Files:**
- Delete: `docs/ui.md`
- Modify: `docs/PRD.md`

**Interfaces:**
- Consumes: 本计划已落地的架构
- Produces: PRD 成为唯一设计真相；无奶油珊瑚系统残留

- [ ] **Step 1: Delete docs/ui.md**

```bash
git rm docs/ui.md
```

- [ ] **Step 2: Update PRD §3.1 home page requirements**

In `docs/PRD.md`, find §3.1 (around line 77-83):

```markdown
### 3.1 主页 (`/`)

- 作者卡片：头像 + 作者名 + 简介 + 社交链接，数据来自 `_config.landscape.yml`
- 标签筛选栏（侧边栏 + 归档页），点击过滤文章卡片，状态写入 URL `?tag=`
- 文章卡片列表：标题/日期/标签/摘要
- 置顶排序（frontmatter `sticky: true`）
- 键盘导航：`j`/`k` 移动焦点，`Enter` 打开
```

Replace with:

```markdown
### 3.1 主页 (`/`)

- 作者卡片：头像 + 作者名 + 简介 + 社交链接，数据来自 `_config.landscape.yml`
- 单列紧凑卡片列表（标题/日期+标签同行/2 行摘要截断），`max-width 720px`
- 顶部标签筛选栏：点击过滤文章，**过滤先于分页在数据层发生**（复用 `search.json`，`list-core.js` 纯函数）；状态写入 URL `?tag=&page=`
- 数字分页（`‹ 1 2 … 7 ›`）：无刷新切换，`pushState`/`popstate` 管理历史；无 JS 时服务端渲染首屏 + 静态 `‹ ›` 兜底
- 服务端首屏兜底：Hexo 渲染第 1 页保证 SEO 与无 JS 可用，`list.js` 加载后接管
- 键盘导航：`j`/`k` 移动焦点，`Enter` 打开
```

- [ ] **Step 3: Update PRD §3.4 archive requirements**

In `docs/PRD.md`, find §3.4 (around line 109-111):

```markdown
### 3.4 归档页面 (`/archives/`)

按年/月分组展示全部文章 + 标签过滤栏。
```

Replace with:

```markdown
### 3.4 归档页面 (`/archives/`)

按年/月分组展示全部文章 + 标签过滤栏。标签栏从 `site.tags` 动态生成（非硬编码），过滤后隐藏空年/月标题。
```

- [ ] **Step 4: Add shared-data-source note to PRD §4.1**

In `docs/PRD.md`, find §4.1 全站搜索 (around line 122). The section lists bullets about the search index. Append this as a new bullet at the end of the §4.1 list (after the "实现" bullet):

```markdown
- **共享数据源：** `search.json` 同时供全站搜索（§4.1）与首页列表（§3.1）使用，单一索引零冗余。
```

- [ ] **Step 5: Update PRD §6 file structure**

In `docs/PRD.md`, find §6 file structure (around line 207-222). In the `themes/landscape/source/js/` block, after the `main.js` line, add two lines:

```markdown
│           ├── list-core.js       # 列表过滤/分页纯函数（node 可单测）
│           ├── list.js            # 首页列表渲染 + history（按需，仅首页加载）
```

- [ ] **Step 6: Verify no references to docs/ui.md remain**

Run: `grep -rn "ui.md" docs/ 2>/dev/null`
Expected: no matches.

- [ ] **Step 7: Commit**

```bash
git add -A docs/
git commit -m "$(cat <<'EOF'
docs: delete ui.md (cream/coral ≠ implementation), sync PRD to new list arch

ui.md documented an Anthropic cream+coral system that never matched the
built slate+indigo — a documentation-implementation drift (purity defect).
PRD is now the single source of truth. §3.1/§3.4/§4.1/§6 updated to
reflect JSON-driven list, dynamic archive tags, shared search.json.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: 删除 dictionary.json + 脚本审查

**Files:**
- Delete: `dictionary.json`
- Modify (if needed): `scripts/code-lang-badge.js`, `scripts/strip-html-wrapper.js`

**Interfaces:**
- Consumes: 现有脚本
- Produces: 无死文件；脚本注释中文统一

- [ ] **Step 1: Delete dictionary.json**

```bash
git rm dictionary.json
```

**Why**：`dictionary.json` 内容为 `{}`（4 字节空对象），无任何代码引用（grep 确认），属残留死文件。纯净原则：No residual artifacts。

- [ ] **Step 2: Verify no code references dictionary.json**

Run: `grep -rn "dictionary" scripts/ themes/ source/ 2>/dev/null`
Expected: no matches.

- [ ] **Step 3: Unify code-lang-badge.js comments to Chinese**

In `scripts/code-lang-badge.js`, replace the English header comment:

```js
// Inject data-lang attribute into <figure class="highlight LANG"> so the
// copy button can display the language name (JS, Bash, etc.).
```

with:

```js
/* 给 <figure class="highlight LANG"> 注入 data-lang 属性，
 * 供代码块复制按钮显示语言名（JS、Bash 等）。 */
```

- [ ] **Step 4: Unify strip-html-wrapper.js comments to Chinese**

In `scripts/strip-html-wrapper.js`, replace the English header:

```js
// Strip <html><head></head><body> wrapper from post.content.
// Browsers tolerate nested <html> in rendered pages, but RSS readers
// (Feedly, etc.) reject full HTML docs inside <content> elements.
```

with:

```js
/* 剥离 post.content 外层的 <html><head></head><body> 包裹。
 * 浏览器能容忍嵌套 <html>，但 RSS 阅读器（Feedly 等）会拒绝
 * <content> 内的完整 HTML 文档。 */
```

- [ ] **Step 5: Verify scripts still work**

Run: `npx hexo clean && npx hexo generate 2>&1 | tail -3`
Expected: build succeeds (code-lang-badge + strip-html-wrapper still register filters correctly).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
chore: delete empty dictionary.json, unify script comments to Chinese

dictionary.json was an empty {} with no references (dead file). Script
header comments in code-lang-badge.js / strip-html-wrapper.js converted
from English to Chinese for consistency with enhance-markdown.js and
project convention.

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

---

## Task 12: 最终验证 + 全测试绿

**Files:**
- None (verification only)

- [ ] **Step 1: Run full test suite**

Run: `npx node --test tests/`
Expected: all tests pass (list-core + search-core + enhance-markdown + mermaid-viewer).

- [ ] **Step 2: Clean build**

Run: `npx hexo clean && npx hexo generate 2>&1 | tail -5`
Expected: build succeeds with no warnings.

- [ ] **Step 3: Verify no hardcoded values leak in CSS**

Run: `grep -rnE '#[0-9a-fA-F]{3,6}|font-size:\s*[0-9]+px' themes/landscape/source/css/ --include=*.css | grep -v variables.css | grep -v '/* '`
Expected: empty (variables.css is the only file with raw hex/sizes).

- [ ] **Step 4: Manual smoke test (no browser automation)**

Run: `npx hexo server &`
Manually verify at `http://localhost:4000/`:
1. Tag bar shows all tags + counts.
2. Click "news" → all news posts across pagination visible (root bug A fixed).
3. Page 2 → no reload, URL `?page=2`, fade transition.
4. Browser back/forward → state restored.
5. Disable JS → first page + ‹ › links work.

At `/archives/`:
6. Tag bar shows all 15+ tags (not 3).
7. Click "agent" → filtered, empty year/month headings hidden.
8. Click "All" → restored.

At `/tags/`:
9. Tag cloud renders, links work.

Dark mode toggle on each page: on-primary inverts correctly, no `#fff` leftovers.

- [ ] **Step 5: Stop server**

```bash
kill %1 2>/dev/null
```

- [ ] **Step 6: Final acceptance checklist**

Verify against spec §10 验收标准:
1. ✅ 主页点任意标签 → 跨分页显示该标签文章，分页数字更新
2. ✅ 主页点页码 → 无刷新，URL 更新，前进后退可用
3. ✅ 无 JS 时主页可见首屏 + 静态分页
4. ✅ 归档标签栏列出全站全部标签
5. ✅ 归档过滤后空年/月标题隐藏
6. ✅ `tests/list-core.test.js` 全绿
7. ✅ 现有测试全绿
8. ✅ `docs/ui.md` 已删；PRD 一致；无硬编码残留
9. ✅ 移动端触控 ≥ 44px；分页/筛选有 aria
10. ✅ 脚本审查完成

- [ ] **Step 7: Report to user for audit**

Do NOT push. Report completion summary to user and await audit (per CLAUDE.md: 每次完成任务要总结完成的代码 最后由我审计然后push).

---

## Notes for Implementer

- **TDD discipline**: Task 1 is pure TDD (test first). Other tasks are refactor/UI — verify via build + manual smoke test since project forbids browser automation tests.
- **Commit after each task**: frequent commits per DRY/YAGNI/TDD guidance.
- **No push**: user audits then pushes (CLAUDE.md).
- **Why comments**: every non-obvious decision has a why comment (project constraint: 注重 why to do).
- **If a task's smoke test reveals a bug**: fix it in the same task before committing; do not leave broken states across commits.
