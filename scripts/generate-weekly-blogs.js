/* 七日信息源周报。采集、生成和发布校验独立于 Hexo 渲染。 */
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { collect, dayOf, completedWeek, read } = require('../lib/weekly-sources.cjs');
const terms = require('../lib/weekly-terms.json');
const root = path.join(__dirname, '..');
const sourceNames = {
  'auto-trend': 'Auto-Trend',
  zotero: 'Zotero arXiv Daily',
  horizon: 'Horizon',
  feedmerge: 'FeedMerge',
  stardissect: 'StarDissect',
  fluxsift: 'FluxSift',
};

function evidenceFrom(sources) {
  const found = new Map();
  for (const source of sources) {
    for (const day of source.days) {
      for (const x of day.items) {
        if (!x.url || !x.title) continue;
        const key = x.url.replace(/^http:/, 'https:').replace(/\/$/, '')
          .replace(/(arxiv\.org\/abs\/[\d.]+)v\d+$/i, '$1');
        const previous = found.get(key);
        if (!previous) found.set(key, { ...x, from: [source.name] });
        else {
          if (!previous.from.includes(source.name)) previous.from.push(source.name);
          if (x.text.length > previous.text.length) Object.assign(previous, x);
        }
      }
    }
  }
  return [...found.values()].map((x, i) => ({ id: 's' + (i + 1), ...x }));
}

function coverageFrom(sources) {
  return sources.map(source => ({
    name: source.name,
    ok: source.days.filter(d => d.status === 'ok').length,
    candidates: source.days.reduce((sum, d) => sum + d.items.length, 0),
    missing: source.error || source.days.filter(d => d.status !== 'ok')
      .map(d => d.date + ' ' + d.status).join('，'),
  }));
}

function sourceLabel(title) {
  return title.replace(/[\[\]<>{}]/g, '').replace(/https?:\/\/\S+/gi, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim() || '原文';
}

function assembleResult(result, evidence) {
  const { title, excerpt, opening, sections } = result || {};
  if (typeof opening !== 'string' || !opening.trim() || !Array.isArray(sections) ||
      !sections.length || sections.length > 4) throw new Error('请返回导语和一至四节主题');
  const sources = new Map(evidence.map(x => [x.id, x.title]));
  const blocks = sections.map(({ heading, markdown, sources: rawIds } = {}) => {
    if (typeof heading !== 'string' || !heading.trim() || /[\r\n]/.test(heading)) {
      throw new Error('每节需要单行纯文本 heading');
    }
    if (typeof markdown !== 'string' || !markdown.trim()) {
      throw new Error(`节「${heading.trim()}」缺少 markdown 正文`);
    }
    if (!Array.isArray(rawIds)) {
      throw new Error(`节「${heading.trim()}」的 sources 必须为证据 ID 数组`);
    }
    // 兼容模型偶发带 @ 前缀或重复 ID，同时严格校验每个 ID 均属于真实证据集。
    const ids = [...new Set(rawIds.map(id => String(id || '').trim().replace(/^@/, '')).filter(Boolean))];
    if (!ids.length || ids.length > 8) {
      throw new Error(`节「${heading.trim()}」的 sources 数量为 ${ids.length}（需 1 至 8 个真实证据 ID）`);
    }
    const invalid = ids.filter(id => !sources.has(id));
    if (invalid.length) {
      throw new Error(`节「${heading.trim()}」包含无效证据 ID：${invalid.join(', ')}（只能填 evidence 中的 s 编号）`);
    }
    const prose = markdown.trim().replace(/\[(s\d+)\]\(@\1\)/g, (link, id) =>
      sources.has(id) ? `[${sourceLabel(sources.get(id))}](@${id})` : link);
    const references = ids.filter(id => !prose.includes(`](@${id})`))
      .map(id => `[${sourceLabel(sources.get(id))}](@${id})`);
    return `## ${heading.trim()}\n\n${prose}` +
      (references.length ? `\n\n来源：\n\n${references.map(ref => `- ${ref}`).join('\n')}` : '');
  });
  return { title, excerpt, body: [opening.trim(), ...blocks].join('\n\n') };
}

function validateResult(result, evidence) {
  const { title: generatedTitle, excerpt, body: generatedBody } = result || {};
  if (typeof generatedTitle !== 'string' || typeof excerpt !== 'string') {
    throw new Error('title 与 excerpt 必须为字符串');
  }
  const headline = generatedTitle.trim().replace(/^科技与科研周报[\s：:｜|—-]*/, '');
  const title = '科技与科研周报：' + headline;
  if (!headline || title.length > 100 || excerpt.length < 10 || excerpt.length > 220 ||
      /[\r\n]/.test(title + excerpt)) throw new Error('周报标题或摘要的长度不合格式');
  if (typeof generatedBody !== 'string' || generatedBody.length < 140 || generatedBody.length > 8000) {
    throw new Error('正文长度不合格式');
  }
  const approvedUrls = new Map([...evidence.map(x => [x.url, x.id]),
    ...Object.entries(terms).map(([id, [, url]]) => [url, id])]);
  const body = generatedBody.replace(/\[([^\]\n]+)\]\(<?(https?:\/\/[^\s<>]+?)>?\)/gi,
    (link, label, url) => approvedUrls.has(url) ? `[${label}](@${approvedUrls.get(url)})` : link);
  if (/^#\s/m.test(body)) throw new Error('正文重复一级标题');
  if (/\{[%{]|^\s*\[[^\]\n]+\]:|!\[/m.test(body + title + excerpt)) {
    throw new Error('正文含模板、脚注或图片指令');
  }
  if (/https?:\/\//i.test(body + title + excerpt)) throw new Error('正文含原始网址，请改用 [原文标题](@s12) 或纯文字');
  const html = /<\/?([a-z][\w-]*)(?=[\s/>])[^>]*>/i.exec(body + title + excerpt);
  if (html) throw new Error('正文含 HTML 标签，请将尖括号标记改为普通文字');
  if (/\p{Extended_Pictographic}/u.test(body + title + excerpt)) throw new Error('正文含 emoji');
  const fences = body.match(/^\s*(?:\x60{3,}|~{3,})[^\n]*$/gm) || [];
  if (fences.length % 2 || /\b(?:click|subgraph\s+javascript)\s|%%\{|javascript:/i.test(body)) {
    throw new Error('代码围栏未闭合或图中含不支持的指令');
  }
  const links = [...body.matchAll(/\[([^\]\n]+)\]\(([^)\n]+)\)/g)];
  const ids = new Set(evidence.map(x => x.id));
  if (!links.length || links.some(([, , id]) => !id.startsWith('@') ||
      !(ids.has(id.slice(1)) || Object.hasOwn(terms, id.slice(1))))) {
    throw new Error('正文含未授权链接标识');
  }
  const parts = body.split(/^##\s+/m);
  if (parts.length < 2 || parts.slice(1).some(part => !/\]\(@s\d+\)/.test(part))) {
    throw new Error('每节主题都需要引用证据');
  }
  if (/@[st]\w+/.test(body.replace(/\[[^\]\n]+\]\(@[st]\w+\)/g, ''))) {
    throw new Error('正文含未替换引用标识');
  }
  return { title, excerpt, body, links };
}

async function callModel(prompt, data) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('缺少 OPENAI_API_KEY');
  const url = (process.env.OPENAI_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = process.env.OPENAI_MODEL || 'deepseek-flash';
  // DeepSeek / 火山网关默认开启 thinking，思考 token 计入 max_tokens 易导致 JSON 被截断。
  const disableThinking = url === 'https://api.deepseek.com' || url === 'https://api.deepseek.com/v1' ||
    /volceapi\.com/i.test(url) || /deepseek/i.test(model);
  const response = await fetch(url + '/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(240000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0.3, max_tokens: 8192,
      response_format: { type: 'json_object' },
      ...(disableThinking ? { thinking: { type: 'disabled' } } : {}),
      messages: [{ role: 'system', content: prompt }, { role: 'user', content: JSON.stringify(data) }] }),
  });
  if (!response.ok) throw new Error('模型接口 HTTP ' + response.status);
  const { choices, usage } = await response.json();
  const answer = choices?.[0];
  if (answer?.finish_reason !== 'stop' || typeof answer.message?.content !== 'string') {
    const tokens = usage?.completion_tokens ?? 'unknown';
    throw new Error(`模型未完整输出周报（finish_reason=${answer?.finish_reason || 'none'}, completion_tokens=${tokens}）`);
  }
  if (usage) console.error('模型用量', usage.prompt_tokens, '输入', usage.completion_tokens, '输出');
  try {
    return JSON.parse(answer.message.content);
  } catch {
    throw new Error('模型没有返回有效 JSON');
  }
}

async function render(result, date, days, evidence, coverage, verifyTerm = read) {
  const refs = new Map(evidence.map(x => [x.id, x.url]));
  const usedTerms = [...new Set(result.links.map(x => x[2].slice(1)).filter(id => Object.hasOwn(terms, id)))];
  await Promise.all(usedTerms.map(async id => {
    const url = terms[id][1];
    try {
      if (await verifyTerm(url)) refs.set(id, url);
    } catch {
      // 术语地址不可达时保留文字，不添加未经复核的链接。
    }
  }));
  const body = result.body.replace(/\[([^\]\n]+)\]\(@([a-zA-Z0-9]+)\)/g, (_, label, id) =>
    refs.has(id) ? '[' + label + '](<' + refs.get(id) + '>)' : label);
  const nameOf = source => sourceNames[source.name] || source.name;
  const contributing = coverage.filter(x => x.candidates > 0).map(nameOf);
  const limits = coverage.filter(x => x.missing).map(x => nameOf(x) + '（' + x.ok + '/' + days.length + ' 日）');
  const sourceNote = contributing.length
    ? '> 本期读到 ' + contributing.length + ' 个来源的内容：' + contributing.join('、') + '。' : '';
  const coverageNote = limits.length ? '> 读取覆盖未满七天：' + limits.join('、') + '。' : '';
  return ['---', 'title: ' + JSON.stringify(result.title), 'date: ' + date + ' 10:00:00',
    'categories: weekly', 'tags: [周报, AI, 科研]', 'slug: weekly-digest',
    'excerpt: ' + JSON.stringify(result.excerpt), '---', '',
    '> 阅读窗口为北京时间 ' + days[0] + ' 至 ' + days.at(-1) + '。',
    ...[sourceNote, coverageNote].filter(Boolean).flatMap(note => ['>', note]), '',
    body.trim(), ''].join('\n');
}

async function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({ args: argv, options: {
    date: { type: 'string' }, 'check-sources': { type: 'boolean' }, 'stdout': { type: 'boolean' },
    force: { type: 'boolean' },
  } });
  const { issueDate: date, days } = completedWeek(values.date || dayOf(new Date()));
  const post = 'source/_posts/' + date + '-weekly-digest.md';
  const file = path.join(root, post);
  if (!values['check-sources'] && !values.stdout && process.env.GITHUB_OUTPUT) {
    await fs.appendFile(process.env.GITHUB_OUTPUT, 'post=' + post + '\n');
  }
  if (!values['check-sources'] && !values.stdout && !values.force &&
      await fs.access(file).then(() => true, () => false)) {
    console.log('已存在同日周报', file);
    return;
  }
  const sources = await collect(days);
  const evidence = evidenceFrom(sources);
  const coverage = coverageFrom(sources);
  if (values.stdout) {
    for (const source of coverage) console.error(source.name, source.candidates, source.missing || '已读取');
    console.error('去重后候选', evidence.length, '阅读窗口', days[0], days.at(-1));
  } else {
    console.table(coverage);
    console.log('去重后候选', evidence.length, '阅读窗口', days[0], days.at(-1));
  }
  if (values['check-sources']) {
    if (!evidence.length) throw new Error('没有读到候选');
    return;
  }
  if (evidence.length < 8 || coverage.filter(x => x.candidates > 0).length < 3) {
    throw new Error('来源覆盖不足，停止出刊');
  }

  const prompt = await fs.readFile(path.join(root, 'docs', 'WEEKLY_PROMPT.md'), 'utf8');
  const data = { days, coverage, terms: Object.fromEntries(Object.entries(terms).map(([id, term]) => [id, term[0]])),
    evidence: evidence.map(({ id, title, text, from, date: day }) => ({
      id, title, text: text.replace(/\[([^\]\n]+)\]\(<?https?:\/\/[^)]+\)/g, '$1')
        .replace(/https?:\/\/[^\s<>]+/g, ''), from, date: day,
    })) };
  let result;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      result = validateResult(assembleResult(await callModel(prompt, data), evidence), evidence);
      break;
    } catch (error) {
      if (attempt === 2) throw error;
      console.warn('首轮生成未通过校验', error.message);
      data.retry = error.message;
    }
  }
  const markdown = await render(result, date, days, evidence, coverage);
  if (values.stdout) {
    console.log(markdown);
    return;
  }
  // 通过校验后才落盘；默认 wx 保护同日人工编辑，仅显式 --force 时覆盖。
  await fs.writeFile(file, markdown, { encoding: 'utf8', flag: values.force ? 'w' : 'wx' });
  console.log('已生成', file);
}

if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { evidenceFrom, coverageFrom, assembleResult, validateResult, render };
