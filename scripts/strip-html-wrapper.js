/* 剥离 post.content 外层的 <html><head></head><body> 包裹。
 * 浏览器能容忍嵌套 <html>，但 RSS 阅读器（Feedly 等）会拒绝
 * <content> 内的完整 HTML 文档。 */
hexo.extend.filter.register('after_post_render', function(data) {
  const prefix = '<html><head></head><body>';
  const suffix = '</body></html>';
  if (data.content && data.content.startsWith(prefix) && data.content.endsWith(suffix)) {
    data.content = data.content.slice(prefix.length, -suffix.length);
  }
  return data;
}, 999);
