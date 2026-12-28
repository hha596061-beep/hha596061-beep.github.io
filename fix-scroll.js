/* fix-scroll.js — 滚动与弹框的兜底修复（v3，2026-12-24） */
(function () {
  var FLAG = '__cdFixScroll';
  if (window[FLAG]) return;
  window[FLAG] = 1;

  var CSS = [
    '.card{overflow:clip!important}',
    '.bk{overflow:clip!important}',
    '.fx .row{overflow:clip!important}',
    '.bm-tools #btnAdd{overflow:clip!important}',
    '#tagBar{touch-action:pan-x}',
    '.mask{align-items:flex-start!important;overflow-y:auto!important;',
    'overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '.mask>.modal{margin:auto!important}',
    '#cdAuthMask{align-items:flex-start!important;overflow-y:auto!important;',
    'overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '#cdAuthMask .bx{margin:auto!important}'
  ].join('');

  function inject() {
    if (document.getElementById('cdFixScrollStyle')) return;
    var st = document.createElement('style');
    st.id = 'cdFixScrollStyle';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function onWheel(e) {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    var n = e.target;
    var bar = null;
    while (n && n !== document.body) {
      if (n.id === 'tagBar') { bar = n; break; }
      n = n.parentElement;
    }
    if (!bar) return;
    if (bar.scrollWidth <= bar.clientWidth + 2) return;
    var page = document.querySelector('.mpage.on');
    if (!page) return;
    page.scrollTop += e.deltaY;
    e.preventDefault();
  }

  function init() {
    inject();
    document.addEventListener('wheel', onWheel, { passive: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.addEventListener('pageshow', inject);
})();

/* ——— 每日新闻模块（启动器在 news-boot.js，模块和数据都在 CDN） ——— */
(function () {
  if (window.cdNews || document.getElementById('cdNewsBoot')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsBoot';
  s.src = 'news-boot.js?v=7';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
