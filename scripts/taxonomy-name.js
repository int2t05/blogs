/* 分类的显示名与显示顺序。
 * slug 保持英文短词：分类地址（/categories/tech/）稳定，改名不改地址。
 * 新增分类只在这里登记一次，模板、入口页与单测都从这里取。
 * node 单测 require 本文件时没有 hexo 全局，所以注册部分放在 typeof 检查里。 */
'use strict';

const categories = {
  ai: { name: 'AI 工程', order: 1 },
  tech: { name: '工程实践', order: 2 },
  research: { name: '科研训练', order: 3 },
  life: { name: '生活', order: 4 },
  digest: { name: '科技与科研周报', order: 5 },
  'ai-weekly': { name: 'AI 周报', order: 6 },
  'github-weekly': { name: 'GitHub 周报', order: 7 },
  monthly: { name: '月报', order: 8 },
  uncategorized: { name: '未分类', order: 99 },
};

function lookup(name) {
  return Object.hasOwn(categories, name) ? categories[name] : null;
}

/* 显示名：分类查表，标签原样返回 */
function taxonomyName(kind, name) {
  if (kind !== 'category') return name;
  const entry = lookup(name);
  return entry ? entry.name : name;
}

/* 显示顺序：先文章（按主题），再期刊（周报、月报）；未登记的分类排在中间 */
function taxonomyRank(kind, name) {
  if (kind !== 'category') return 0;
  const entry = lookup(name);
  return entry ? entry.order : 50;
}

if (typeof hexo !== 'undefined') {
  hexo.extend.helper.register('taxonomy_name', taxonomyName);
  hexo.extend.helper.register('taxonomy_rank', taxonomyRank);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { categories, taxonomyName, taxonomyRank };
}
