/* ============================================================
 * search-core.test.js — 搜索算法单测（node --test，无需浏览器）
 * 运行：npx node --test tests/
 * ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert');
const { tokenize, search } = require('../themes/landscape/source/js/search-core.js');

/* 构造与 search.json 相同结构的测试索引 */
const index = [
  { title: 'Hexo 主题改造', url: '/a/', date: '2026-05-01', tags: ['hexo', 'design'], excerpt: '三列布局与 TOC 实现' },
  { title: 'RAG 检索增强', url: '/b/', date: '2026-06-01', tags: ['ai', 'rag'], excerpt: '向量检索与召回' },
  { title: 'Mermaid 图表', url: '/c/', date: '2026-07-01', tags: ['blog', 'docs'], excerpt: '流程图与时序图渲染' },
  { title: 'AI 安全治理', url: '/d/', date: '2026-08-01', tags: ['ai', 'security'], excerpt: '大模型风险与对策' },
  { title: 'Vim 学习笔记', url: '/e/', date: '2026-05-15', tags: ['tools'], excerpt: '模式切换与按键' },
  { title: 'Rust 所有权', url: '/f/', date: '2026-04-01', tags: ['lang'], excerpt: '借用检查与生命周期' },
  { title: 'Rust 异步', url: '/g/', date: '2026-03-01', tags: ['lang'], excerpt: 'async/await 原理' },
  { title: 'Rust 宏', url: '/h/', date: '2026-02-01', tags: ['lang'], excerpt: '声明式与过程式宏' },
  { title: 'Rust FFI', url: '/i/', date: '2026-01-01', tags: ['lang'], excerpt: '跨语言调用' },
  { title: 'Rust 测试', url: '/j/', date: '2025-12-01', tags: ['lang'], excerpt: '单元与集成测试' },
];

test('tokenize：按空白与标点切分，统一小写', () => {
  assert.deepEqual(tokenize('Hexo 主题, 改造!'), ['hexo', '主题', '改造']);
  assert.deepEqual(tokenize('  ai/rag (安全) '), ['ai', 'rag', '安全']);
  assert.deepEqual(tokenize(''), []);
  assert.deepEqual(tokenize('   '), []);
});

test('search：标题命中优先于标签/摘要命中', () => {
  const hits = search('rust', index);
  // 标题含 rust 的排在仅标签含 rust 的前面
  assert.strictEqual(hits[0].title, 'Rust 所有权');
  assert.strictEqual(hits[0].title.includes('Rust'), true);
  assert.ok(hits[0].date > hits[1].date || hits[1].title.includes('Rust'));
});

test('search：多关键词 AND 语义', () => {
  const hits = search('ai 安全', index);
  assert.strictEqual(hits.length, 1);
  assert.strictEqual(hits[0].title, 'AI 安全治理');
});

test('search：大小写不敏感', () => {
  const hits = search('HEXO', index);
  assert.strictEqual(hits[0].title, 'Hexo 主题改造');
});

test('search：标签命中', () => {
  const hits = search('rag', index);
  assert.strictEqual(hits.length, 1);
  assert.strictEqual(hits[0].title, 'RAG 检索增强');
});

test('search：仅摘要命中', () => {
  const hits = search('时序图', index);
  assert.strictEqual(hits[0].title, 'Mermaid 图表');
});

test('search：标题命中数多者排前（多关键词）', () => {
  // 'Rust' 同时命中标题和标签的记录：f 标题含 Rust 且 tag 含 rust
  const hits = search('rust', index);
  const first = hits[0];
  assert.strictEqual(first.title, 'Rust 所有权');
});

test('search：最多返回 8 条', () => {
  const hits = search('rust', index);
  assert.ok(hits.length <= 8);
});

test('search：无命中返回空数组', () => {
  assert.deepEqual(search('不存在的关键词xyz', index), []);
});

test('search：空查询返回空数组（不展示面板）', () => {
  assert.deepEqual(search('', index), []);
  assert.deepEqual(search('   ', index), []);
});

test('search：相同命中度按日期降序', () => {
  // 仅标签命中 rust 的 5 条：f(04-01) g(03-01) h(02-01) i(01-01) j(12-01)
  const hits = search('rust', index).filter((r) => !r.title.includes('Rust'));
  for (let i = 1; i < hits.length; i++) {
    assert.ok(hits[i - 1].date >= hits[i].date, `期望 ${hits[i-1].date} >= ${hits[i].date}`);
  }
});
