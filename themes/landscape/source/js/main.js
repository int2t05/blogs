/**
 * 主题切换、标签筛选 — 全部原生 JS，零依赖
 * 总大小控制在 5KB 以内（gzip 后约 1.5KB）
 */

/* ── 主题切换 ── */
function toggleTheme() {
  var current = document.documentElement.dataset.theme;
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) { /* localStorage 不可用 */ }

  /* 同步更新 theme-color meta 标签（浏览器工具栏/状态栏颜色） */
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = next === 'dark' ? '#181715' : '#faf9f5';
  }
}

/* ── 标签筛选 ── */
function filterByTag(tag) {
  var cards = document.querySelectorAll('.post-card');
  var buttons = document.querySelectorAll('.tag-filter-btn');

  /* 遍历卡片：匹配标签则显示，否则隐藏 */
  cards.forEach(function(card) {
    if (!tag || card.dataset.tags.split(',').indexOf(tag) !== -1) {
      card.classList.remove('hidden');
    } else {
      card.classList.add('hidden');
    }
  });

  /* 高亮当前激活的筛选按钮 */
  buttons.forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.tag === tag);
  });

  /* 更新 URL，不刷新页面（history.pushState） */
  var url = tag ? '/?tag=' + encodeURIComponent(tag) : '/';
  try { history.pushState(null, '', url); } catch (e) { /* 浏览器不支持 History API */ }
}

/* 从 URL 查询参数恢复筛选状态 */
function initTagFilter() {
  var match = window.location.search.match(/[?&]tag=([^&]*)/);
  var activeTag = match ? decodeURIComponent(match[1]) : '';
  filterByTag(activeTag);
}

/* ── 页面初始化 ── */
document.addEventListener('DOMContentLoaded', function() {
  /* 标签筛选：仅存在于首页 */
  var filterBar = document.querySelector('.tag-filter-bar');
  if (filterBar) {
    filterBar.addEventListener('click', function(e) {
      var btn = e.target.closest('.tag-filter-btn');
      if (!btn) return;
      filterByTag(btn.dataset.tag);
    });
    initTagFilter();
  }

  /* 主题切换：所有页面 */
  var toggleBtn = document.querySelector('.theme-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleTheme);
  }
});
