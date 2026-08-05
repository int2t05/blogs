/* ============================================================
 * search.js — 全站搜索 UI：header 搜索框 + 下拉结果面板
 *
 * 依赖 search-core.js 的 SearchCore 纯函数（算法与 DOM 分离）。
 * 设计要点（why）：
 * - 索引首拉后内存缓存，后续输入零网络请求
 * - 命中词高亮必须先转义再替换，关键词来自用户输入（XSS 边界）
 * - 键盘导航只在输入框聚焦时生效，与 main.js 全局快捷键互斥
 *   （main.js 的 isEditing() 规则保证输入时不触发 j/k/? 等全局键）
 * ============================================================ */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const INDEX_URL = '/search.json';

  let indexPromise = null; // 索引拉取 Promise：成功后复用
  let indexData = [];      // 已加载的索引（渲染时直接读取）
  let hits = [];           // 当前面板命中列表（键盘导航索引用）
  let activeIndex = -1;    // 面板中键盘焦点所在位置

  const input = document.getElementById('header-search-input');
  const panel = document.getElementById('search-panel');
  const listEl = document.getElementById('search-result-list');
  const emptyEl = document.getElementById('search-result-empty');
  if (!input || !panel || !listEl || !emptyEl) return;

  /* 防抖：与 main.js 内的实现重复，刻意保持文件自包含（无隐式全局依赖） */
  function debounce(fn, ms) {
    let timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(INDEX_URL).then((r) => r.json()).then((data) => {
        indexData = data;
        return data;
      });
      indexPromise.catch(() => { indexPromise = null; }); // 拉取失败后允许下次重试
    }
    return indexPromise;
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* 命中词包 <mark>：先转义防注入，再替换关键词 */
  function highlight(text, keywords) {
    let safe = escapeHtml(text);
    keywords.forEach((k) => {
      safe = safe.replace(new RegExp(escapeRegExp(k), 'gi'), (m) => '<mark>' + m + '</mark>');
    });
    return safe;
  }

  function renderPanel(query) {
    const keywords = SearchCore.tokenize(query);
    hits = SearchCore.search(query, indexData);
    activeIndex = -1;
    listEl.innerHTML = '';

    if (!hits.length) {
      emptyEl.textContent = '未找到与「' + query + '」相关的文章';
      emptyEl.hidden = false;
      panel.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    hits.forEach((item, i) => {
      const li = document.createElement('li');
      li.className = 'search-result-item';

      const title = document.createElement('a');
      title.className = 'search-result-title';
      title.href = item.url;
      title.innerHTML = highlight(item.title, keywords);

      const meta = document.createElement('div');
      meta.className = 'search-result-meta';
      meta.textContent = (item.tags.length ? item.tags.join(' · ') + ' · ' : '') + item.date;

      const excerpt = document.createElement('p');
      excerpt.className = 'search-result-excerpt';
      excerpt.innerHTML = highlight(item.excerpt.slice(0, 120), keywords);

      li.appendChild(title);
      li.appendChild(meta);
      li.appendChild(excerpt);
      listEl.appendChild(li);
    });
    panel.hidden = false;
  }

  /* 键盘导航：↑/↓ 移动高亮，Enter 打开，Esc 关闭 */
  function moveActive(dir) {
    if (!hits.length) return;
    activeIndex = (activeIndex + dir + hits.length) % hits.length;
    listEl.querySelectorAll('.search-result-item').forEach((li, i) => {
      li.classList.toggle('active', i === activeIndex);
    });
    const active = listEl.querySelector('.search-result-item.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function openActive() {
    if (activeIndex < 0) return;
    const link = listEl.querySelectorAll('.search-result-title')[activeIndex];
    if (link) location.href = link.href;
  }

  input.addEventListener('input', debounce(() => {
    const q = input.value.trim();
    if (!q) {
      panel.hidden = true;
      listEl.innerHTML = '';
      return;
    }
    loadIndex().then(() => renderPanel(q)).catch(() => {});
  }, 200));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); openActive(); }
    else if (e.key === 'Escape') { panel.hidden = true; }
  });

  /* 点击面板外区域关闭 */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search')) panel.hidden = true;
  });
})();
