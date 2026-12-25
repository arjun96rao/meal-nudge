(function () {
  var d = document.documentElement, p = {};
  try { p = JSON.parse(localStorage.getItem('tide.prefs.v1') || '{}') || {}; } catch (e) {}
  var scheme = p.scheme === 'pollen-void' ? 'pollen-void' : 'persimmon-midnight';
  var mode = p.mode === 'light' || p.mode === 'dark' ? p.mode
    : (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  d.dataset.scheme = scheme;
  d.dataset.mode = mode;
  d.dataset.open = String(p.hubOpen !== false);
  d.style.colorScheme = mode;
  var bg = { 'persimmon-midnight': { dark: '#0B1222', light: '#F9F2E9' }, 'pollen-void': { dark: '#130A17', light: '#F8F5E4' } }[scheme][mode];
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', bg);
})();