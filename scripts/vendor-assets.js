/* ============================================================
 * vendor-assets.js — 构建期把第三方库 dist 复制到 public/js/vendor/
 *
 * 为什么构建期复制而非提交源码：仓库保持纯净（不提交 ~3MB 压缩库），
 * package.json 作为依赖的唯一真相来源，锁版本可复现构建。
 * 仅复制用到的文件：mermaid ESM 单文件 + katex js/css/字体。
 * ============================================================ */
const fs = require('fs');
const path = require('path');

hexo.extend.generator.register('vendor-assets', function () {
  const dist = (p) => path.join(this.base_dir, 'node_modules', p);
  const emit = (src, dest) => ({
    path: dest,
    data: fs.readFileSync(dist(src)),
  });

  const assets = [
    emit('mermaid/dist/mermaid.esm.min.mjs', 'js/vendor/mermaid.esm.min.mjs'),
    emit('katex/dist/katex.min.js', 'js/vendor/katex/katex.min.js'),
    emit('katex/dist/katex.min.css', 'js/vendor/katex/katex.min.css'),
  ];

  // mermaid v11 是分块 ESM：入口相对引用 ./chunks/mermaid.esm.min/，只复制该套
  // （dist 下另有 mermaid.esm / mermaid.core 两套重复产物，不复制）
  const chunksDir = dist('mermaid/dist/chunks/mermaid.esm.min');
  fs.readdirSync(chunksDir, { recursive: true })
    .filter((f) => f.endsWith('.mjs'))
    .forEach((f) => assets.push(emit('mermaid/dist/chunks/mermaid.esm.min/' + f, 'js/vendor/chunks/mermaid.esm.min/' + f)));

  // katex 字体按需下载（浏览器只拉取实际用到的 woff2）
  const fontsDir = dist('katex/dist/fonts');
  fs.readdirSync(fontsDir)
    .filter((f) => f.endsWith('.woff2'))
    .forEach((f) => assets.push(emit('katex/dist/fonts/' + f, 'js/vendor/katex/fonts/' + f)));

  return assets;
});
