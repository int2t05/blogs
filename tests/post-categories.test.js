/* ============================================================
 * post-categories.test.js — 文章分类守卫（node --test，无需浏览器）
 *
 * 分类是首页左栏与分类入口的依据。漏填或填错（比如自动发布的周报仍写 tech）
 * 不会让构建失败，只会让文章静默落到错误的分类里，所以把已登记分类列成白名单，
 * 并固定「文件名系列 → 分类」的对应关系。
 * 新增分类：先在 scripts/taxonomy-name.js 登记，再改文章。
 * ============================================================ */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { categories, taxonomyName, taxonomyRank } = require('../scripts/taxonomy-name.js');

const ROOT = path.join(__dirname, '..');
const files = fs.readdirSync(path.join(ROOT, 'source', '_posts')).filter((f) => f.endsWith('.md'));

/* 读取 frontmatter 里的 categories；没有 frontmatter 或字段时返回 null */
function categoryOf(file) {
  const src = fs.readFileSync(path.join(ROOT, 'source', '_posts', file), 'utf8');
  const fm = (src.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1];
  const line = fm && fm.match(/^categories:\s*(.*)$/m);
  return line ? line[1].trim().replace(/^["']|["']$/g, '') : null;
}

test('每篇文章的 categories 都是已登记的分类', () => {
  const bad = [];
  for (const f of files) {
    const value = categoryOf(f);
    if (value === null) bad.push(`${f}（缺 categories）`);
    else if (!Object.hasOwn(categories, value)) bad.push(`${f} → 「${value}」`);
  }
  assert.deepEqual(bad, [], `未知分类。已登记：${Object.keys(categories).join(' / ')}`);
});

test('周刊与月报按系列归类', () => {
  const series = [
    [/weekly-ai-news\.md$/, 'ai-weekly'],
    [/weekly-github-trending\.md$/, 'github-weekly'],
    [/weekly-digest\.md$/, 'digest'],
    [/monthly-review\.md$/, 'monthly'],
  ];
  const bad = [];
  for (const f of files) {
    const hit = series.find(([re]) => re.test(f));
    if (hit && categoryOf(f) !== hit[1]) bad.push(`${f} → ${categoryOf(f)}（应为 ${hit[1]}）`);
  }
  assert.deepEqual(bad, []);
});

test('周报生成脚本写入 digest 分类', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'generate-weekly-blogs.js'), 'utf8');
  assert.ok(src.includes("'categories: digest'"), '周报应归入「科技与科研周报」（digest）');
  assert.ok(!src.includes("'categories: tech'"), '不应再写入旧的 tech 分类');
});

test('分类显示名与顺序：标签原样返回，未登记的分类排在中间', () => {
  assert.equal(taxonomyName('category', 'ai-weekly'), 'AI 周报');
  assert.equal(taxonomyName('category', '未登记'), '未登记');
  assert.equal(taxonomyName('tag', 'ai-weekly'), 'ai-weekly');
  assert.ok(taxonomyRank('category', 'ai') < taxonomyRank('category', 'monthly'));
  assert.equal(taxonomyRank('category', '未登记'), 50);
  assert.equal(taxonomyRank('tag', '任何'), 0);
});
