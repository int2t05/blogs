/* ============================================================
 * enhance-markdown.js — 构建期内容增强
 *
 * 职责（按渲染管线顺序）：
 * 1. before_post_render (priority 1)：在 hexo 的 backtick_code_block
 *    (priority 10) 之前拦截 ```mermaid 围栏，转成 {% mermaid %} tag。
 *    若晚于它处理，围栏会被 highlight.js 吞掉语言信息渲染成
 *    plaintext 代码块，图表内容就丢了。
 * 2. tag 'mermaid'：把源码包进 <pre class="mermaid-source">——
 *    刻意用 pre/code 而不是普通 div：hexo-filter-copywriting 会保护
 *    pre/code 内的文本节点，中文 label 不会被 pangu 插入空格破坏语法。
 * 3. after_post_render (priority 200)：对渲染后的 HTML 做四件事——
 *    标题锚点补名称、数学公式标记（$..$ / $$..$$，跳过代码块）、GitHub 风格
 *    告警块、表格外包横向滚动容器；同时给页面打 hasMermaid/hasMath 标记，
 *    供模板决定是否注入渲染脚本。
 *
 * 结构说明：hexo 注册代码包在 typeof hexo 检查里——node 单测
 * require 本文件时只取纯函数，不触发 hexo 全局调用。
 * ============================================================ */

/* ---------- 纯函数（供注册与单测共用） ---------- */

/* 数学公式：$$ 块级 / $ 行内，跳过 highlight 代码块。
 * 刻意用 code/pre 承载：copywriting 保护其文本，公式不被空格规则污染 */
function wrapMath(html) {
  const parts = html.split(/(<figure class="highlight[^>]*>[\s\S]*?<\/figure>)/g);
  return parts.map((part, i) => {
    if (i % 2 === 1) return part; // 代码块原样保留
    part = part.replace(/\$\$([\s\S]+?)\$\$/g, function (m, tex) {
      return '<pre class="math-block"><code>' + tex.trim() + '</code></pre>';
    });
    // 行内公式不跨行（[^$\n]），避免误吞整个段落
    return part.split(/(<pre class="math-block">[\s\S]*?<\/pre>)/g).map((seg, j) => {
      if (j % 2 === 1) return seg;
      return seg.replace(/\$([^$\n]+?)\$/g, function (m, tex) {
        return '<code class="math-inline">' + tex.trim() + '</code>';
      });
    }).join('');
  }).join('');
}

/* GitHub 风格告警块：> [!NOTE] 等引用块转为样式化 div */
function wrapAlerts(html) {
  return html.replace(/<blockquote>([\s\S]*?)<\/blockquote>/g, function (m, inner) {
    const first = inner.match(/<p>(\[!(NOTE|TIP|WARNING|DANGER)\]\s*[\s\S]*?)<\/p>/);
    if (!first) return m;
    const type = first[2].toLowerCase();
    const cleaned = inner.replace(/<p>\[!(NOTE|TIP|WARNING|DANGER)\]\s*/, '<p>');
    return '<div class="alert alert-' + type + '">' + cleaned + '</div>';
  });
}

/* 表格外包容器：窄屏横向滚动而非挤压表格 */
function wrapTables(html) {
  return html.replace(/<table>([\s\S]*?)<\/table>/g,
    '<div class="table-wrap"><table>$1</table></div>');
}

/* 标题锚点：渲染器（hexo-renderer-markdown-it）输出的 <a class="headerlink"> 是
 * 空链接——没有可读名称，还会进入 Tab 顺序。补上名称并移出 Tab 顺序；
 * 键盘用户走右侧目录跳转，鼠标用户悬浮标题即可看到 #。 */
function labelHeaderLinks(html) {
  return html.replace(/<a class="headerlink" href="(#[^"]*)"><\/a>/g,
    '<a class="headerlink" href="$1" tabindex="-1" aria-label="本节链接"></a>');
}

/* ---------- hexo 注册（node 单测环境无 hexo 全局，跳过） ---------- */
if (typeof hexo !== 'undefined') {
  hexo.extend.filter.register('before_post_render', function (data) {
    data.content = data.content.replace(/```mermaid\s*\n([\s\S]*?)```/g, function (m, code) {
      return '{% mermaid %}\n' + code.trim() + '\n{% endmermaid %}';
    });
    return data;
  }, 1);

  // 块级 tag（{% mermaid %}…{% endmermaid %}）必须声明 ends: true
  hexo.extend.tag.register('mermaid', function (args, content) {
    // 源码 HTML 转义后放入 pre：浏览器解析时 textContent 会还原原文，
    // mermaid.render 读取 pre.textContent 不受转义影响
    const source = content.trim()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return '<div class="mermaid-viewer">' +
      '<pre class="mermaid-source"><code>' + source + '</code></pre>' +
      '<div class="mermaid-content" aria-hidden="true"></div>' +
      '<div class="mermaid-toolbar">' +
        '<button type="button" data-action="zoom-in" aria-label="放大">+</button>' +
        '<button type="button" data-action="zoom-out" aria-label="缩小">&#8722;</button>' +
        '<button type="button" data-action="reset" aria-label="复位">&#10226;</button>' +
        '<button type="button" data-action="fullscreen" aria-label="全屏">&#9974;</button>' +
      '</div>' +
    '</div>';
  }, { ends: true });

  hexo.extend.filter.register('after_post_render', function (data) {
    const enhanced = wrapTables(wrapAlerts(wrapMath(labelHeaderLinks(data.content))));
    data.content = enhanced;
    // 标记页面是否含图表/公式，模板据此按需注入渲染脚本与样式
    if (enhanced.indexOf('mermaid-viewer') !== -1) data.hasMermaid = true;
    if (enhanced.indexOf('math-inline') !== -1 || enhanced.indexOf('math-block') !== -1) data.hasMath = true;
    return data;
  }, 200);
}

/* 导出纯函数供 node 单测；hexo 加载脚本时此赋值无副作用 */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { wrapMath, wrapAlerts, wrapTables, labelHeaderLinks };
}
