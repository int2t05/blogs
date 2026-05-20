// Strip <html><head></head><body> wrapper from post.content.
// Browsers tolerate nested <html> in rendered pages, but RSS readers
// (Feedly, etc.) reject full HTML docs inside <content> elements.
hexo.extend.filter.register('after_post_render', function(data) {
  const prefix = '<html><head></head><body>';
  const suffix = '</body></html>';
  if (data.content && data.content.startsWith(prefix) && data.content.endsWith(suffix)) {
    data.content = data.content.slice(prefix.length, -suffix.length);
  }
  return data;
}, 999);
