/* fx-live.js — 让汇率板块显示"刷新当刻"的实时价（腾讯财经外汇接口，国内直连、分钟级）
   覆盖应用的日更 ECB 参考价：只覆盖 9 个常看币种，其余币种保留原日更值。
   由 fix-scroll.js 在主体脚本之后加载，不改动应用内部状态机。 */
(function () {
  if (window.cdFxLive) return;
  window.cdFxLive = { ver: 'f6' };

  var Q = 'fxUSDCNY,fxEURUSD,fxGBPUSD,fxUSDJPY,fxUSDHKD,fxAUDUSD,fxUSDCAD,fxUSDSGD,fxUSDCHF';
  var seq = 0, timer = null, busy = false;

  function pad(n) { return String(n).padStart(2, '0'); }

  /* 用 <script> 拉取（腾讯接口无 CORS，返回 v_fxXXX="..."），charset=gbk 防乱码 */
  function load() {
    return new Promise(function (res) {
      var id = ++seq;
      var s = document.createElement('script');
      s.charset = 'gbk';
      s.src = 'https://qt.gtimg.cn/q=' + Q + '&_=' + Date.now() + '_' + id;
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        try { s.parentNode && s.parentNode.removeChild(s); } catch (e) {}
        res(ok);
      }
      s.onload = function () { finish(1); };
      s.onerror = function () { finish(0); };
      document.head.appendChild(s);
      setTimeout(function () { finish(0); }, 6500);
    });
  }

  function px(code) {
    var raw = window['v_' + code];
    if (!raw || typeof raw !== 'string') return 0;
    var f = raw.split('~');
    var v = parseFloat(f[3]);
    return isFinite(v) && v > 0 ? v : 0;
  }
  function stampOf(code) {
    var raw = window['v_' + code];
    if (!raw || typeof raw !== 'string') return '';
    var f = raw.split('~');
    var t = String(f[5] || '');
    if (t.length < 14) return '';
    return t.slice(8, 10) + ':' + t.slice(10, 12) + ':' + t.slice(12, 14);
  }

  function ready() {
    return typeof renderAll === 'function' && typeof rate === 'function';
  }

  function apply(tickTime) {
    var u = px('fxUSDCNY');
    if (!u) return false;
    var e = px('fxEURUSD'), g = px('fxGBPUSD'), j = px('fxUSDJPY'), h = px('fxUSDHKD');
    var a = px('fxAUDUSD'), c = px('fxUSDCAD'), sg = px('fxUSDSGD'), ch = px('fxUSDCHF');
    var part = { USD: 1 / u };
    if (e) part.EUR = 1 / (e * u);
    if (g) part.GBP = 1 / (g * u);
    if (j) part.JPY = j / u;
    if (h) part.HKD = h / u;
    if (a) part.AUD = 1 / (a * u);
    if (c) part.CAD = c / u;
    if (sg) part.SGD = sg / u;
    if (ch) part.CHF = ch / u;

    try {
      var base = (fx && fx.rates) ? fx.rates : {};
      var next = Object.assign({}, base, part);
      next.CNY = 1;
      fx.rates = next;
      fx.live = true;
      fx.updated = new Date();
      fx.source = '腾讯财经 · 实时';
      renderAll();
      if (typeof syncAmounts === 'function') syncAmounts();
    } catch (err) { return false; }
    stamp(tickTime);
    return true;
  }

  function stamp(tick) {
    var el = document.getElementById('metaTime');
    if (!el) return;
    var d = new Date();
    el.textContent = '刷新于 ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
      + ' · 报价 ' + (tick || '—');
    el.setAttribute('title', '9 个常看币种为腾讯财经实时报价；其余币种仍是每日参考价');
    var src = document.getElementById('metaSrc');
    if (src && src.textContent !== '腾讯财经 · 实时报价') src.textContent = '腾讯财经 · 实时报价';
    var wrap = el.parentNode;
    if (wrap && !wrap.__cdFxTidy) {
      wrap.__cdFxTidy = 1;
      var kids = wrap.children, srcIdx = -1, i;
      for (i = 0; i < kids.length; i++) if (kids[i].id === 'metaSrc') srcIdx = i;
      /* metaSrc 之后的分隔符和「仅供参考」都收起来，副标只留一行 */
      if (srcIdx > -1) for (i = srcIdx + 1; i < kids.length; i++) kids[i].style.display = 'none';
    }
  }

  /* 应用自己重绘后（比如点刷新按钮）会把 metaTime 写回旧日期，这里盯着改回来 */
  function watchMeta() {
    var el = document.getElementById('metaTime');
    if (!el || el.__cdFxWatch) return;
    el.__cdFxWatch = 1;
    try {
      new MutationObserver(function () {
        if (!/^刷新于/.test(el.textContent || '')) stamp(stampOf('fxUSDCNY'));
      }).observe(el, { childList: true, characterData: true, subtree: true });
    } catch (e) {}
  }

  function refresh() {
    if (busy) return;
    busy = true;
    load().then(function (ok) {
      busy = false;
      if (ok) apply(stampOf('fxUSDCNY'));
    });
  }

  function boot() {
    var tries = 0;
    (function wait() {
      if (!ready()) {
        if (++tries > 40) return;
        return setTimeout(wait, 400);
      }
      refresh();
      watchMeta();
      timer = setInterval(function () {
        if (document.hidden) return;
        refresh();
      }, 30000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) refresh();
      });
      window.addEventListener('focus', function () { refresh(); });
      var btn = document.getElementById('btnRefresh');
      if (btn) btn.addEventListener('click', function () { refresh(); setTimeout(refresh, 3600); }, true);
      var g = document.getElementById('watchGrid');
      if (g) { try { new MutationObserver(function () { watchMeta(); }).observe(g, { childList: true }); } catch (e) {} }
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
