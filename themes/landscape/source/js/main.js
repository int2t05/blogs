/**
 * Theme initialization — runs before paint to prevent flash.
 * Reads: localStorage.theme → prefers-color-scheme → light fallback.
 */
(function initTheme() {
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) { /* localStorage unavailable */ }
  var theme = stored
    || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
})();

function toggleTheme() {
  var current = document.documentElement.dataset.theme;
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) { /* localStorage unavailable */ }
}

/* ── Tag filtering ── */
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

  /* Update URL without page reload */
  var url = tag ? '/?tag=' + encodeURIComponent(tag) : '/';
  try { history.pushState(null, '', url); } catch (e) { /* browser without History API */ }
}

/* Initialize tag filter from URL query param */
function initTagFilter() {
  var match = window.location.search.match(/[?&]tag=([^&]*)/);
  var activeTag = match ? decodeURIComponent(match[1]) : '';
  filterByTag(activeTag);
}

document.addEventListener('DOMContentLoaded', function() {
  var filterBar = document.querySelector('.tag-filter-bar');
  if (!filterBar) return;

  /* Click handler for filter buttons */
  filterBar.addEventListener('click', function(e) {
    var btn = e.target.closest('.tag-filter-btn');
    if (!btn) return;
    filterByTag(btn.dataset.tag);
  });

  /* Apply initial filter from URL */
  initTagFilter();
});
