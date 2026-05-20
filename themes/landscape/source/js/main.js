/**
 * 主题切换、标签筛选、TOC 高亮、阅读指示器、面板交互
 * 全部原生 JS，零依赖。总大小控制在 4KB 以内。
 */

/* ═══════════════════════════════════════════════
   主题切换
   ═══════════════════════════════════════════════ */

function toggleTheme() {
  var current = document.documentElement.dataset.theme;
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = next === 'dark' ? '#181a1f' : '#f4f5f7';
  }
}

/* ═══════════════════════════════════════════════
   标签筛选（首页）
   ═══════════════════════════════════════════════ */

function filterByTag(tag) {
  var cards = document.querySelectorAll('.post-card');
  var buttons = document.querySelectorAll('.tag-filter-btn');

  cards.forEach(function(card) {
    if (!tag || card.dataset.tags.split(',').indexOf(tag) !== -1) {
      card.classList.remove('hidden');
    } else {
      card.classList.add('hidden');
    }
  });

  buttons.forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.tag === tag);
  });

  var url = tag ? '/?tag=' + encodeURIComponent(tag) : '/';
  try { history.pushState(null, '', url); } catch (e) {}
}

function initTagFilter() {
  var match = window.location.search.match(/[?&]tag=([^&]*)/);
  var activeTag = match ? decodeURIComponent(match[1]) : '';
  filterByTag(activeTag);
}

/* ═══════════════════════════════════════════════
   TOC 高亮（IntersectionObserver 监听 h2/h3）
   ═══════════════════════════════════════════════ */

function initTOCHighlight() {
  var headings = document.querySelectorAll('.post-body h2, .post-body h3');
  var tocLinks = document.querySelectorAll('.toc-link');
  if (!headings.length || !tocLinks.length) return;

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (!entry.isIntersecting) return;
      var id = entry.target.id;
      tocLinks.forEach(function(link) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + id);
      });
    });
  }, { rootMargin: '-80px 0px -80% 0px' });

  headings.forEach(function(h) { observer.observe(h); });
}

/* ═══════════════════════════════════════════════
   阅读位置指示器（单 Observer + 多 threshold）
   ═══════════════════════════════════════════════ */

function initReadingIndicator() {
  var indicator = document.querySelector('.reading-indicator');
  if (!indicator) return;

  var body = document.querySelector('.post-body');
  if (!body) return;

  /* 将正文按 h2 分成逻辑区域 */
  var regions = [];
  var children = body.children;
  var currentRegion = [];
  for (var i = 0; i < children.length; i++) {
    var el = children[i];
    if (el.tagName === 'H2' && currentRegion.length) {
      regions.push(currentRegion);
      currentRegion = [];
    }
    if (el.tagName === 'P' || el.tagName === 'UL' || el.tagName === 'OL' || el.tagName === 'BLOCKQUOTE' || el.tagName === 'H3' || el.tagName === 'H2') {
      currentRegion.push(el);
    }
  }
  if (currentRegion.length) regions.push(currentRegion);

  if (!regions.length) return;

  var thresholds = [];
  for (var t = 0; t <= 1; t += 0.25) { thresholds.push(t); }

  var activeRegion = -1;
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      var idx = parseInt(entry.target.dataset.regionIdx, 10);
      if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
        activeRegion = idx;
      } else if (idx === activeRegion && !entry.isIntersecting) {
        activeRegion = -1;
      }
    });

    if (activeRegion >= 0 && regions[activeRegion]) {
      var firstEl = regions[activeRegion][0];
      var rect = firstEl.getBoundingClientRect();
      var containerRect = body.parentElement.getBoundingClientRect();
      var top = rect.top - containerRect.top;
      indicator.style.transform = 'translateY(' + top + 'px)';
      indicator.classList.add('visible');
    } else {
      indicator.classList.remove('visible');
    }
  }, { threshold: thresholds });

  regions.forEach(function(region, idx) {
    var wrapper = document.createElement('div');
    wrapper.dataset.regionIdx = idx;
    wrapper.style.position = 'absolute';
    wrapper.style.top = '0';
    wrapper.style.left = '0';
    wrapper.style.width = '100%';
    wrapper.style.height = '0';
    wrapper.style.pointerEvents = 'none';
    /* 放在 region 最后元素之后 */
    var last = region[region.length - 1];
    last.parentNode.insertBefore(wrapper, last.nextSibling);
    observer.observe(wrapper);
  });
}

/* ═══════════════════════════════════════════════
   侧边浮动面板
   ═══════════════════════════════════════════════ */

function initSidebarPanels() {
  /* 将桌面端侧边栏内容复制到移动端面板 */
  var desktopLeft = document.querySelector('.post-sidebar-left');
  var mobileLeft = document.getElementById('related-posts-mobile');
  if (desktopLeft && mobileLeft) {
    mobileLeft.innerHTML = desktopLeft.innerHTML;
  }

  var desktopRight = document.querySelector('.post-sidebar-right');
  var mobileRight = document.getElementById('toc-mobile');
  if (desktopRight && mobileRight) {
    mobileRight.innerHTML = desktopRight.innerHTML;
  }

  var overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
  }

  var panels = {
    left: document.querySelector('.sidebar-panel-left'),
    right: document.querySelector('.sidebar-panel-right')
  };

  var buttons = {
    left: document.querySelector('.sidebar-float-btn-left'),
    right: document.querySelector('.sidebar-float-btn-right')
  };

  function open(panel) {
    panel.classList.add('open');
    overlay.classList.add('visible');
  }

  function close(panel) {
    panel.classList.remove('open');
    overlay.classList.remove('visible');
  }

  function closeAll() {
    if (panels.left) panels.left.classList.remove('open');
    if (panels.right) panels.right.classList.remove('open');
    overlay.classList.remove('visible');
  }

  if (buttons.left && panels.left) {
    buttons.left.addEventListener('click', function() { open(panels.left); });
    panels.left.querySelector('.sidebar-panel-close').addEventListener('click', function() { close(panels.left); });
  }

  if (buttons.right && panels.right) {
    buttons.right.addEventListener('click', function() { open(panels.right); });
    panels.right.querySelector('.sidebar-panel-close').addEventListener('click', function() { close(panels.right); });
  }

  overlay.addEventListener('click', closeAll);
}

/* ═══════════════════════════════════════════════
   页面初始化
   ═══════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', function() {
  /* 主题切换 */
  var toggleBtn = document.querySelector('.theme-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleTheme);
  }

  /* 标签筛选 */
  var filterBar = document.querySelector('.tag-filter-bar');
  if (filterBar) {
    filterBar.addEventListener('click', function(e) {
      var btn = e.target.closest('.tag-filter-btn');
      if (!btn) return;
      filterByTag(btn.dataset.tag);
    });
    initTagFilter();
  }

  /* 文章页功能 */
  initTOCHighlight();
  initReadingIndicator();
  initSidebarPanels();
});
