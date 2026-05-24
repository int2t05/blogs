// Weekly blog post generator.
// Fetches daily summary pages from the past 7 days for both sources,
// then calls OpenAI-compatible API to produce two blog posts in Hexo format.
//
// Required env:
//   OPENAI_API_KEY  - API key for the LLM service
// Optional env:
//   OPENAI_BASE_URL - API base URL (default: https://api.openai.com/v1)
//   OPENAI_MODEL    - Model name (default: gpt-4o)

const fs = require('fs');
const path = require('path');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.deepseek.com';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'deepseek-chat';

const POSTS_DIR = path.join(__dirname, '..', 'source', '_posts');

// ── Date helpers (Asia/Shanghai) ──────────────────────────────────────────

function shanghaiDate() {
  const d = new Date();
  return new Date(d.getTime() + 8 * 60 * 60 * 1000);
}

function todayStr() {
  return shanghaiDate().toISOString().slice(0, 10);
}

// Return last N days as [{iso: "2026-05-24", horizon: "2026/05/24", autotrend: "2026-05-24"}]
function getPastWeek(n = 7) {
  const days = [];
  const now = shanghaiDate();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      iso: `${yyyy}-${mm}-${dd}`,
      horizon: `${yyyy}/${mm}/${dd}`,
      autotrend: `${yyyy}-${mm}-${dd}`
    });
  }
  return days;
}

// ── Fetch ─────────────────────────────────────────────────────────────────

async function fetchPage(url) {
  console.log(`  GET ${url}`);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'WeeklyBlogBot/1.0' }
  });
  if (!res.ok) {
    console.log(`  -> HTTP ${res.status}, skipping`);
    return null;
  }
  return res.text();
}

// ── Content extraction ────────────────────────────────────────────────────

function stripHtml(html) {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── Source definitions ────────────────────────────────────────────────────

const SOURCES = {
  ai: {
    name: 'AI News (Horizon Daily)',
    baseUrl: 'https://thysrael.github.io/Horizon',
    dailyUrl: (day) => `/${day.horizon}/summary-zh.html`,
    systemPrompt() {
      return `你是个人博客"二途序"的技术作者。请根据以下从 Horizon Daily AI技术日报 提取的近一周内容，撰写一篇深度博客文章。

要求：
1. 使用中文写作
2. 标题格式：AI周报：<本周核心主题>，要具体，不要泛泛
3. 总结本周最重要的 AI 新闻和技术动态，重点做技术层面的深度思考和利弊分析
4. 每条新闻必须附带源链接（从原文中提取）
5. 不要泛泛而谈，给出具体的技术细节、数据和你的批判性分析
6. 文章结构：引言 → 按主题分组的技术分析 → 总结展望
7. 输出完整的 Hexo markdown 文件内容，包含 frontmatter，格式如下：

---
title: <标题>
date: ${todayStr()}
tags:
  - news
  - 等等你认为可以加上的tag...
categories: tech
excerpt: <一句话摘要，吸引读者>
---

注意：frontmatter 中的 tags 必须包含 news。正文用 markdown 写。**重要：frontmatter 已包含标题，正文不要重复写一级标题 #，直接从引言或第一段开始写。** 二级标题用 ##。`;
    }
  },
  github: {
    name: 'GitHub Trending (Auto-Trend)',
    baseUrl: 'https://int2t05.github.io/auto-trend',
    dailyUrl: (day) => `/daily/${day.autotrend}.html`,
    systemPrompt() {
      return `你是个人博客"二途序"的技术作者。请根据以下从 GitHub Trending 日报提取的近一周内容，撰写一篇深度博客文章。

要求：
1. 使用中文写作
2. 标题格式：GitHub趋势周报：<本周核心主题>，要具体，不要泛泛
3. 总结本周 GitHub 上最值得关注的开源项目，分析每个项目的创新点、技术亮点和适用场景
4. 分类推荐（如 AI/ML、开发工具、基础设施等），给出你的判断和推荐理由
5. 每个提及的项目必须附带 GitHub 链接
6. 要有深度的技术分析和批判性思考，不只是罗列项目
7. 文章结构：引言 → 分类推荐与分析 → 趋势观察 → 总结
8. 输出完整的 Hexo markdown 文件内容，包含 frontmatter，格式如下：

---
title: <标题>
date: ${todayStr()}
tags:
  - github
  - 等等你认为可以加上的tag...
categories: tech
excerpt: <一句话摘要，吸引读者>
---

注意：frontmatter 中的 tags 必须包含 github。正文用 markdown 写。**重要：frontmatter 已包含标题，正文不要重复写一级标题 #，直接从引言或第一段开始写。** 二级标题用 ##。`;
    }
  }
};

// ── LLM call ──────────────────────────────────────────────────────────────

async function callLLM(systemPrompt, userContent) {
  const url = `${OPENAI_BASE_URL}/chat/completions`;
  const body = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent }
    ],
    temperature: 0.7,
    max_tokens: 8000
  };

  console.log(`Calling LLM: ${OPENAI_MODEL} (${userContent.length} chars input)`);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM API error ${res.status}: ${errText.slice(0, 500)}`);
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

// ── Fetch all daily pages and aggregate ───────────────────────────────────

async function fetchWeekContent(source) {
  const days = getPastWeek(7);
  const contents = [];

  for (const day of days) {
    const url = source.baseUrl + source.dailyUrl(day);
    const html = await fetchPage(url);
    if (html) {
      const text = stripHtml(html);
      if (text.length > 100) {
        console.log(`  -> ${text.length} chars from ${day.iso}`);
        contents.push({ date: day.iso, text });
      }
    }
  }

  if (contents.length === 0) {
    throw new Error(`No daily content found for ${source.name} in the past 7 days`);
  }

  // Build combined content, truncating each day to manage total length
  const maxPerDay = 6000;
  const parts = contents.map(c =>
    `=== ${c.date} ===\n${c.text.length > maxPerDay ? c.text.slice(0, maxPerDay) + '\n[... truncated ...]' : c.text}`
  );

  return parts.join('\n\n');
}

// ── Write output ──────────────────────────────────────────────────────────

function writeBlogPost(slug, content) {
  const date = todayStr();
  const filename = `${date}-${slug}.md`;
  const filepath = path.join(POSTS_DIR, filename);

  // Ensure we have clean markdown starting with frontmatter
  const mdMatch = content.match(/---[\s\S]*?---[\s\S]*/);
  const markdown = mdMatch ? mdMatch[0] : content;

  fs.writeFileSync(filepath, markdown, 'utf-8');
  console.log(`Written: ${filepath}`);
  return filepath;
}

// ── Main ──────────────────────────────────────────────────────────────────

async function generateBlog(sourceKey) {
  const source = SOURCES[sourceKey];
  console.log(`\n=== ${source.name} ===`);

  console.log('Fetching past 7 days...');
  const weekContent = await fetchWeekContent(source);

  console.log(`Total aggregated: ${weekContent.length} chars`);

  const systemPrompt = source.systemPrompt();
  const userContent = `以下是近一周的每日内容汇总。请基于这些内容撰写博客文章。\n\n${weekContent}`;

  const result = await callLLM(systemPrompt, userContent);
  if (!result) throw new Error(`Empty response from LLM for ${source.name}`);

  const slug = sourceKey === 'ai' ? 'weekly-ai-news' : 'weekly-github-trending';
  writeBlogPost(slug, result);
}

async function main() {
  if (!OPENAI_API_KEY) {
    console.error('ERROR: OPENAI_API_KEY environment variable is required');
    process.exit(1);
  }

  console.log(`API: ${OPENAI_BASE_URL}`);
  console.log(`Model: ${OPENAI_MODEL}`);
  console.log(`Date: ${todayStr()}`);

  for (const key of ['ai', 'github']) {
    try {
      await generateBlog(key);
    } catch (err) {
      console.error(`Failed: ${key} — ${err.message}`);
      process.exit(1);
    }
  }

  console.log('\n=== Done ===');
}

// Only run when executed directly, not when loaded as a Hexo plugin
if (require.main === module) main();
