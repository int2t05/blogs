/* 周报文章生成器。
 * 抓取过去 7 天两个来源的每日摘要页，调用 OpenAI 兼容 API 生成
 * 两篇 Hexo 格式博客文章。
 *
 * 必需环境变量：
 *   OPENAI_API_KEY  - LLM 服务 API 密钥
 * 可选环境变量：
 *   OPENAI_BASE_URL - API 基址（默认 https://api.deepseek.com）
 *   OPENAI_MODEL    - 模型名（默认 deepseek-chat） */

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
      return `你是一名科技编辑。请根据以下从 Horizon Daily AI 技术日报提取的近一周内容，撰写一篇 AI 周报博客。

写作风格（务必遵守）：
1. 用大白话，短句为主，一段别超过三行。
2. 不要扭捏文风：不写"急风骤雨""扎心""格调"这类修辞，不堆"深度思考""批判性分析"空话。
3. 分析本周新闻热点：点出每件事为什么重要、对谁有影响、当下正发生什么。
4. 涉及技术术语用一句通俗的话解释。
5. 每条新闻必须附带真实源链接（从原文提取）。

格式要求：
1. 标题格式：AI周报：<本周核心热点>，要具体。
2. 结构：按热点主题分节，不要"引言→总结展望"这种空架子。
3. 如果内容适合，用 mermaid 图表达关系或流程。
4. 输出完整的 Hexo markdown，包含 frontmatter：

---
title: <标题>
date: ${todayStr()}
tags:
  - news
  - 你认为合适的tag...
categories: tech
excerpt: <一句话摘要，直接说清本周热点>
---

注意：frontmatter 的 tags 必须包含 news。**frontmatter 已包含标题，正文不要重复一级标题 #，直接从第一段开始写，二级标题用 ##。**`;
    }
  },
  github: {
    name: 'GitHub Trending (Auto-Trend)',
    baseUrl: 'https://int2t05.github.io/auto-trend',
    dailyUrl: (day) => `/daily/${day.autotrend}.html`,
    systemPrompt() {
      return `你是一名科技编辑。请根据以下从 GitHub Trending 日报提取的近一周内容，撰写一篇 GitHub 趋势周报博客。

写作风格（务必遵守）：
1. 用大白话，短句为主，一段别超过三行。
2. 不要扭捏文风：不写"惊艳""强悍""开启新纪元"这类感叹词，不堆空话。
3. 分析本周热点：点出这些项目为什么现在火、反映了什么趋势、对开发者有什么实际价值。
4. 涉及技术术语用一句通俗的话解释。
5. 每个提及的项目必须附 GitHub 链接（从原文提取）。

格式要求：
1. 标题格式：GitHub趋势周报：<本周核心热点>，要具体。
2. 结构：按主题分类（如 AI/ML、开发工具、基础设施）分节推荐，讲清每个项目的亮点和适用场景。
3. 如果内容适合，用 mermaid 图表达项目关系或技术结构。
4. 输出完整的 Hexo markdown，包含 frontmatter：

---
title: <标题>
date: ${todayStr()}
tags:
  - github
  - 你认为合适的tag...
categories: tech
excerpt: <一句话摘要，直接说清本周热点>
---

注意：frontmatter 的 tags 必须包含 github。**frontmatter 已包含标题，正文不要重复一级标题 #，直接从第一段开始写，二级标题用 ##。**`;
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
    max_tokens: 12000
  };

  console.log(`Calling LLM: ${OPENAI_MODEL} (${userContent.length} chars input)`);

  // 重试 3 次：LLM 调用偶发超时/限流，且输出截断时 finish_reason='length'
  for (let attempt = 1; attempt <= 3; attempt++) {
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
      console.log(`  attempt ${attempt}: HTTP ${res.status}`);
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw new Error(`LLM API error ${res.status}: ${errText.slice(0, 500)}`);
    }

    const data = await res.json();
    const choice = data.choices[0];
    const content = choice.message.content;

    // 截断检测：finish_reason='length' 表示 max_tokens 用尽，输出不完整
    if (choice.finish_reason === 'length') {
      console.log(`  attempt ${attempt}: finish_reason=length (truncated, ${content.length} chars)`);
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 2000 * attempt));
        continue;
      }
      console.log(`  max attempts reached, using truncated output`);
    }

    if (!content || !content.trim()) {
      console.log(`  attempt ${attempt}: empty content`);
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw new Error('LLM returned empty content after 3 attempts');
    }

    return content;
  }

  throw new Error('LLM call failed after 3 attempts');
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
  return writeBlogPost(slug, result);
}

// ── Post-generation verification ──────────────────────────────────────────

const { verifyPost } = (() => {
  // 内联轻量校验，避免运行时依赖 verify-post.js 的导出（保持脚本独立可跑）
  const fs = require('fs');
  const path = require('path');
  function verifyPost(filePath) {
    const failures = [];
    if (!fs.existsSync(filePath)) return [`文件不存在: ${filePath}`];
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (!content) return [`文件为空: ${filePath}`];

    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) {
      failures.push('缺 frontmatter');
    } else {
      const fm = fmMatch[1];
      if (!/^title:\s*\S/m.test(fm)) failures.push('frontmatter 缺 title');
      if (!/^date:\s*\d/m.test(fm)) failures.push('frontmatter 缺 date');
      if (!/^tags:/m.test(fm)) failures.push('frontmatter 缺 tags');
      if (!/^categories:/m.test(fm)) failures.push('frontmatter 缺 categories');
    }

    const body = content.replace(/^---[\s\S]*?---/, '').trim();
    if (body.length < 100) failures.push(`正文过短 (${body.length} 字符)，疑似截断`);

    const fenceCount = (content.match(/```/g) || []).length;
    if (fenceCount % 2 !== 0) failures.push('代码块未闭合（``` 出现 ' + fenceCount + ' 次）');

    const lines = content.split(/\r?\n/);
    let lastLine = '';
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].trim()) { lastLine = lines[i].trim(); break; }
    }
    if (lastLine) {
      const ok = /[。？！.?!）)）]$/.test(lastLine) || lastLine === '```' || lastLine === '---'
        || /\]\([^)]+\)$/.test(lastLine) || /<?https?:\/\/\S+>?$/.test(lastLine)
        || /^\[\^?\d+\]:/.test(lastLine);
      if (!ok) failures.push(`结尾未收束，疑似半句话: ...${lastLine.slice(-40)}`);
    }
    return failures;
  }
  return { verifyPost };
})();

const MAX_GENERATE_ATTEMPTS = 3;

async function generateBlogWithVerify(sourceKey) {
  for (let attempt = 1; attempt <= MAX_GENERATE_ATTEMPTS; attempt++) {
    console.log(`\n--- ${sourceKey} attempt ${attempt}/${MAX_GENERATE_ATTEMPTS} ---`);
    const filepath = await generateBlog(sourceKey);

    const failures = verifyPost(filepath);
    if (!failures.length) {
      console.log(`[verify] OK: ${path.basename(filepath)} 校验通过`);
      return;
    }
    console.error(`[verify] FAIL: ${path.basename(filepath)} 校验失败:`);
    for (const f of failures) console.error(`  - ${f}`);

    if (attempt < MAX_GENERATE_ATTEMPTS) {
      console.log(`[verify] 重新生成 ${sourceKey}...`);
      // 重新抓取内容（周内容可能因 LLM 变化需要重新聚合，但 fetchWeekContent 是幂等的）
    } else {
      throw new Error(`${sourceKey} 校验失败 ${MAX_GENERATE_ATTEMPTS} 次，放弃`);
    }
  }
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
      await generateBlogWithVerify(key);
    } catch (err) {
      console.error(`Failed: ${key} — ${err.message}`);
      process.exit(1);
    }
  }

  console.log('\n=== Done ===');
}

// Only run when executed directly, not when loaded as a Hexo plugin
if (require.main === module) main();
