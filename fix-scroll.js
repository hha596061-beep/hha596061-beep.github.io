/* fix-scroll.js — 滚动与弹框的兜底修复（v3，2026-12-24）

   问题一：卡片容器用 overflow:hidden 做圆角裁剪。Chromium 会把这种元素当成滚动容器，
   手指或滚轮落在卡片上时滚动被它吞掉，父级滚动区一动不动 —— 表现就是手机端「汇率页滑不动」。

   问题二：标签条是横向滚动的，垂直方向被锁住（overflow-y:hidden），
   手指落在标签上往下滑也会被吞。

   做法：
   1. 滚动区里的卡片改成 overflow:clip：只裁剪、不建滚动容器，滚动照常往上冒。
   2. 账号弹框内容变长时允许整体滚动，短内容仍然居中。
   3. 标签条纵向手势交还给页面（触摸用 touch-action，滚轮用事件转发）。
   4. 老 WebView 不认 clip 时这些声明整条失效，自动退回原来的 hidden，圆角观感不变。
*/
(function () {
  var FLAG = '__cdFixScroll';
  if (window[FLAG]) return;
  window[FLAG] = 1;

  var CSS = [
    /* 卡片：裁剪保留，但不拦截滚动 */
    '.card{overflow:clip!important}',
    '.bk{overflow:clip!important}',
    '.fx .row{overflow:clip!important}',
    '.bm-tools #btnAdd{overflow:clip!important}',

    /* 标签条：横向仍可拖，纵向手势交给页面 */
    '#tagBar{touch-action:pan-x}',

    /* 通用弹框：内容比屏幕高时（横屏、小屏、键盘弹出）能滚，短内容仍居中 */
    '.mask{align-items:flex-start!important;overflow-y:auto!important;',
    'overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '.mask>.modal{margin:auto!important}',

    /* 账号弹框：长内容可滚，短内容居中 */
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

  /* 纵向是横向滚动条时，把垂直滚轮的位移转发给当前页 */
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

  /* 页面是从 bfcache 恢复或脚本晚到时，再补一次 */
  window.addEventListener('pageshow', inject);
})();

/* ——— 存长图模块（简报 / 备忘 / 收藏清单共用，放在 CDN） ——— */
(function () {
  if (window.cdPoster || document.getElementById('cdDeskTools')) return;
  var s = document.createElement('script');
  s.id = 'cdDeskTools';
  s.src = 'https://aka.doubaocdn.com/s/K4yH5L0irb';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();

/* ——— 每日新闻模块（启动器在 news-boot.js，模块和数据都在 CDN） ——— */
(function () {
  if (window.cdNews || document.getElementById('cdNewsBoot')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsBoot';
  s.src = 'news-boot.js?v=31';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
