/* 覆盖七日边界、真实格式的素材提取与模型引用校验。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { dayOf, completedWeek, markdownEntries, horizonEntries } = require('../lib/weekly-sources.cjs');
const { evidenceFrom, assembleResult, validateResult, render } = require('../scripts/generate-weekly-blogs.js');

const report = 'https://int2t05.github.io/zotero-arxiv-daily/daily/2026-11-27.html';

test('周报回看最近已结束的七天（上周日至周六），补跑使用同一个周日出刊日', () => {
  assert.equal(dayOf('2026-11-27T16:00:00Z'), '2026-11-28');
  const crossYear = {
    issueDate: '2027-01-03',
    days: ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'],
  };
  assert.deepEqual(completedWeek('2027-01-03'), crossYear);
  assert.deepEqual(completedWeek('2027-01-09'), crossYear);
  assert.deepEqual(completedWeek('2026-11-28'), completedWeek('2026-11-22'));
  assert.equal(completedWeek('2026-11-29').days.at(-1), '2026-11-28');
  assert.throws(() => completedWeek('2026-02-30'), /无效日期/);
});

test('论文链接与方法证据来自同一节，忽略其它章节和 PDF 链接', () => {
  const md = '# 每日论文\n\n## 1. Job Shop Scheduling\n\n**方法**：建模并比较不同派工规则。\n\n'
    + '**结果与证据**：使用公开基准。\n\n[PDF](https://arxiv.org/pdf/2611.33183) ｜ [原文](https://arxiv.org/abs/2611.33183)\n';
  const [paper] = markdownEntries(md, 'zotero', '2026-11-27', report);
  assert.equal(paper.title, 'Job Shop Scheduling');
  assert.equal(paper.url, 'https://arxiv.org/abs/2611.33183');
  assert.match(paper.text, /公开基准/);
});

test('Horizon 仅提取正文主题，保留链接而不使用页面脚本', () => {
  const items = horizonEntries('<script>throw new Error()</script><main><h3>模型发布</h3><p>官方说明</p>'
    + '<ul><li><a href="https://example.org/releases">来源</a></li></ul></main>', '2026-11-27', report);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://example.org/releases');
  assert.match(items[0].text, /官方说明/);
});

test('不同上游复述同一论文时只保留一个候选', () => {
  const a = { title: '论文', text: '一句', url: 'https://arxiv.org/abs/2611.33183v1', date: '2026-11-27' };
  const b = { ...a, text: '更具体的摘要', url: 'https://arxiv.org/abs/2611.33183' };
  const rows = evidenceFrom([{ name: 'rss-reader', days: [{ items: [a] }] },
    { name: 'zotero', days: [{ items: [b] }] }]);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].from, ['rss-reader', 'zotero']);
  assert.equal(rows[0].text, b.text);
});

test('模型只能引用已读条目，术语地址验证失败时保留文字', async () => {
  const result = { title: '科技与科研周报：用公开基准验证智能体',
    excerpt: '本周围绕公开基准和实验记录检视智能体的效果。',
    body: '本周可以把注意力放在基准设计，先观察同一任务的不同实验配置。\n\n## 可复核的基准\n\n'
      + '这项工作在相同输入上比较多个配置，公开基准提供了便于重跑的数据。读者可以先确认样本是否覆盖真实使用的困难情形，再对照论文的成功标准记录失败类型。'
      + '详见[原文](@s1)。如果需要术语出处，可查看[模型上下文协议](@tMCP)。' };
  const evidence = [{ id: 's1', title: '公开基准', url: 'https://arxiv.org/abs/2611.33183' }];
  const [opening, content] = result.body.split('\n\n## ');
  const [heading, markdownWithoutCitation] = content.replace('[原文](@s1)', '原文').split('\n\n');
  const assembled = assembleResult({ title: result.title, excerpt: result.excerpt, opening,
    sections: [{ heading, markdown: markdownWithoutCitation, sources: ['s1', 's2'] }] },
  [...evidence, { id: 's2', title: '实验记录', url: 'https://arxiv.org/abs/2611.33184' }]);
  assert.match(validateResult(assembled, [...evidence, { id: 's2', title: '实验记录', url: 'https://arxiv.org/abs/2611.33184' }]).body,
    /来源：\n\n- \[公开基准\]\(@s1\)\n- \[实验记录\]\(@s2\)/);
  assert.throws(() => validateResult({ ...result, body: result.body.replace('@s1', '@s99') }, evidence), /未授权/);
  assert.throws(() => validateResult({ ...result, body: result.body.replace('@s1', 'https://example.org/') }, evidence), /原始网址/);
  assert.throws(() => validateResult({ ...result, body: result.body + '\n\n## 无引用主题\n\n正文。' }, evidence), /引用证据/);
  assert.equal(validateResult({ ...result, body: result.body.replace('@s1', evidence[0].url) }, evidence).body, result.body);
  const validated = validateResult(result, evidence);
  const coverage = [
    { name: 'horizon', ok: 7, candidates: 10, missing: '' },
    { name: 'feedmerge', ok: 2, candidates: 3, missing: '缺刊' },
  ];
  const { issueDate, days } = completedWeek('2026-11-28');
  const markdown = await render(validated, issueDate, days, evidence, coverage, async () => null);
  assert.match(markdown, /阅读窗口为北京时间 2026-11-15 至 2026-11-21/);
  assert.match(markdown, /本期读到 2 个来源的内容：Horizon、FeedMerge。/);
  assert.match(markdown, /读取覆盖未满七天：FeedMerge（2\/7 日）。/);
  assert.match(markdown, /\[原文\]\(<https:\/\/arxiv\.org\/abs\/2611\.33183>\)/);
  assert.doesNotMatch(markdown, /@tMCP|modelcontextprotocol\.io/);
  assert.match(markdown, /模型上下文协议/);
});
