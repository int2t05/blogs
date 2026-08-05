/* ============================================================
 * katex-render.js — 数学公式渲染（仅含公式的页面加载）
 *
 * 构建期（enhance-markdown.js）已把 $..$ / $$..$$ 标记为
 * .math-inline / .math-block，这里只负责把标记交给 katex。
 * 渲染失败（语法错误等）时保留原公式文本，不阻断页面。
 * ============================================================ */
(function () {
  'use strict';

  if (typeof window.katex !== 'function') return;

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.math-inline, .math-block').forEach(function (el) {
      const tex = el.textContent.replace(/^\$+|\$+$/g, '').trim();
      if (!tex) return;
      el.innerHTML = window.katex.renderToString(tex, {
        throwOnError: false, // 语法错误时输出错误样式而非抛异常
        displayMode: el.classList.contains('math-block'),
      });
    });
  });
})();
