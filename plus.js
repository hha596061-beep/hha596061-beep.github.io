/* plus.js — 增强包 A：主题 / PWA / 真图标 / 快照 / 面板入口；随后载入 plus2.js（批量·自检·汇率工具）
   约定：本文件不出现双引号字符，HTML 属性一律用单引号，避免转义问题 */
(function () {
  'use strict';
  var K = { theme: 'currency-desk.theme.v1', snaps: 'currency-desk.snaps.v1', icon: 'currency-desk.icons.v1' };
  var BM = 'currency-desk.bookmarks.v2', TAG = 'currency-desk.tags.v1', FAV = 'currency-desk.favs.v1',
      NOTE = 'currency-desk.notes.v1', MEMO = 'currency-desk.memo.v1', ORDER = 'currency-desk.order.v1';
  var STORE = [BM, TAG, FAV, NOTE, MEMO, ORDER];

  function lsg(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsj(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function tip(m) { try { if (typeof toast === 'function') toast(m); } catch (e) {} }
  function G(id) { return document.getElementById(id); }
  function mk(t, c) { var d = document.createElement(t); if (c) d.className = c; return d; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
  }
  function standalone() {
    try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
    catch (e) { return false; }
  }
  function weixin() { return /MicroMessenger/i.test(navigator.userAgent || ''); }

  var CSS = ''
    + 'html[data-cdtheme=light]{color-scheme:light;--bg:#eef2f7;--card:#fff;--stroke:rgba(15,23,42,.11);'
    + '--txt:#0f1a2b;--txt-2:#43526b;--txt-3:#77839a;--accent:#0f9d6b;--accent-2:#1a7fd4}'
    + 'html[data-cdtheme=light] body{background:#eef2f7!important;background-image:none!important}'
    + 'html[data-cdtheme=light] .card,html[data-cdtheme=light] .bk{background:#fff!important;'
    + 'border-color:rgba(15,23,42,.1)!important;box-shadow:0 1px 2px rgba(15,23,42,.05)!important}'
    + 'html[data-cdtheme=light] .search,html[data-cdtheme=light] .pick,html[data-cdtheme=light] .tag,'
    + 'html[data-cdtheme=light] .chip,html[data-cdtheme=light] .btn-ico,html[data-cdtheme=light] .icon-btn,'
    + 'html[data-cdtheme=light] .act,html[data-cdtheme=light] .bk-note,html[data-cdtheme=light] .cd-act,'
    + 'html[data-cdtheme=light] .btn{background:rgba(15,23,42,.045)!important;'
    + 'border-color:rgba(15,23,42,.11)!important;color:#26334a!important}'
    + 'html[data-cdtheme=light] .key{background:#fff!important;border-color:rgba(15,23,42,.13)!important;color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .dd,html[data-cdtheme=light] .modal,html[data-cdtheme=light] .cd-dock-panel{'
    + 'background:#fff!important;border-color:rgba(15,23,42,.12)!important;box-shadow:0 24px 60px -24px rgba(15,23,42,.35)!important}'
    + 'html[data-cdtheme=light] .mask{background:rgba(15,23,42,.42)!important}'
    + 'html[data-cdtheme=light] .cd-dock-fab{color:#0f1a2b;border-color:rgba(15,23,42,.16)!important;'
    + 'background:linear-gradient(160deg,rgba(26,127,212,.18),rgba(15,157,107,.16))!important}'
    + 'html[data-cdtheme=light] .btn.primary{background:#1a7fd4!important;border-color:#1a7fd4!important;color:#fff!important}'
    + 'html[data-cdtheme=light] .toast{background:#fff!important;color:#0f1a2b!important;border-color:rgba(15,23,42,.12)!important}'
    + 'html[data-cdtheme=light] input,html[data-cdtheme=light] textarea{color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .bk.pinned{background:linear-gradient(180deg,rgba(255,207,92,.16),#fff)!important;'
    + 'border-color:rgba(184,134,11,.3)!important}'
    + 'html[data-cdtheme=light] .act.star.on{color:#b8860b!important;background:rgba(255,207,92,.18)!important;'
    + 'border-color:rgba(184,134,11,.34)!important}'
    + '.fav{position:relative;overflow:hidden}'
    + '.fav .cdp-fi{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;border-radius:inherit;background:#f5f9ff;padding:2px;opacity:0;transition:opacity .16s}'
    + '.fav .cdp-fi.ok{opacity:1}'
    + '.fav.has-ico{color:transparent!important}'
    + '#cdpSnapMask .modal{width:min(440px,100%)}'
    + '.cdp-snap{display:flex;align-items:center;gap:9px;padding:9px 10px;border:1px solid rgba(255,255,255,.09);'
    + 'background:rgba(255,255,255,.035);border-radius:10px;margin-top:7px;font-size:11.5px}'
    + '.cdp-snap .t{flex:1;min-width:0;color:var(--txt)}'
    + '.cdp-snap .t i{display:block;font-style:normal;font-size:10px;color:var(--txt-3);margin-top:2px}'
    + '.cdp-snap button{border:1px solid rgba(255,209,102,.4);background:rgba(255,209,102,.14);color:#ffd98a;'
    + 'font-family:inherit;font-size:10.5px;padding:5px 9px;border-radius:8px;cursor:pointer;flex:none}'
    + 'html[data-cdtheme=light] .cdp-snap{background:rgba(15,23,42,.03)!important;border-color:rgba(15,23,42,.09)!important}'
    + 'html[data-cdtheme=light] .cdp-snap button{color:#8a6100!important;border-color:rgba(184,134,11,.4)!important;'
    + 'background:rgba(255,207,92,.24)!important}'
    + '@media (min-width:1081px){.col-left{overflow-y:auto!important;overflow-x:hidden;'
    + 'scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}'
    + '.col-left::-webkit-scrollbar{width:7px}'
    + '.col-left::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:4px}'
    + '.col-left::-webkit-scrollbar-track{background:transparent}'
    + '.col-left>.card.fx{flex:0 0 auto!important;overflow:visible!important;min-height:0}'
    + '.col-left>.card.calc{flex:1 1 auto!important;min-height:0}}'
    + 'html[data-cdtheme=light] .col-left::-webkit-scrollbar-thumb{background:rgba(15,23,42,.18)}'
    + 'html[data-cdtheme=light] .hl-num{background:none!important;-webkit-text-fill-color:#0f1a2b!important;color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .hl-unit{color:#33415a!important}'
    + 'html[data-cdtheme=light] .clock .t{color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .meta b{color:#43526b!important}'
    + 'html[data-cdtheme=light] .row{background:#f7f9fc!important;border-color:rgba(15,23,42,.1)!important}'
    + 'html[data-cdtheme=light] .swap{background:rgba(15,23,42,.05)!important;color:#1a7fd4!important}'
    + 'html[data-cdtheme=light] .chip{background:rgba(15,23,42,.04)!important;border-color:rgba(15,23,42,.09)!important}'
    + 'html[data-cdtheme=light] .chip span{color:#16203a!important}'
    + 'html[data-cdtheme=light] .chip b{color:#5d6a80!important}'
    + 'html[data-cdtheme=light] .chip.on,html[data-cdtheme=light] .chip.cur,html[data-cdtheme=light] .chip[aria-current]{'
    + 'background:rgba(15,157,107,.14)!important;border-color:rgba(15,157,107,.55)!important}'
    + 'html[data-cdtheme=light] .chip.on span,html[data-cdtheme=light] .chip.cur span{color:#0b6b4b!important}'
    + 'html[data-cdtheme=light] .screen{background:#f1f5fa!important;border-color:rgba(15,23,42,.12)!important}'
    + 'html[data-cdtheme=light] .sc-main{color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .sc-main.err{color:#c2303f!important}'
    + 'html[data-cdtheme=light] .cdt-t{color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .cdt-y{color:#43526b!important}'
    + 'html[data-cdtheme=light] .cdt-w{color:#77839a!important}'
    + 'html[data-cdtheme=light] .cdt-sep{background:rgba(15,23,42,.12)!important}'
    + 'html[data-cdtheme=light] .cdt-pick{background:rgba(15,23,42,.05)!important;'
    + 'border-color:rgba(15,23,42,.12)!important;color:#1a2436!important}'
    + 'html[data-cdtheme=light] .cdt-d{background:rgba(15,23,42,.05)!important;color:#5d6a80!important;'
    + 'border-color:rgba(15,23,42,.1)!important}'
    + 'html[data-cdtheme=light] #cdCityPop{background:#fff!important;border-color:rgba(15,23,42,.14)!important;'
    + 'box-shadow:0 22px 54px -22px rgba(15,23,42,.4)!important}'
    + 'html[data-cdtheme=light] #cdCityQ{background:#f4f7fb!important;border-color:rgba(15,23,42,.14)!important;'
    + 'color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] #cdCityQ::placeholder{color:#93a0b4!important}'
    + 'html[data-cdtheme=light] .cdt-o{color:#26334a!important}'
    + 'html[data-cdtheme=light] .cdt-o:hover,html[data-cdtheme=light] .cdt-o.on{'
    + 'background:rgba(26,127,212,.14)!important;color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .cdt-o.cur{color:#0b7d55!important}'
    + 'html[data-cdtheme=light] .cdt-o i{color:#77839a!important}'
    + 'html[data-cdtheme=light] .cdt-empty{color:#77839a!important}'
    + 'html[data-cdtheme=light] #cdCityList::-webkit-scrollbar-thumb{background:rgba(15,23,42,.2);background-clip:padding-box}'
    + '.cdp-hide{display:none!important}';

  function style() {
    if (G('cdpCSS')) return;
    var s = mk('style'); s.id = 'cdpCSS'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- 主题 ---------- */
  var TH = ['dark', 'light', 'auto'], TL = { dark: '深色', light: '浅色', auto: '跟随系统' };
  function curTheme() { var t = lsg(K.theme, 'dark'); return TH.indexOf(t) < 0 ? 'dark' : t; }
  function applyTheme(t) {
    if (!t) t = curTheme();
    lss(K.theme, t);
    var real = t;
    if (t === 'auto') {
      var l = false;
      try { l = !!(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches); } catch (e) {}
      real = l ? 'light' : 'dark';
    }
    document.documentElement.setAttribute('data-cdtheme', real);
    var b = G('cdpThemeBtn');
    if (b) { var bb = b.querySelector('b'); if (bb) bb.textContent = '主题 · ' + TL[t]; }
    var m = G('cdpThemeColor');
    if (m) m.setAttribute('content', real === 'light' ? '#eef2f7' : '#070b14');
    return real;
  }

  /* ---------- PWA ---------- */
  var dp = null;
  function head(rel, href, attrs) {
    var l = document.createElement('link');
    l.rel = rel; l.href = href;
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) l.setAttribute(k, attrs[k]);
    document.head.appendChild(l);
  }
  function meta(name, content, id) {
    var m = document.createElement('meta');
    m.setAttribute('name', name); m.setAttribute('content', content);
    if (id) m.id = id;
    document.head.appendChild(m);
    return m;
  }
  function initPWA() {
    if (!document.querySelector('link[rel=manifest]')) head('manifest', 'manifest.json');
    if (!document.querySelector('link[rel=apple-touch-icon]')) head('apple-touch-icon', 'icon.svg', { sizes: 'any' });
    if (!document.querySelector('link[rel=icon]')) head('icon', 'icon.svg', { type: 'image/svg+xml' });
    var tc = document.querySelector('meta[name=theme-color]');
    if (!tc) meta('theme-color', '#070b14', 'cdpThemeColor'); else tc.id = 'cdpThemeColor';
    if (!document.querySelector('meta[name=apple-mobile-web-app-capable]')) {
      meta('apple-mobile-web-app-capable', 'yes');
      meta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      meta('apple-mobile-web-app-title', '个人工作站');
    }
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').then(function (reg) {
          try {
            reg.addEventListener('updatefound', function () {
              var w = reg.installing;
              if (!w) return;
              w.addEventListener('statechange', function () {
                if (w.state === 'installed' && navigator.serviceWorker.controller) tip('页面已有新版本，重开一次就能用上');
              });
            });
          } catch (e) {}
        }).catch(function () {});
      });
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); dp = e;
      var b = G('cdpInstall');
      if (b) { b.classList.remove('cdp-hide'); var i = b.querySelector('i'); if (i) i.textContent = '点这里装到桌面，能离线打开'; }
    });
    window.addEventListener('appinstalled', function () { dp = null; tip('已添加到桌面'); });
  }
  function doCheckUpdate() {
  var a = window.DeskWSApp;
  if (a && typeof a.checkUpdate === 'function') { try { a.checkUpdate(); return; } catch (e) {} }
  var d = window.deskws;
  if (d && typeof d.checkUpdate === 'function') { try { d.checkUpdate(); return; } catch (e) {} }
  /* 网页版交给 config.js 里的深色卡片：原来这里用 confirm() 弹框，
     浏览器会同步阻塞整个页面（手机上表现为点了没反应、整页点不动），必须去掉 */
  if (typeof window.cdCheckUpdate === 'function') { try { window.cdCheckUpdate(); return; } catch (e) {} }
  tip('正在检查更新…');
  fetch('version.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (v) {
    tip('当前线上版本 v' + (v.version || '') + ' · 网页版打开即最新');
  }).catch(function () { tip('检查失败，请稍后再试'); });
}
function doInstall() {
    if (standalone()) { tip('现在已经是独立窗口了'); return; }
    if (weixin()) { tip('微信里装不了：点右上 ··· → 在浏览器打开，再用浏览器菜单添加'); return; }
    if (!dp) { tip('这个浏览器没弹安装入口：用菜单里的「添加到主屏幕 / 添加到桌面」'); return; }
    try {
      dp.prompt();
      if (dp.userChoice) dp.userChoice.then(function () { dp = null; });
    } catch (e) { tip('安装没成功，请用浏览器菜单添加'); }
  }

  /* ---------- 真图标：内置官方图标 → 站点自身 favicon → 首字母兜底 ---------- */
  var ICO = null;
  function iconOn() { return lsg(K.icon, '1') === '1'; }
  function hostFix(h) {
    var s = String(h == null ? '' : h).trim().toLowerCase();
    if (!s) return '';
    var p = s.indexOf('://');
    if (p >= 0) s = s.slice(p + 3);
    var sp = s.indexOf(' ');
    if (sp >= 0) s = s.slice(0, sp);
    s = s.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
    if (s.indexOf('www.') === 0) s = s.slice(4);
    if (s.charAt(s.length - 1) === '.') s = s.slice(0, -1);
    return s;
  }
  function iconChain(host) {
    if (!host) return [];
    var b = ICO && (ICO[host] || ICO['www.' + host]);
    if (b) return [b];
    return ['https://' + host + '/favicon.ico', 'https://' + host + '/apple-touch-icon.png', 'https://' + host + '/favicon.png'];
  }
  function ensureIconsData(cb) {
    if (window.CDP_ICONS) { ICO = window.CDP_ICONS; return cb(); }
    if (document.getElementById('cdpIconsData')) { setTimeout(cb, 250); return; }
    var s = document.createElement('script');
    s.id = 'cdpIconsData';
    s.src = 'icons-data.js?v=1';
    s.async = true;
    var done = false;
    var fin = function () { if (done) return; done = true; ICO = window.CDP_ICONS || null; cb(); };
    s.onload = fin; s.onerror = fin;
    document.head.appendChild(s);
    setTimeout(fin, 2000);
  }
  function hasColor(im) {
    try {
      var w = 24, h = 24, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var cx = cv.getContext('2d');
      cx.clearRect(0, 0, w, h);
      cx.drawImage(im, 0, 0, w, h);
      var d = cx.getImageData(0, 0, w, h).data;
      var col = 0, tot = 0;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 40) continue;
        tot++;
        var r = d[i], g = d[i + 1], b = d[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mx > 10 && (mx - mn) / mx > 0.22) col++;
      }
      if (!tot) return false;
      return (col / tot) >= 0.08;
    } catch (e) { return true; }
  }
  function decorateIcons() {
    if (!iconOn()) return;
    if (!ICO && window.CDP_ICONS) ICO = window.CDP_ICONS;
    if (!ICO) { ensureIconsData(function () { try { decorateIcons(); } catch (e) {} }); return; }
    var cards = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.querySelector('.fav .cdp-fi')) continue;
      var fav = c.querySelector('.fav'), he = c.querySelector('.host');
      if (!fav || !he) continue;
      var host = hostFix(he.firstChild ? String(he.firstChild.textContent) : he.textContent);
      if (!(fav.textContent || '').trim()) fav.textContent = (host || '\u00b7').charAt(0).toUpperCase();
      var chain = iconChain(host);
      if (!chain.length) continue;
      var img = document.createElement('img');
      img.className = 'cdp-fi'; img.alt = '';
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.setAttribute('data-i', '0');
      (function (im, ch) {
        var guard = setTimeout(function () { if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); }, 4500);
        im.addEventListener('load', function () {
          clearTimeout(guard);
          if (!hasColor(im)) { if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); return; }
          im.classList.add('ok');
          if (fav) fav.classList.add('has-ico');
        });
        im.addEventListener('error', function () {
          var n = Number(im.getAttribute('data-i')) + 1;
          if (n < ch.length) { im.setAttribute('data-i', String(n)); im.src = ch[n]; }
          else { clearTimeout(guard); if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); }
        });
        im.src = ch[0];
      })(img, chain);
      fav.appendChild(img);
    }
  }

  function toggleIcons() {
    var on = iconOn();
    lss(K.icon, on ? '0' : '1');
    if (on) {
      var im = document.querySelectorAll('#bmGrid .fav .cdp-fi');
      for (var i = 0; i < im.length; i++) im[i].parentNode.removeChild(im[i]);
      tip('已关掉真图标，改回首字母');
    } else { decorateIcons(); tip('已开启真图标'); }
  }

  /* ---------- 本机快照 ---------- */
  function takeSnap(label) {
    var d = { at: Date.now(), label: label || '手动', store: {} };
    STORE.forEach(function (k) {
      var raw = lsg(k, null);
      if (raw == null) return;
      try { d.store[k] = JSON.parse(raw); } catch (e) { d.store[k] = raw; }
    });
    var arr = lsj(K.snaps, []);
    if (!Array.isArray(arr)) arr = [];
    arr.unshift(d);
    lss(K.snaps, JSON.stringify(arr.slice(0, 10)));
    return d;
  }
  function snapN(d) {
    var a = d && d.store && d.store[BM];
    return Array.isArray(a) ? a.length : 0;
  }
  function openSnaps() {
    var arr = lsj(K.snaps, []);
    if (!Array.isArray(arr) || !arr.length) { takeSnap('手动'); arr = lsj(K.snaps, []); }
    var box = G('cdpSnapList');
    if (!box) return;
    box.innerHTML = arr.map(function (d, i) {
      var t = '';
      try { t = new Date(d.at).toLocaleString('zh-CN', { hour12: false }); } catch (e) { t = String(d.at); }
      return `<div class='cdp-snap'><div class='t'><b>${esc(d.label || '快照')} · ${snapN(d)} 条收藏</b>` +
        `<i>${esc(t)}</i></div><button data-i='${i}'>回滚</button></div>`;
    }).join('');
    var m = G('cdpSnapMask');
    if (m) m.classList.add('show');
  }
  function rollback(i) {
    var arr = lsj(K.snaps, []), d = arr[i];
    if (!d || !d.store) { tip('这份快照读不出来'); return; }
    Object.keys(d.store).forEach(function (k) {
      var v = d.store[k];
      try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {}
    });
    var m = G('cdpSnapMask');
    if (m) m.classList.remove('show');
    tip('已回滚到「' + (d.label || '快照') + '」，正在刷新');
    setTimeout(function () { location.reload(); }, 900);
  }

  /* ---------- 面板按钮 ---------- */
  function act(id, ico, cls, title, sub) {
    var b = document.createElement('button');
    b.className = 'cd-act'; b.id = id;
    b.innerHTML = `<span class='ico ${cls}'>${ico}</span><span class='txt'><b>${title}</b><i>${sub}</i></span>`;
    b.addEventListener('click', function (e) { e.stopPropagation(); });
    return b;
  }
  function buildDock() {
    var body = document.querySelector('#cdDockPanel .cd-dock-body');
    if (!body || G('cdpSnap')) return false;

    var snap = act('cdpSnap', '🗂', 'warn', '历史快照', '误删或误覆盖后，退回上一步的状态');
    snap.onclick = function () { openSnaps(); };

    var th = act('cdpThemeBtn', '◐', 'info', '主题 · ' + TL[curTheme()], '深色 / 浅色 / 跟随系统，点一下换一个');
    th.onclick = function () {
      var i = TH.indexOf(curTheme());
      var nx = TH[(i + 1) % TH.length];
      applyTheme(nx);
      var bb = th.querySelector('b');
      if (bb) bb.textContent = '主题 · ' + TL[nx];
    };

    var ic = act('cdpIconBtn', '🖼', 'info', '网站真图标',
      iconOn() ? '正在用网站自己的图标（点一下关掉）' : '现在用首字母色块（点一下开启）');
    ic.onclick = function () {
      toggleIcons();
      var s = ic.querySelector('i');
      if (s) s.textContent = iconOn() ? '正在用网站自己的图标（点一下关掉）' : '现在用首字母色块（点一下开启）';
    };

    /* 网页版打开即最新，不摆"检查更新"按钮；只有装成 App 才有这行 */
    if (window.deskws || window.DeskWSApp) {
      var upd = act('cdpUpdate', '⟳', 'ok', '检查更新', '有新版就在应用里直接更新');
      upd.onclick = function () { doCheckUpdate(); };
      body.appendChild(upd);
    }
    return true;
  }

  function buildSnapMask() {
    if (G('cdpSnapMask')) return;
    var m = mk('div', 'mask');
    m.id = 'cdpSnapMask';
    m.innerHTML = `<div class='modal'><h3>历史快照</h3>` +
      `<div class='sub'>本机自动留的最近 10 份数据（上云前、批量删除前）。回滚会用那份数据替换现在本机的收藏与备忘，随后页面刷新。</div>` +
      `<div id='cdpSnapList' style='max-height:44vh;overflow-y:auto'></div>` +
      `<div class='modal-foot'><button class='btn' id='cdpSnapClose'>关闭</button></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('show'); });
    G('cdpSnapClose').onclick = function () { m.classList.remove('show'); };
    G('cdpSnapList').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'BUTTON') return;
      if (t.getAttribute('data-arm') !== '1') {
        t.setAttribute('data-arm', '1'); t.textContent = '确认回滚';
        setTimeout(function () { if (t) { t.setAttribute('data-arm', '0'); t.textContent = '回滚'; } }, 4000);
        return;
      }
      rollback(Number(t.getAttribute('data-i')));
    });
  }

  function watchGrid() {
    var g = G('bmGrid');
    if (!g || !window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { try { decorateIcons(); } catch (e) {} }, 40);
    }).observe(g, { childList: true });
  }
  function hookPush() {
    var p = G('cdPush');
    if (!p || p.__cdpSnap) return;
    p.__cdpSnap = 1;
    p.addEventListener('click', function () { try { takeSnap('上云前'); } catch (e) {} }, true);
  }

  function loadB() {
    if (G('cdpPlus2')) return;
    var s = document.createElement('script');
    s.id = 'cdpPlus2'; s.src = 'plus2.js?v=3'; s.async = false;
    document.head.appendChild(s);
  }

  function boot() {
    style();
    applyTheme();
    initPWA();
    try { buildSnapMask(); } catch (e) {}
    try { watchGrid(); } catch (e) {}
    try { decorateIcons(); } catch (e) {}
    var n = 0;
    var iv = setInterval(function () {
      n++;
      try { if (buildDock()) { hookPush(); clearInterval(iv); } } catch (e) {}
      if (n > 40) clearInterval(iv);
    }, 250);
    try {
      if (window.matchMedia) {
        var mq = matchMedia('(prefers-color-scheme: light)');
        var f = function () { if (curTheme() === 'auto') applyTheme('auto'); };
        if (mq.addEventListener) mq.addEventListener('change', f);
        else if (mq.addListener) mq.addListener(f);
      }
    } catch (e) {}
    loadB();
    window.cdp = {
      theme: applyTheme, snap: takeSnap, snapshots: function () { return lsj(K.snaps, []); },
      icons: toggleIcons, install: doInstall, version: 'plus-1d'
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
