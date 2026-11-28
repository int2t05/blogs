/* 翻译默认分类名称，保留已有分类地址和文章元数据。 */
'use strict';

const categories = { tech: '技术', life: '生活', uncategorized: '未分类' };
hexo.extend.helper.register('taxonomy_name', function(kind, name) {
  return kind === 'category' && Object.hasOwn(categories, name) ? categories[name] : name;
});
