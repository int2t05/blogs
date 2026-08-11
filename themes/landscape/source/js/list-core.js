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

  return { filterByTag, paginate, pageRange, collectTags };
});
