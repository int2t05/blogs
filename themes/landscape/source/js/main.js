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
