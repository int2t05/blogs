/* ============================================================
 * list-core.js — 列表过滤/分页纯函数（浏览器 / node 双环境）
 *
 * 设计决策（why）：
 * - 算法与 DOM 分离成独立文件：node 可直接 require 做单测，
 *   无需打开浏览器（项目测试约束）。模式仿 search-core.js。
 * - 过滤先于分页：这是筛选 bug 的根治——旧实现在服务端分页的
 *   DOM 子集上做 hidden 过滤，跨页文章根本不在 DOM 里，筛不出来。
 *   这里在数据层先 filter 再 paginate，DOM 层只渲染结果。
 * - 大小写不敏感：容忍源 frontmatter 标签大小写不一（AI/ai），
 *   与 search-core.js 的 fieldHit 语义一致。
 * ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api; // node：供单测引用
  } else {
    root.ListCore = api; // 浏览器：供 list.js 引用
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* 过滤：空/null 标签返回全部副本（不污染原数组）。
   * 大小写不敏感——源标签可能 AI/ai 混用 */
  function filterByTag(posts, tag) {
    if (!tag) return posts.slice();
    const lower = tag.toLowerCase();
    return posts.filter((p) =>
      (p.tags || []).some((t) => t.toLowerCase() === lower)
    );
  }

  /* 分页：page 从 1 开始，非正数兜底为 1。
   * 返回 { items, total }——total 供页码栏渲染 */
  function paginate(posts, page, perPage) {
    const safePage = Math.max(1, page || 1);
    const total = Math.ceil(posts.length / perPage) || 1;
    const start = (safePage - 1) * perPage;
    return { items: posts.slice(start, start + perPage), total };
  }

  /* 数字页码序列：总页数 ≤ 7 全显；否则当前页居中 + 省略号。
   * 省略号用字符串 '...'，DOM 层据此渲染不可点占位 */
  function pageRange(current, total) {
    if (total <= 7) return range(1, total);
    if (current <= 3) return [1, 2, 3, '...', total];
    if (current >= total - 2) return [1, '...', total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  /* 聚合全部标签 + 文章数，大小写合并（取首次出现的大小写形式）。
   * 排序：文章数降序，同数按 name 小写字母序。
   * 供标签栏动态生成，与列表数据同源（不依赖服务端 site.tags） */
  function collectTags(posts) {
    const map = new Map(); // key = 小写名，value = { name, count }
    posts.forEach((p) => {
      (p.tags || []).forEach((t) => {
        const key = t.toLowerCase();
        const existing = map.get(key);
        if (existing) existing.count++;
        else map.set(key, { name: t, count: 1 });
      });
    });
    return Array.from(map.values()).sort((a, b) =>
      b.count !== a.count ? b.count - a.count : a.name.localeCompare(b.name)
    );
  }

  function range(start, end) {
    const out = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }

  /* HTML 转义：标题/标签/摘要来自 frontmatter，可能含 < & "，直接拼串会注入 */
  function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
    }[c]));
  }

  /* 单篇文章的条目 HTML。
   * 首页 index.ejs 与分类/标签页 taxonomy.ejs 的服务端首屏必须输出同样的结构，
   * 否则 list.js 接管后版面会跳变——改这里就要同步改这两个模板。
   * 放在 core 里而不是 list.js：这样 node 可直接单测（项目测试不开浏览器）。 */
  function cardHTML(post) {
    const url = escapeHtml(post.url);
    const date = escapeHtml(post.date);
    const tags = (post.tags || []).slice(0, 4)
      .map((t) => '<span class="tag-chip">' + escapeHtml(t) + '</span>').join('');
    return '<article class="post-card" data-permalink="' + url + '" tabindex="0">' +
      '<time class="post-card-date" datetime="' + date + '">' + date + '</time>' +
      '<div class="post-card-main">' +
        '<h2 class="post-card-title"><a href="' + url + '">' + escapeHtml(post.title) + '</a></h2>' +
        (post.excerpt ? '<p class="post-card-excerpt">' + escapeHtml(post.excerpt) + '</p>' : '') +
        (tags ? '<div class="post-card-meta">' + tags + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  return { filterByTag, paginate, pageRange, collectTags, escapeHtml, cardHTML };
});
