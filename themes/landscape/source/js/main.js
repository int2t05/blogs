/* ============================================================
 * main.js — 主题交互逻辑（原生 JS，无框架）
 *
 * 约定：
 * - 每个功能一个 initXxx() 函数，DOMContentLoaded 时统一装配
 * - 滚动类交互一律 rAF 节流 + passive 监听，不阻塞主线程
 * - 注释只解释 why（为什么这样做），不重复 what（代码本身已自明）
 * ============================================================ */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  /* 事件节流：把高频滚动事件合并到下一帧执行一次 */
  function onNextFrame(fn) {
    let pending = false;
    return function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        fn();
      });
    };
  }

  /* ---------- 主题切换 ---------- */
  function initThemeToggle() {
    const btn = $('.theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch (e) {
        /* 隐私模式等环境下 localStorage 可能不可写，忽略即可 */
      }
      // 两套主题色由 layout.ejs 的 meta[data-*] 统一提供，避免脚本里再抄一份色值
      const meta = $('meta[name="theme-color"]');
      if (meta) meta.content = next === 'dark' ? meta.dataset.dark : meta.dataset.light;
    });
  }

  /* ---------- TOC 高亮：当前阅读标题在目录中点亮 ---------- */
  /* Hexo 的 toc 助手用 encodeURI 编码链接地址（#%E7%BB%9F…），标题 id 是原文，
     两者直接比较永远不相等——必须先解码再比。 */
  function linkTargets(link, id) {
    const href = link.getAttribute('href');
    if (href === '#' + id) return true;
    try {
      return decodeURIComponent(href) === '#' + id;
    } catch (e) {
      return false; // href 含非法转义序列时按不匹配处理
    }
  }

  function initTOCHighlight() {
    const headings = $$('.post-body h2, .post-body h3');
    const links = $$('.toc-list-link');
    if (!headings.length || !links.length) return;
    // 视口上下各收缩 80px 作为"当前"判定带，避免标题刚露头就高亮
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        links.forEach((link) => {
          link.classList.toggle('active', linkTargets(link, id));
        });
      });
    }, { rootMargin: '-80px 0px -80% 0px' });
    headings.forEach((h) => observer.observe(h));
  }

  /* ---------- 阅读位置指示器：左侧竖线标记当前段落 ---------- */
  function initReadingIndicator() {
    const indicator = $('.reading-indicator');
    const body = $('.post-body');
    if (!indicator || !body) return;
    const headings = body.querySelectorAll('h2');
    // 滚动停止在哪个 h2 之后，竖线就移到哪个 h2 的位置
    window.addEventListener('scroll', onNextFrame(() => {
      const anchorY = window.scrollY + 120;
      let current = null;
      for (let i = headings.length - 1; i >= 0; i--) {
        if (headings[i].getBoundingClientRect().top + window.scrollY <= anchorY) {
          current = headings[i];
          break;
        }
      }
      if (current) {
        const col = body.parentElement.getBoundingClientRect();
        indicator.style.transform = 'translateY(' + (current.getBoundingClientRect().top - col.top) + 'px)';
        indicator.classList.add('visible');
      } else {
        indicator.classList.remove('visible');
      }
    }), { passive: true });
  }

  /* ---------- 移动端侧边栏面板：克隆桌面栏内容 + 滑入/滑出 ---------- */
  function initSidebarPanels() {
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    // 移动面板复用桌面侧边栏的 DOM 内容，避免模板里维护两份
    const left = $('.post-sidebar-left');
    const right = $('.post-sidebar-right');
    const leftMobile = document.getElementById('related-posts-mobile');
    const rightMobile = document.getElementById('toc-mobile');
    if (left && leftMobile) leftMobile.innerHTML = left.innerHTML;
    if (right && rightMobile) rightMobile.innerHTML = right.innerHTML;

    function wire(btn, panel) {
      if (!btn || !panel) return;
      btn.addEventListener('click', () => {
        panel.classList.add('open');
        overlay.classList.add('visible');
      });
      const close = panel.querySelector('.sidebar-panel-close');
      if (close) close.addEventListener('click', closePanels);
    }
    function closePanels() {
      const l = $('.sidebar-panel-left');
      const r = $('.sidebar-panel-right');
      if (l) l.classList.remove('open');
      if (r) r.classList.remove('open');
      overlay.classList.remove('visible');
    }
    wire($('.sidebar-float-btn-left'), $('.sidebar-panel-left'));
    wire($('.sidebar-float-btn-right'), $('.sidebar-panel-right'));
    overlay.addEventListener('click', closePanels);
  }

  /* ---------- 阅读进度条：页面顶部细条随滚动变宽 ---------- */
  function initProgressBar() {
    const bar = document.getElementById('progress-bar');
    if (!bar) return;
    window.addEventListener('scroll', onNextFrame(() => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) bar.style.width = (window.scrollY / total * 100) + '%';
    }), { passive: true });
  }

  /* ---------- 代码块复制按钮 ---------- */
  function initCodeCopy() {
    $$('figure.highlight').forEach((block) => {
      const lang = block.getAttribute('data-lang') || 'Code';
      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.textContent = lang;
      btn.setAttribute('aria-label', 'Copy ' + lang + ' code');
      btn.addEventListener('click', () => {
        const pre = block.querySelector('.code pre') || block.querySelector('pre code') || block.querySelector('pre');
        if (!pre) return;
        navigator.clipboard.writeText(pre.innerText || '').then(() => {
          // 1.5s 的 ✓ 反馈，之后恢复语言名
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = lang;
            btn.classList.remove('copied');
          }, 1500);
        }).catch(() => { /* 剪贴板权限被拒时静默失败 */ });
      });
      block.appendChild(btn);
    });
  }

  /* ---------- panzoom：拖拽平移 + 滚轮缩放（transform 驱动，无布局抖动） ----------
   * 供 mermaid 图表与图片放大共用，单一实现
   * viewport 为裁剪容器，content 为被变换元素
   * 语义：1x 时滚轮向下交还页面滚动；放大后滚轮以鼠标为中心缩放、拖拽平移 */
  function initPanzoom(viewport, content) {
    const MIN_SCALE = 0.25;
    const MAX_SCALE = 4;
    let scale = 1;
    let tx = 0;
    let ty = 0;

    function apply() {
      content.style.transformOrigin = '0 0';
      content.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
    }

    function zoomAt(factor, cx, cy) {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * factor));
      const k = next / scale;
      tx = cx - (cx - tx) * k; // 仿射换算：保持 (cx, cy) 在缩放前后不动
      ty = cy - (cy - ty) * k;
      scale = next;
      apply();
    }

    viewport.addEventListener('wheel', function (e) {
      if (scale <= 1 && e.deltaY > 0) return; // 未放大时向下滚，交还页面滚动
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    // 拖拽平移只在放大态有意义；工具栏按钮不被拖拽吞掉
    let dragging = false;
    let startX = 0, startY = 0, baseX = 0, baseY = 0;
    viewport.addEventListener('pointerdown', function (e) {
      if (scale <= 1 || e.target.closest('.mermaid-toolbar')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseX = tx;
      baseY = ty;
      viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      tx = baseX + (e.clientX - startX);
      ty = baseY + (e.clientY - startY);
      apply();
    });
    viewport.addEventListener('pointerup', function () { dragging = false; });
    viewport.addEventListener('pointercancel', function () { dragging = false; });

    return {
      zoomIn: function () { zoomAt(1.25, viewport.clientWidth / 2, viewport.clientHeight / 2); },
      zoomOut: function () { zoomAt(0.8, viewport.clientWidth / 2, viewport.clientHeight / 2); },
      reset: function () { scale = 1; tx = 0; ty = 0; apply(); },
    };
  }

  /* ---------- 图片点击放大：全屏遮罩 + panzoom ---------- */
  function initImageLightbox() {
    const body = $('.post-body');
    if (!body) return;
    body.addEventListener('click', function (e) {
      const img = e.target.closest('img');
      if (!img) return;
      const overlay = document.createElement('div');
      overlay.className = 'lightbox';
      overlay.appendChild(img.cloneNode());
      document.body.appendChild(overlay);
      document.body.style.overflow = 'hidden'; // 锁定页面滚动，避免遮罩下误滚
      const pan = initPanzoom(overlay, overlay.firstElementChild);
      function close() {
        document.body.style.overflow = '';
        overlay.remove();
      }
      overlay.addEventListener('click', function (ev) {
        if (ev.target === overlay) close(); // 点击图片本身不关闭，可拖拽缩放
      });
      document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
      });
    });
  }

  /* ---------- 任务列表：标记结构供 CSS 勾选态（纯前端展示，刷新即还原） ----------
   * 勾选样式由 :has(input:checked) 纯 CSS 驱动，无需 JS 监听 change */
  function initTaskLists() {
    $$('.post-body input[type="checkbox"]').forEach(function (box) {
      box.disabled = false; // marked 输出 disabled 的 checkbox，放开以支持交互
      box.closest('li').classList.add('task-list-item');
    });
  }

  /* ---------- 键盘导航 ---------- */
  // 输入框聚焦时让位给默认输入行为，这是全局快捷键的安全底线
  function isEditing() {
    const el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
  }

  function initKeyboard() {
    const isPost = !!$('.post-layout');
    const searchBox = document.getElementById('header-search-input');
    const panel = document.getElementById('shortcut-panel');

    document.addEventListener('keydown', (e) => {
      if (isEditing() && e.key !== 'Escape') return;

      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (panel) {
          panel.classList.toggle('open');
          panel.setAttribute('aria-hidden', !panel.classList.contains('open'));
        }
        return;
      }
      if (e.key === 'Escape' && panel && panel.classList.contains('open')) {
        panel.classList.remove('open');
        panel.setAttribute('aria-hidden', 'true');
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        if (searchBox) {
          e.preventDefault();
          searchBox.focus();
        }
        return;
      }

      if (isPost) {
        // 文章页：j/k 跳上一篇/下一篇
        const prev = $('.post-nav a[href]:first-of-type');
        const next = $('.post-nav span:last-of-type a[href]');
        if (e.key === 'j' && next) { e.preventDefault(); next.click(); }
        else if (e.key === 'k' && prev) { e.preventDefault(); prev.click(); }
        return;
      }

      // 首页：j/k 在可见卡片间移动焦点，Enter 打开
      const cards = Array.from($$('.post-card:not([hidden])'));
      if (!cards.length) return;
      const idx = cards.indexOf(document.activeElement);
      if (e.key === 'j' || e.key === 'k') {
        e.preventDefault();
        const dir = e.key === 'j' ? 1 : -1;
        const next = idx === -1 ? 0 : (idx + dir + cards.length) % cards.length;
        cards.forEach((c) => c.classList.remove('focused'));
        cards[next].focus();
        cards[next].classList.add('focused');
      } else if (e.key === 'Enter' && idx >= 0) {
        e.preventDefault();
        const url = cards[idx].dataset.permalink;
        if (url) location.href = url;
      }
    });

    const overlay = panel && panel.querySelector('.shortcut-panel-overlay');
    if (overlay) overlay.addEventListener('click', () => {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
    });
  }

  /* ---------- Header 折叠（窄屏省空间），状态记忆在 localStorage ---------- */
  function initHeaderFold() {
    const foldBtn = $('.header-fold-btn');
    const expandTab = $('.header-expand-tab');
    const header = $('.site-header');
    if (!foldBtn || !header || !expandTab) return;

    // 隐藏的页首不进入 Tab 顺序，折叠和展开后把焦点交给对应控件。
    function setFolded(folded, moveFocus = false) {
      header.classList.toggle('folded', folded);
      header.inert = folded;
      expandTab.hidden = !folded;
      if (moveFocus) (folded ? expandTab : foldBtn).focus();
    }

    // 恢复上次折叠态；先禁掉过渡，避免页面刷新时看到折叠动画
    try {
      if (localStorage.getItem('headerFolded')) {
        header.style.transition = 'none';
        setFolded(true);
        header.offsetHeight; // 强制同步布局，让折叠态立即生效
        header.style.transition = '';
      }
    } catch (e) { /* localStorage 不可用时保持展开 */ }

    foldBtn.addEventListener('click', () => {
      setFolded(true, true);
      try { localStorage.setItem('headerFolded', '1'); } catch (e) {}
    });
    expandTab.addEventListener('click', () => {
      setFolded(false, true);
      try { localStorage.removeItem('headerFolded'); } catch (e) {}
    });
  }

  /* ---------- 左右栏拖拽调宽：双击恢复默认，宽度写入 localStorage ---------- */
  function initRailResize() {
    const root = document.documentElement;
    function attach(rail, side, cssVar, storageKey, defaultWidth) {
      if (!rail) return;
      const MIN = 140;
      const MAX = 380;
      const clamp = (v) => Math.max(MIN, Math.min(MAX, Math.round(v)));
      const apply = (v) => root.style.setProperty(cssVar, clamp(v) + 'px');

      try {
        const saved = Number(localStorage.getItem(storageKey));
        if (saved >= MIN && saved <= MAX) apply(saved);
      } catch (e) {}

      const handle = document.createElement('div');
      handle.className = 'rail-resizer rail-resizer--' + side;
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-orientation', 'vertical');
      handle.title = '拖动调整宽度，双击恢复默认';
      rail.appendChild(handle);

      handle.addEventListener('dblclick', () => {
        apply(defaultWidth);
        try { localStorage.removeItem(storageKey); } catch (e) {}
      });

      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const startX = e.clientX;
        const startW = rail.getBoundingClientRect().width;
        handle.classList.add('is-dragging');
        document.body.classList.add('is-resizing-rail');
        handle.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          apply(side === 'left' ? startW + dx : startW - dx);
        };
        const onUp = () => {
          handle.classList.remove('is-dragging');
          document.body.classList.remove('is-resizing-rail');
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          try {
            localStorage.setItem(storageKey, String(Math.round(rail.getBoundingClientRect().width)));
          } catch (err) {}
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
    }

    attach($('.post-sidebar-left'), 'left', '--rail-left', 'blog-rail-left', 184);
    attach($('.post-layout > .post-sidebar:last-of-type'), 'right', '--rail-right', 'blog-rail-right', 210);
    attach($('.home-grid > .home-rail:not(.home-rail--right)'), 'left', '--home-rail-left', 'blog-home-left', 236);
    attach($('.home-grid > .home-rail--right'), 'right', '--home-rail-right', 'blog-home-right', 236);
  }

  /* ---------- 装配 ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initTOCHighlight();
    initReadingIndicator();
    initSidebarPanels();
    initProgressBar();
    initCodeCopy();
    initKeyboard();
    initHeaderFold();
    initImageLightbox();
    initTaskLists();
    initRailResize();
  });

  /* 工具集：mermaid-viewer.js 等按需脚本经此获取 panzoom，避免重复实现 */
  window.BlogTools = { initPanzoom: initPanzoom };
})();
