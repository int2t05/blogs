/* ============================================================
 * search-core.js — 搜索匹配纯函数（浏览器 / node 双环境）
 *
 * 设计决策（why）：
 * - 算法与 DOM 分离成独立文件：node 可直接 require 做单测，
 *   无需打开浏览器（项目测试约束）
 * - 匹配语义：多关键词 AND + 大小写不敏感子串匹配，
 *   命中范围 = 标题 ∪ 标签 ∪ 摘要（索引不含全文，保持索引小）
 * - 排序：标题命中关键词多的排前，其余按日期降序
 * ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api; // node 环境：供单测引用
  } else {
    root.SearchCore = api; // 浏览器环境：供 search.js 引用
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* 查询切词：空白与常见标点作分隔，统一小写（中文无空格分词，按整词子串匹配） */
  function tokenize(query) {
    return query.toLowerCase().split(/[\s,，。;；、'"!！?？()（）\[\]{}:：/\\|]+/).filter(Boolean);
  }

  /* 单条记录对单个关键词的命中判定 */
  function fieldHit(record, keyword) {
    return record.title.toLowerCase().indexOf(keyword) !== -1 ||
      (record.excerpt || '').toLowerCase().indexOf(keyword) !== -1 ||
      (record.tags || []).some((t) => t.toLowerCase().indexOf(keyword) !== -1);
  }

  /* 主入口：返回命中记录（最多 8 条），标题命中优先、日期降序 */
  function search(query, index) {
    const keywords = tokenize(query);
    if (!keywords.length) return [];
    const hits = index.filter((r) => keywords.every((k) => fieldHit(r, k)));
    hits.sort((a, b) => {
      const titleHits = (r) => keywords.filter((k) => r.title.toLowerCase().indexOf(k) !== -1).length;
      const diff = titleHits(b) - titleHits(a);
      if (diff) return diff;
      return new Date(b.date) - new Date(a.date);
    });
    return hits.slice(0, 8);
  }

  return { tokenize, search };
});
