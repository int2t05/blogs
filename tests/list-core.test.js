/* ============================================================
 * list-core.test.js — 列表过滤/分页纯函数单测（node --test，无需浏览器）
 * 运行：npx node --test tests/
 * ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert');
const { filterByTag, paginate, pageRange, collectTags, escapeHtml, cardHTML } =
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

/* ---------- 条目模板 ----------
   结构必须与 index.ejs / taxonomy.ejs 的服务端首屏一致：
   article.post-card > time.post-card-date + div.post-card-main
   （标题、摘要、标签都在 .post-card-main 里）。 */
test('cardHTML：输出日期栏 + 主体结构', () => {
  const html = cardHTML(posts[0]);
  assert.ok(html.startsWith('<article class="post-card" data-permalink="/a/" tabindex="0">'));
  assert.ok(html.includes('<time class="post-card-date" datetime="2026-08-01">2026-08-01</time>'));
  assert.ok(html.includes('<div class="post-card-main">'));
  assert.ok(html.includes('<h2 class="post-card-title"><a href="/a/">A</a></h2>'));
  assert.ok(html.endsWith('</div></article>'));
});

test('cardHTML：无摘要、无标签时省略对应块', () => {
  const html = cardHTML({ title: 'T', url: '/t/', date: '2026-01-01' });
  assert.ok(!html.includes('post-card-excerpt'));
  assert.ok(!html.includes('post-card-meta'));
});

test('cardHTML：标签最多 4 个', () => {
  const html = cardHTML({ title: 'T', url: '/t/', date: '2026-01-01', tags: ['a', 'b', 'c', 'd', 'e'] });
  assert.strictEqual((html.match(/class="tag-chip"/g) || []).length, 4);
  assert.ok(html.includes('<span class="tag-chip">d</span>'));
  assert.ok(!html.includes('>e<'));
});

test('cardHTML：标题/标签/摘要中的 HTML 特殊字符被转义', () => {
  const html = cardHTML({
    title: '<img src=x onerror=alert(1)>',
    url: '/x/?a=1&b="2"',
    date: '2026-01-01',
    tags: ['<b>', '&'],
    excerpt: 'a < b & c',
  });
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<b>'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('href="/x/?a=1&amp;b=&quot;2&quot;"'));
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes('a &lt; b &amp; c'));
});

test('escapeHtml：只转义 & < > "', () => {
  assert.strictEqual(escapeHtml(`a&b<c>d"e'f`), `a&amp;b&lt;c&gt;d&quot;e'f`);
});
