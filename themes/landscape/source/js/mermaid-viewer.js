/* ============================================================
 * mermaid-viewer.js — 图表渲染 + 交互（仅含图表的页面加载）
 *
 * 设计要点（why）：
 * - 动态 import() 按需下载 mermaid（~1MB gzip），页面不含图表就不加载
 * - IntersectionObserver 延迟到图表进入视口（提前 200px）才渲染，
 *   滚动到图表附近时才开始下载，首屏不受影响
 * - 缩放/拖拽复用 main.js 暴露的 BlogTools.initPanzoom（单一实现）
 * - 主题切换后重渲染图表（MutationObserver 监听 data-theme），
 *   深色模式下 mermaid 用 dark 主题保持视觉一致
 * ============================================================ */
(function () {
  'use strict';

  const viewers = document.querySelectorAll('.mermaid-viewer');
  if (!viewers.length) return;

  const panzoms = new WeakMap(); // viewer -> panzoom 实例（工具栏按钮寻址）
  let mermaidPromise = null;

  function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default';
  }

  function loadMermaid() {
    if (!mermaidPromise) {
      mermaidPromise = import('/js/vendor/mermaid.esm.min.mjs');
      mermaidPromise.catch(() => { mermaidPromise = null; }); // 加载失败允许重试
    }
    return mermaidPromise;
  }

  function renderViewer(viewer) {
    const source = viewer.querySelector('.mermaid-source');
    const target = viewer.querySelector('.mermaid-content');
    if (!source || !target || viewer.dataset.rendered) return;
    viewer.dataset.rendered = '1';
    loadMermaid().then((mod) => {
      // v11 的 mermaid.esm.min.mjs 只 export default，命名空间需解构
      const mermaid = mod.default || mod;
      mermaid.initialize({ startOnLoad: false, theme: currentTheme() });
      const id = 'mermaid-' + Math.random().toString(36).slice(2, 8);
      return mermaid.render(id, source.textContent);
    }).then(({ svg }) => {
      target.innerHTML = svg;
      source.hidden = true; // 渲染完成，源码隐藏（保留在 DOM 供主题重渲染）
      const svgEl = target.firstElementChild;
      if (svgEl && window.BlogTools) panzoms.set(viewer, window.BlogTools.initPanzoom(viewer, svgEl));
    }).catch(() => {
      // 渲染失败（语法错误等）：还原源码展示，不阻断页面
      viewer.dataset.rendered = '';
      source.hidden = false;
    });
  }

  /* 工具栏：放大 / 缩小 / 复位 / 全屏 */
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.mermaid-toolbar button');
    if (!btn) return;
    const viewer = btn.closest('.mermaid-viewer');
    const pan = panzoms.get(viewer);
    const action = btn.dataset.action;
    if (action === 'zoom-in' && pan) pan.zoomIn();
    else if (action === 'zoom-out' && pan) pan.zoomOut();
    else if (action === 'reset' && pan) pan.reset();
    else if (action === 'fullscreen') {
      if (!document.fullscreenElement) viewer.requestFullscreen();
      else document.exitFullscreen();
    }
  });

  /* 进入视口才渲染（rootMargin 200px：即将进入时预取） */
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      renderViewer(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '200px' });
  viewers.forEach((v) => observer.observe(v));

  /* 主题切换：重渲染已渲染的图表，配色跟随明暗 */
  new MutationObserver(function () {
    viewers.forEach(function (viewer) {
      if (!viewer.dataset.rendered) return;
      viewer.dataset.rendered = '';
      viewer.querySelector('.mermaid-content').innerHTML = '';
      viewer.querySelector('.mermaid-source').hidden = false;
      renderViewer(viewer);
    });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
