/* ============================================================
 * enhance-markdown.test.js — 构建期内容增强单测（node --test）
 * 运行：node --test tests/
 * ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert');
const { wrapMath, wrapAlerts, wrapTables, labelHeaderLinks } = require('../scripts/enhance-markdown.js');

/* ---------- 数学公式 ---------- */
test('wrapMath：行内公式包 math-inline', () => {
  const out = wrapMath('<p>欧拉公式 $e^{i\\pi}+1=0$ 很美</p>');
  assert.ok(out.includes('<code class="math-inline">e^{i\\pi}+1=0</code>'));
  assert.ok(out.includes('欧拉公式'));
});

test('wrapMath：块级公式包 math-block（多行）', () => {
  const out = wrapMath('<p>$$\\int_0^1 x dx = \\frac{1}{2}$$\n\n$$E=mc^2$$</p>');
  assert.ok(out.includes('<pre class="math-block"><code>\\int_0^1 x dx = \\frac{1}{2}</code></pre>'));
  assert.ok(out.includes('<pre class="math-block"><code>E=mc^2</code></pre>'));
});

test('wrapMath：代码块内的 $ 不受影响', () => {
  const html = '<figure class="highlight js"><pre>const cost = price * 1.2; // $120</pre></figure>';
  assert.strictEqual(wrapMath(html), html);
});

test('wrapMath：普通美元金额不误包（$100 后面没有配对的 $）', () => {
  const out = wrapMath('<p>价格 $100 起</p>');
  assert.strictEqual(out, '<p>价格 $100 起</p>');
});

/* ---------- 告警块 ---------- */
test('wrapAlerts：NOTE 引用块转 alert-note', () => {
  const out = wrapAlerts('<blockquote>\n<p>[!NOTE] 这是提示</p>\n</blockquote>');
  assert.ok(out.includes('<div class="alert alert-note">'));
  assert.ok(out.includes('这是提示'));
  assert.ok(!out.includes('blockquote'));
});

test('wrapAlerts：四种类型映射', () => {
  assert.ok(wrapAlerts('<blockquote>\n<p>[!TIP] a</p>\n</blockquote>').includes('alert-tip'));
  assert.ok(wrapAlerts('<blockquote>\n<p>[!WARNING] a</p>\n</blockquote>').includes('alert-warning'));
  assert.ok(wrapAlerts('<blockquote>\n<p>[!DANGER] a</p>\n</blockquote>').includes('alert-danger'));
});

test('wrapAlerts：普通引用块不动', () => {
  const html = '<blockquote>\n<p>普通引用</p>\n</blockquote>';
  assert.strictEqual(wrapAlerts(html), html);
});

test('wrapAlerts：多段内容保留其余段落', () => {
  const out = wrapAlerts('<blockquote>\n<p>[!NOTE] 首段</p>\n<p>第二段</p>\n</blockquote>');
  assert.ok(out.includes('首段'));
  assert.ok(out.includes('第二段'));
});

/* ---------- 表格包裹 ---------- */
test('wrapTables：table 外包横向滚动容器', () => {
  const html = '<table><tr><td>a</td></tr></table>';
  const out = wrapTables(html);
  assert.ok(out.startsWith('<div class="table-wrap"><table>'));
  assert.ok(out.endsWith('</table></div>'));
});

test('wrapTables：无表格内容不动', () => {
  const html = '<p>hello</p>';
  assert.strictEqual(wrapTables(html), html);
});

/* ---------- 标题锚点 ---------- */
test('labelHeaderLinks：空锚点补名称并移出 Tab 顺序', () => {
  const out = labelHeaderLinks('<h2 id="统一入口"><a class="headerlink" href="#统一入口"></a> 统一入口</h2>');
  assert.ok(out.includes('<a class="headerlink" href="#统一入口" tabindex="-1" aria-label="本节链接"></a>'));
  assert.ok(out.includes('统一入口</h2>'));
});

test('labelHeaderLinks：一次处理多个标题', () => {
  const out = labelHeaderLinks('<h2 id="a"><a class="headerlink" href="#a"></a>A</h2><h2 id="b"><a class="headerlink" href="#b"></a>B</h2>');
  assert.strictEqual((out.match(/aria-label="本节链接"/g) || []).length, 2);
});

test('labelHeaderLinks：正文链接不受影响', () => {
  const html = '<p><a href="https://example.com/">example</a> 与 <a class="btn" href="#top">顶部</a></p>';
  assert.strictEqual(labelHeaderLinks(html), html);
});
