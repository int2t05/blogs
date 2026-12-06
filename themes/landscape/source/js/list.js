/* ============================================================
 * list.js — 首页列表 DOM 渲染 + 事件 + history
 *
 * 依赖：ListCore（list-core.js，过滤/分页纯函数）、search.json
 *
 * 数据流：fetch search.json → 读 URL(tag/page) → filter → paginate → 渲染
 * 交互：点标签/页码 → 更新状态 → 渲染 → pushState；popstate → 渲染
 * 无 JS 兜底：index.ejs 服务端渲染首屏，本脚本加载后接管
 * ============================================================ */
(function () {
  'use strict';

  if (!window.ListCore) return; // list-core 未加载则保持服务端首屏

  var PER_PAGE = 10;
  var bar = document.getElementById('tag-filter-bar');
  var list = document.getElementById('post-list');
  var pager = document.getElementById('pagination');
  if (!list) return; // 非首页不装配

  var allPosts = null;

  /* ── HTML 转义：标签/标题可能含 < &，防 XSS ── */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── 卡片 HTML（与 index.ejs 成熟三栏卡片结构严格同步） ── */
  function cardHTML(p) {
    var tagList = (p.tags || []).slice(0, 4).map(function (t) {
      return '<span class="tag-chip">' + esc(t) + '</span>';
    }).join('');
    return '<article class="post-card" data-permalink="' + esc(p.url) + '" tabindex="0">' +
      '<div class="post-card-head">' +
        '<h2 class="post-card-title"><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></h2>' +
        '<time class="post-card-date" datetime="' + esc(p.date) + '">' + esc(p.date) + '</time>' +
      '</div>' +
      (p.excerpt ? '<p class="post-card-excerpt">' + esc(p.excerpt) + '</p>' : '') +
      (tagList ? '<div class="post-card-meta">' + tagList + '</div>' : '') +
    '</article>';
  }

  /* ── 标签栏 HTML：含 All + 各标签 ── */
  function barHTML(activeTag, tags) {
    var html = btnHTML('', 'All', allPosts.length, activeTag);
    tags.forEach(function (t) {
      html += btnHTML(t.name, t.name, t.count, activeTag);
    });
    return html;
  }

  function btnHTML(tag, label, count, activeTag) {
    var isActive = (tag || '') === (activeTag || '');
    return '<button class="tag-filter-btn' + (isActive ? ' active' : '') + '" ' +
      'data-tag="' + esc(tag) + '" aria-pressed="' + isActive + '">' +
      esc(label) + '<span class="tag-count">' + count + '</span>' +
    '</button>';
  }

  /* ── 分页条 HTML ── */
  function pagerHTML(current, total, tag) {
    if (total <= 1) return '';
    var range = ListCore.pageRange(current, total);
    var html = '';
    html += navBtn('‹', current - 1, current > 1, '上一页', tag);
    range.forEach(function (item) {
      if (item === '...') {
        html += '<span class="pagination-ellipsis">…</span>';
      } else {
        var isActive = item === current;
        // 当前页用 aria-current 标记（语义正确），不用 aria-disabled——
        // CSS [aria-disabled] 会降透明度，会错误压暗高亮的当前页。
        // 点击拦截在 onClick 里按 .pagination-active 判定。
        html += '<a class="pagination-link' + (isActive ? ' pagination-active' : '') + '" ' +
          'href="' + pageHref(tag, item) + '" data-page="' + item + '" ' +
          (isActive ? 'aria-current="page"' : 'aria-label="第 ' + item + ' 页"') +
          '>' + item + '</a>';
      }
    });
    html += navBtn('›', current + 1, current < total, '下一页', tag);
    return html;
  }

  function navBtn(sym, page, enabled, label, tag) {
    return '<a class="pagination-link"' + (enabled ? '' : ' aria-disabled="true"') +
      ' href="' + (enabled ? pageHref(tag, page) : '#') + '" data-page="' + page + '"' +
      ' aria-label="' + label + '">' + sym + '</a>';
  }

  function pageHref(tag, page) {
    var q = '';
    if (tag) q += 'tag=' + encodeURIComponent(tag) + '&';
    q += 'page=' + page;
    return location.pathname + '?' + q;
  }

  /* ── 主渲染：filter → paginate → 注入 ──
   * 数据已在内存（allPosts 预取 search.json），无网络等待。
   * 不做 fade-in：opacity 0→1 会让列表"消失再出现"产生刷新感，
   * 与无感切页相悖——内容瞬间替换即"无感"。 */
  function render(tag, page) {
    var filtered = ListCore.filterByTag(allPosts, tag);
    var pag = ListCore.paginate(filtered, page, PER_PAGE);

    if (pag.items.length === 0) {
      list.innerHTML = '<p class="post-list-empty">没有符合条件的文章。</p>';
    } else {
      list.innerHTML = pag.items.map(cardHTML).join('');
    }

    // 标签栏限 top 12：与 archive.ejs 一致，长尾单篇标签不进筛选栏
    if (bar) bar.innerHTML = barHTML(tag, ListCore.collectTags(allPosts).slice(0, 12));
    if (pager) pager.innerHTML = pagerHTML(page, pag.total, tag);
  }

  /* ── 状态读取/写入 URL ── */
  function readState() {
    var tag = new URLSearchParams(location.search).get('tag') || '';
    var page = parseInt(new URLSearchParams(location.search).get('page'), 10) || 1;
    return { tag: tag, page: page };
  }

  function pushState(tag, page) {
    var url = location.pathname;
    var params = [];
    if (tag) params.push('tag=' + encodeURIComponent(tag));
    params.push('page=' + page);
    if (params.length) url += '?' + params.join('&');
    history.pushState({ tag: tag, page: page }, '', url);
  }

  /* ── 事件委托：标签栏 + 分页条 ── */
  document.addEventListener('click', function (e) {
    var tagBtn = e.target.closest('.tag-filter-btn');
    if (tagBtn) {
      e.preventDefault();
      var tag = tagBtn.dataset.tag;
      pushState(tag, 1); // 切标签回到第 1 页
      render(tag, 1);
      window.scrollTo(0, 0);
      return;
    }
    var pageLink = e.target.closest('.pagination-link');
    if (pageLink && !pageLink.classList.contains('pagination-active') &&
        !pageLink.getAttribute('aria-disabled')) {
      e.preventDefault();
      var st = readState();
      var page = parseInt(pageLink.dataset.page, 10) || 1;
      pushState(st.tag, page);
      render(st.tag, page);
      window.scrollTo(0, 0);
    }
  }, false);

  window.addEventListener('popstate', function () {
    var st = readState();
    render(st.tag, st.page);
  });

  /* fetch 索引后首屏渲染 */
  fetch('/search.json').then(function (r) { return r.json(); }).then(function (data) {
    allPosts = data;
    var st = readState();
    render(st.tag, st.page);
  }).catch(function () {
    /* fetch 失败则保持服务端首屏，不接管 */
  });
})();
