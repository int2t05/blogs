/* 读取公开产出，保留每条候选的日期、原文和上游报告地址。 */
'use strict';

const { JSDOM } = require('jsdom');

const pages = 'https://int2t05.github.io/';
const git = 'https://raw.githubusercontent.com/int2t05/';
const flux = 'https://fluxsift.vip.cpolar.cn/';
const star = 'https://stardissectint2t.vip.cpolar.cn/';
const horizon = 'https://thysrael.github.io/Horizon/';
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' });
const relevant = /agent|skill|llm|inference|benchmark|scheduling|optimization|reproduc|zotero|arxiv|copilot|claude|codex|epistem|科研|复现|排程|调度|进化计算|模型|智能体|文献|评估|推理|工具链/i;

function dayOf(value) {
  if (!value) return '';
  const input = new Date(value);
  return Number.isNaN(input.getTime()) ? '' : calendar.format(input);
}

function completedWeek(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('日期必须使用 YYYY-MM-DD');
  const end = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(end.getTime()) || end.toISOString().slice(0, 10) !== date) throw new Error('无效日期');
  // UTC 只用于计算已确定的北京时间日历日期；周日出刊，回看前七个完整日历日（上周日至周六）。
  end.setUTCDate(end.getUTCDate() - end.getUTCDay());
  const issueDate = end.toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(end.getTime() - (7 - i) * 86400000).toISOString().slice(0, 10));
  return { issueDate, days };
}

function urlFor(value, origin) {
  try {
    const u = new URL(value, origin);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password ||
        !u.hostname.includes('.') || u.hostname === 'localhost' || /^[\d.]+$/.test(u.hostname)) return '';
    for (const key of [...u.searchParams.keys()]) {
      if (key.startsWith('utm_') || ['fbclid', 'gclid'].includes(key)) u.searchParams.delete(key);
    }
    return u.href;
  } catch {
    return '';
  }
}

async function read(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(18000) });
      if (response.status === 404 || response.status === 410) return null;
      if (response.ok) return await response.text();
      if (attempt === 2 || ![429, 502, 503, 504].includes(response.status)) {
        throw new Error('HTTP ' + response.status);
      }
    } catch (error) {
      if (attempt === 2 || (error.name !== 'TimeoutError' && !(error instanceof TypeError))) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
}

const compact = text => String(text || '').replace(/\s+/g, ' ').trim();
const markdownLinks = /\[([^\]\n]+)\]\(<?(https?:\/\/[^\s)>]+)>?\)/g;

function entry(title, text, url, date, report, limit = 380) {
  return { title: compact(title).slice(0, 205), text: compact(text).slice(0, limit),
    url: urlFor(url, report), date, report };
}

function markdownEntries(markdown, kind, date, report) {
  const sections = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .split(kind === 'zotero' ? /^##\s+\d+[.、]\s+/m : /^###\s+/m).slice(1);
  const items = sections.flatMap(section => {
    const [heading, ...lines] = section.split(/\r?\n/);
    const links = [...section.matchAll(markdownLinks)];
    const link = kind === 'zotero'
      ? links.find(match => /^https?:\/\/arxiv\.org\/abs\//.test(match[2]))
      : [...heading.matchAll(markdownLinks)][0];
    if (!link) return [];
    const description = kind === 'zotero'
      ? lines.filter(l => /^\*\*(研究问题|方法|结果与证据|方向关联|代码复现线索)\*\*/.test(l))
      : lines.filter(l => l.trim() && !/^#{1,3}\s/.test(l));
    return [entry(kind === 'zotero' ? heading : link[1], description.join(' '),
      link[2], date, report, kind === 'zotero' ? 560 : 420)];
  });
  // Zotero 已按兴趣排序，额外给后排命中研究题目的论文保留位置。
  if (kind === 'zotero') return [...items.slice(0, 16),
    ...items.slice(16).filter(x => /调度|进化计算|scheduling|evolutionary|reproducibility/i.test(x.title)).slice(0, 8)];
  return items;
}

function documentFor(html) {
  // 默认不执行上游页面脚本。
  return new JSDOM(html).window.document;
}

function horizonEntries(html, date, report) {
  const doc = documentFor(html);
  return [...doc.querySelectorAll('main h3')].flatMap(heading => {
    const a = heading.querySelector('a[href]');
    const parts = [];
    let link = a?.href;
    for (let node = heading.nextElementSibling; node && !/^H[1-3]$/.test(node.tagName); node = node.nextElementSibling) {
      parts.push(node.textContent);
      link ||= node.querySelector('a[href^="http"]')?.href;
    }
    if (!link) return [];
    return [entry(heading.textContent.replace(/⭐.*$/, ''), parts.join(' '), link, date, report)];
  });
}

const daily = [
  ['rss-reader', d => git + 'rss-reader/main/docs/_posts/' + d + '-daily-briefing.md',
    d => pages + 'rss-reader/posts/' + d.replaceAll('-', '/') + '/daily-briefing/'],
  ['auto-trend', d => git + 'auto-trend/master/docs/daily/' + d + '.md',
    d => pages + 'auto-trend/daily/' + d + '.html'],
  ['zotero', d => git + 'zotero-arxiv-daily/main/site/daily/' + d + '.md',
    d => pages + 'zotero-arxiv-daily/daily/' + d + '.html'],
  ['horizon', d => horizon + d.replaceAll('-', '/') + '/summary-zh.html',
    d => horizon + d.replaceAll('-', '/') + '/summary-zh.html'],
];

function requirePayload(value) {
  if (value === null) throw new Error('入口不存在');
  return value;
}

async function feedMerge(days, get) {
  const base = pages + 'feedmerge/';
  const archive = JSON.parse(requirePayload(await get(base + 'archive-data.json')));
  if (!archive.days || typeof archive.days !== 'object') throw new Error('没有日报存档');
  return days.map(date => {
    const day = archive.days[date];
    const report = base + 'daily/' + date + '.html';
    return { date, status: day ? 'ok' : '缺刊',
      items: (day?.items || []).map(x => entry(x.source.name, x.summary, x.source.url, date, report)) };
  });
}

async function rssFeed(days, get) {
  const report = pages + 'rss-feed/';
  const html = requirePayload(await get(report));
  const raw = html.match(/^\s*const DATA = (\{[^\r\n]+\});\s*$/m)?.[1];
  if (!raw) throw new Error('仪表盘缺少公开数据');
  const { items } = JSON.parse(raw);
  const groups = Map.groupBy(items, x => dayOf(x.pubDate));
  return days.map(date => {
    const candidates = (groups.get(date) || []).filter(x =>
      x.category !== 'video' && x.link && relevant.test(x.title + ' ' + x.description));
    // 同一来源每天最多三个候选，避免高频网站占满周报。
    const varied = [...Map.groupBy(candidates, x => x.source).values()]
      .flatMap(group => group.slice(0, 3))
      .sort((a, b) => Number(relevant.test(b.title)) - Number(relevant.test(a.title))).slice(0, 24);
    return { date, status: groups.has(date) ? 'ok' : '快照无该日记录',
      items: varied.map(x => entry(x.title, x.description, x.link, date, report)) };
  });
}

async function starDissect(days, get, pool) {
  const entries = JSON.parse(requirePayload(await get(star + 'api/entries')));
  const dated = entries.map(row => ({ ...row,
    day: dayOf(row.created_at?.replace(' ', 'T') + 'Z') }));
  const matches = dated.filter(row => days.includes(row.day) &&
    Number.isSafeInteger(row.id) && /^[\w.-]+\/[\w.-]+$/.test(row.full_name));
  const products = await pool(matches, async row => {
    try {
      const doc = await get(star + 'api/reports/' + row.id + '/export');
      if (!doc) throw new Error('报告导出缺失');
      const report = star + 'reports/' + row.full_name.replace('/', '__') + '/' + row.id + '/';
      const body = doc.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
      const sections = body.split(/^## /m).slice(1).map(x => compact(x).slice(0, 200));
      return { date: row.day, item: entry(row.full_name, sections.join(' ｜ ') || body,
        'https://github.com/' + row.full_name, row.day, report, 1000) };
    } catch {
      return { date: row.day, failed: true };
    }
  });
  return days.map(date => {
    const reports = products.filter(x => x.date === date);
    return { date, status: reports.some(x => x.failed) ? '部分报告未读到' : 'ok',
      items: reports.flatMap(x => x.item ? [x.item] : []) };
  });
}

async function fluxSift(days, get, pool) {
  const home = documentFor(requirePayload(await get(flux)));
  const root = home.querySelector('main.home-shell, .vp-doc');
  if (!root) throw new Error('没有公开报告目录');
  const months = new Set(days.map(d => d.slice(0, 7)));
  const paths = [];
  for (const heading of root.querySelectorAll('h2')) {
    if (!months.has(heading.textContent.match(/\d{4}-\d{2}/)?.[0])) continue;
    const list = heading.nextElementSibling;
    if (list?.tagName === 'UL') {
      for (const a of [...list.querySelectorAll('li > a[href^="/"]')].slice(0, 65)) {
        const inlineDate = a.querySelector('.doc-date')?.textContent.match(/\d{4}-\d{2}-\d{2}/)?.[0];
        if (inlineDate && !days.includes(inlineDate)) continue;
        paths.push(a);
      }
    }
  }
  const products = await pool(paths, async a => {
    try {
      const report = urlFor(a.getAttribute('href'), flux);
      if (!report.startsWith(flux)) return {};
      const html = await get(report);
      if (!html) return { failed: true };
      const post = documentFor(html);
      const date = (post.querySelector('.meta-list, .reader-meta')?.textContent ||
        a.querySelector('.doc-date')?.textContent || '').match(/\d{4}-\d{2}-\d{2}/)?.[0];
      if (!date) return { failed: true };
      if (!days.includes(date)) return {};
      const article = post.querySelector('article.prose, .vp-doc');
      if (!article) return { failed: true };
      const title = a.querySelector('.doc-title')?.textContent || a.textContent;
      const parts = [...article.querySelectorAll('h2, h3, p')].slice(0, 24);
      return { item: entry(title, parts.map(x => x.textContent).join(' '), report, date, report, 920) };
    } catch {
      return { failed: true };
    }
  });
  const partial = products.some(x => x.failed);
  return days.map(date => ({ date, status: partial ? '部分报告未读到' : 'ok',
    items: products.flatMap(x => x.item?.date === date ? [x.item] : []) }));
}

async function pool(items, fn, workers = 5) {
  const results = Array(items.length);
  let index = 0;
  await Promise.all(Array.from({ length: Math.min(items.length, workers) }, async () => {
    while (index < items.length) {
      const slot = index++;
      results[slot] = await fn(items[slot]);
    }
  }));
  return results;
}

async function collect(days, get = read) {
  const jobs = daily.map(([name, source, report]) => [name, () => pool(days, async date => {
    try {
      const content = await get(source(date));
      const items = !content ? [] : name === 'horizon'
        ? horizonEntries(content, date, report(date))
        : markdownEntries(content, name, date, report(date));
      return { date, status: content ? (items.length ? 'ok' : '无可解析条目') : '缺刊', items };
    } catch (error) {
      return { date, status: error.message, items: [] };
    }
  }, 2)]);
  jobs.push(['feedmerge', () => feedMerge(days, get)], ['rss-feed', () => rssFeed(days, get)],
    ['stardissect', () => starDissect(days, get, pool)], ['fluxsift', () => fluxSift(days, get, pool)]);
  return Promise.all(jobs.map(async ([name, work]) => {
    try {
      return { name, days: await work() };
    } catch (error) {
      return { name, days: [], error: error.message };
    }
  }));
}

module.exports = { collect, dayOf, completedWeek, markdownEntries, horizonEntries, urlFor, read };
