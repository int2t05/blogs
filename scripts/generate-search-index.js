/* ============================================================
 * generate-search-index.js — 构建期生成全站搜索索引
 *
 * 为什么在构建期生成而不是运行时扫描：
 * - 静态站没有后端，运行时扫描需下载全部文章 HTML，索引
 *   预先压缩为一个小 JSON，一次 fetch 即可搜索全站
 * - 索引只含 标题/标签/摘要/日期/URL，不含全文：
 *   匹配范围与体积的权衡（全文搜索会放大索引 5-10 倍）
 * ============================================================ */
hexo.extend.generator.register('search-index', function (locals) {
  const stripHtml = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // hexo 8 的 locals 为扁平结构：posts 即全部已发布文章
  const items = locals.posts.sort('date', -1).map((post) => ({
    title: post.title,
    url: this.config.root + post.path,
    // post.date 为 moment 对象，按站点时区格式化，避免 toISOString 的 UTC 偏移
    date: post.date.format('YYYY-MM-DD'),
    tags: post.tags.map((t) => t.name),
    excerpt: post.excerpt || stripHtml(post.content).slice(0, 200),
  }));

  return {
    path: 'search.json',
    data: JSON.stringify(items),
  };
});
