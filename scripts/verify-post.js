/* Post-generation verification for weekly blog posts.
 *
 * Lightweight structural checks to catch LLM truncation before commit/push.
 * Exit 0 = pass, 1 = fail (caller should retry or abort).
 *
 * Usage: node scripts/verify-post.js <post.md> [<post.md> ...]
 */
'use strict';

const fs = require('fs');
const path = require('path');

function verifyPost(filePath) {
  const failures = [];

  if (!fs.existsSync(filePath)) {
    return [`文件不存在: ${filePath}`];
  }

  const content = fs.readFileSync(filePath, 'utf-8').trim();
  if (!content) {
    return [`文件为空: ${filePath}`];
  }

  // 1. frontmatter 完整：--- 配对，含必需字段
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    failures.push('缺 frontmatter（未找到开头的 --- ... --- 块）');
  } else {
    const fm = fmMatch[1];
    if (!/^title:\s*\S/m.test(fm)) failures.push('frontmatter 缺 title');
    if (!/^date:\s*\d/m.test(fm)) failures.push('frontmatter 缺 date');
    if (!/^tags:/m.test(fm)) failures.push('frontmatter 缺 tags');
    if (!/^categories:/m.test(fm)) failures.push('frontmatter 缺 categories');
  }

  // 2. 正文非空（frontmatter 之后）且 ≥ 100 字符
  const body = content.replace(/^---[\s\S]*?---/, '').trim();
  if (body.length < 100) {
    failures.push(`正文过短 (${body.length} 字符)，疑似截断`);
  }

  // 3. 代码块配对闭合（``` 出现偶数次）
  const fenceCount = (content.match(/```/g) || []).length;
  if (fenceCount % 2 !== 0) {
    failures.push('代码块未闭合（``` 出现 ' + fenceCount + ' 次，应为偶数）');
  }

  // 4. 结尾收束：最后非空行以句号/问号/感叹号/代码块/分割线/链接/引用收尾
  const lines = content.split(/\r?\n/);
  let lastLine = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].trim()) {
      lastLine = lines[i].trim();
      break;
    }
  }
  if (lastLine) {
    const endsClosed = /[。？！.?!）)）]$/.test(lastLine);
    const endsFence = lastLine === '```';
    const endsHr = lastLine === '---';
    const endsLink = /\]\([^)]+\)$/.test(lastLine);
    const endsUrl = /<?https?:\/\/\S+>?$/.test(lastLine);
    const endsRef = /^\[\^?\d+\]:/.test(lastLine) && /\S/.test(lastLine);
    if (!endsClosed && !endsFence && !endsHr && !endsLink && !endsUrl && !endsRef) {
      failures.push(`结尾未收束，疑似半句话: ...${lastLine.slice(-40)}`);
    }
  }

  return failures;
}

function main() {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('用法: node scripts/verify-post.js <post.md> [<post.md> ...]');
    process.exit(1);
  }

  let allPass = true;
  for (const f of files) {
    const failures = verifyPost(f);
    const name = path.basename(f);
    if (!failures.length) {
      console.log(`[verify] OK: ${name} 结构校验通过`);
    } else {
      console.error(`[verify] FAIL: ${name} 校验失败:`);
      for (const x of failures) console.error(`  - ${x}`);
      allPass = false;
    }
  }

  process.exit(allPass ? 0 : 1);
}

// 仅在直接执行时运行（node scripts/verify-post.js <post.md>）。
// hexo 构建时会自动加载 scripts/ 下所有 .js，此时 require.main !== module，
// main() 不触发——否则会把 hexo 命令行参数（如 'generate'）误当文件名校验，
// 报「文件不存在」并 exit(1)，导致 vercel 构建失败。
// 与 scripts/generate-weekly-blogs.js 末尾的守卫写法保持一致。
if (require.main === module) main();
