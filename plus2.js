/* plus2.js — 增强包 B：批量选择 / 失效链接自检 / 汇率工具箱（30 天走势·到价提醒·常看涨跌）
   约定：本文件不出现双引号字符 */
(function () {
  'use strict';
  var K = { dead: 'currency-desk.dead.v1', alerts: 'currency-desk.alerts.v1' };
  var BM = 'currency-desk.bookmarks.v2', TAG = 'currency-desk.tags.v1';
  var WATCH = ['USD', 'EUR', 'GBP', 'JPY', 'HKD', 'AUD', 'CAD', 'SGD', 'CHF'];
  var FRANK = ('AUD BGN BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD ' +
    'PHP PLN RON SEK SGD THB TRY USD ZAR').split(' ');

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
  function bms() { try { return (typeof bookmarks !== 'undefined' && Array.isArray(bookmarks)) ? bookmarks : []; } catch (e) { return []; } }
  function saveRender() {
    try { if (typeof saveBm === 'function') saveBm(); } catch (e) {}
    try { if (typeof renderBm === 'function') renderBm(); } catch (e) {}
  }
  function keyOf(u) { try { return typeof ukey === 'function' ? ukey(u) : String(u); } catch (e) { return String(u); } }
  function rateOf(a, b) { try { return (typeof rate === 'function') ? rate(a, b) : NaN; } catch (e) { return NaN; } }
  function fxObj() { try { return (typeof fx !== 'undefined') ? fx : null; } catch (e) { return null; } }
  function pair() {
    var f = fxObj();
    return { from: (f && f.from) || 'USD', to: (f && f.to) || 'CNY' };
  }
  function ymd(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return d; }
  function light() { return document.documentElement.getAttribute('data-cdtheme') === 'light'; }
  function col(up) { return up ? (light() ? '#c2303f' : '#ff6b7a') : (light() ? '#0b7d55' : '#3ddc97'); }
  function abortAfter(ms) {
    try { if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return AbortSignal.timeout(ms); } catch (e) {}
    try { var c = new AbortController(); setTimeout(function () { try { c.abort(); } catch (e) {} }, ms); return c.signal; } catch (e) { return undefined; }
  }

  var CSS = ''
    + `body.cdp-select #bmGrid .bk::after{content:'';position:absolute;top:9px;right:9px;width:17px;height:17px;`
    + 'border-radius:50%;border:1.6px solid rgba(255,255,255,.42);background:rgba(0,0,0,.18);transition:.15s}'
    + 'body.cdp-select #bmGrid .bk{position:relative;cursor:pointer}'
    + 'body.cdp-select #bmGrid .bk.sel{outline:2px solid var(--accent-2);outline-offset:-1px;background:rgba(55,169,245,.1)!important}'
    + 'body.cdp-select #bmGrid .bk.sel::after{background:var(--accent-2);border-color:var(--accent-2);box-shadow:inset 0 0 0 3px #fff}'
    + 'body.cdp-select #bmGrid .bk .act,body.cdp-select #bmGrid .bk .bk-note{pointer-events:none}'
    + '#cdpMulti.on{border-color:rgba(55,169,245,.5)!important;background:rgba(55,169,245,.18)!important;color:#9bd6ff!important}'
    + '.cdp-selbar{position:fixed;left:50%;bottom:22px;transform:translate(-50%,26px);z-index:80;display:none;align-items:center;'
    + 'gap:6px;padding:9px 10px;border-radius:16px;border:1px solid rgba(255,255,255,.16);'
    + 'background:linear-gradient(180deg,#162034,#0e1727);box-shadow:0 24px 60px -20px #000;opacity:0;transition:.2s;'
    + 'max-width:calc(100vw - 20px);overflow-x:auto}'
    + 'body.cdp-select .cdp-selbar{display:flex;opacity:1;transform:translate(-50%,0)}'
    + '.cdp-selbar span{font-size:11.5px;color:#9aa7bd;padding:0 6px;white-space:nowrap}'
    + '.cdp-selbar button{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#eaf0fb;'
    + 'font-family:inherit;font-size:11.5px;padding:7px 10px;border-radius:9px;cursor:pointer;white-space:nowrap}'
    + '.cdp-selbar button.danger{background:rgba(255,107,122,.18);border-color:rgba(255,107,122,.45);color:#ffc4ca}'
    + '.cdp-selbar button.ok{background:rgba(61,220,151,.16);border-color:rgba(61,220,151,.4);color:#a9f3d2}'
    + 'body.cdp-select .cd-dock{bottom:78px}'
    + '@media (max-width:760px){.cdp-selbar{left:8px;right:8px;bottom:10px;transform:translate(0,26px);justify-content:flex-start}'
    + 'body.cdp-select .cdp-selbar{transform:none}body.cdp-select .cd-dock{bottom:74px}}'
    + 'html[data-cdtheme=light] .cdp-selbar{background:#fff!important;border-color:rgba(15,23,42,.12)!important}'
    + 'html[data-cdtheme=light] .cdp-selbar span{color:#5d6a80!important}'
    + 'html[data-cdtheme=light] .cdp-selbar button{background:rgba(15,23,42,.05)!important;'
    + 'border-color:rgba(15,23,42,.12)!important;color:#1a2436!important}'
    + '#bmGrid .bk.cdp-dead{border-color:rgba(255,107,122,.5)!important}'
    + '#bmGrid .bk.cdp-dead .fav{filter:grayscale(.85);opacity:.6}'
    + '.cdp-dead-tag{position:absolute;left:9px;bottom:9px;font-size:9.5px;letter-spacing:.06em;color:#ffb3bc;'
    + 'background:rgba(255,107,122,.16);border:1px solid rgba(255,107,122,.4);border-radius:6px;padding:1px 5px}'
    + '#bmGrid .bk{position:relative}'
    + '.cdp-fxx{margin-top:10px;border-top:1px dashed rgba(255,255,255,.1);padding-top:8px}'
    + '.cdp-fxx-t{display:flex;align-items:center;gap:8px;width:100%;padding:6px 2px;border:0;background:none;'
    + 'font-family:inherit;cursor:pointer;color:var(--txt-2);text-align:left}'
    + '.cdp-fxx-t b{font-size:11.5px;font-weight:600}'
    + '.cdp-fxx-t i{font-style:normal;font-size:10px;color:var(--txt-3);flex:1}'
    + '.cdp-fxx-t em{font-style:normal;font-size:10.5px;color:var(--accent-2);border:1px solid rgba(55,169,245,.36);'
    + 'background:rgba(55,169,245,.1);border-radius:7px;padding:2px 7px}'
    + '.cdp-fxx.open .cdp-fxx-t em{color:var(--accent);border-color:rgba(61,220,151,.36);background:rgba(61,220,151,.1)}'
    + '.cdp-fxx-b{display:none;padding-top:8px}.cdp-fxx.open .cdp-fxx-b{display:block}'
    + '.cdp-tabs{display:flex;gap:6px;margin-bottom:8px}'
    + '.cdp-tabs button{flex:1;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:var(--txt-2);'
    + 'font-family:inherit;font-size:11px;padding:6px 4px;border-radius:8px;cursor:pointer}'
    + '.cdp-tabs button.on{color:var(--accent);border-color:rgba(61,220,151,.42);background:rgba(61,220,151,.12)}'
    + '.cdp-pane{font-size:11px;color:var(--txt-2)}'
    + '.cdp-pane[hidden]{display:none}'
    + '.cdp-tr-h{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:4px;gap:8px}'
    + '.cdp-tr-h b{font-size:12px;color:var(--txt)}'
    + '.cdp-tr-h span{font-size:10.5px;color:var(--txt-3)}'
    + '.cdp-tr-svg{width:100%;height:96px;display:block}'
    + '.cdp-tr-f{display:flex;justify-content:space-between;font-size:10px;color:var(--txt-3);margin-top:3px}'
    + '.cdp-note{font-size:10px;color:var(--txt-3);line-height:1.6;margin-top:6px}'
    + '.cdp-inp{display:flex;gap:6px;margin:6px 0}'
    + '.cdp-inp input,.cdp-inp select{flex:1;min-width:0;background:rgba(255,255,255,.05);'
    + 'border:1px solid rgba(255,255,255,.12);border-radius:8px;color:var(--txt);font-family:inherit;'
    + 'font-size:12px;padding:7px 8px;outline:0}'
    + '.cdp-inp button{border:1px solid rgba(61,220,151,.4);background:rgba(61,220,151,.14);color:#8ef0c4;'
    + 'font-family:inherit;font-size:11.5px;padding:0 11px;border-radius:8px;cursor:pointer;flex:none}'
    + '.cdp-al{display:flex;align-items:center;gap:7px;padding:6px 8px;border:1px solid rgba(255,255,255,.09);'
    + 'background:rgba(255,255,255,.03);border-radius:9px;margin-top:5px;font-size:11px}'
    + '.cdp-al b{color:var(--txt)}.cdp-al span{color:var(--txt-3);flex:1;font-size:10.5px}'
    + '.cdp-al button{border:0;background:none;color:#ff9aa5;font-family:inherit;font-size:10.5px;cursor:pointer}'
    + '.cdp-cmp-row{display:flex;align-items:center;gap:7px;margin-top:5px;font-size:11px}'
    + '.cdp-cmp-row em{font-style:normal;width:34px;color:var(--txt-2);font-size:10.5px}'
    + '.cdp-cmp-bar{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.07);position:relative;overflow:hidden}'
    + '.cdp-cmp-bar i{position:absolute;top:0;bottom:0;left:50%}'
    + '.cdp-cmp-row b{width:52px;text-align:right;font-size:10.5px;font-variant-numeric:tabular-nums}'
    + '.up{color:#ff6b7a}.down{color:#3ddc97}'
    + '@keyframes cdpFlash{0%,100%{box-shadow:none}50%{box-shadow:0 0 0 2px rgba(255,107,122,.65)}}'
    + '.cdp-flash{animation:cdpFlash .8s ease-in-out 3}'
    + 'html[data-cdtheme=light] .cdp-tabs button{background:rgba(15,23,42,.04)!important;'
    + 'border-color:rgba(15,23,42,.1)!important;color:#48566e!important}'
    + 'html[data-cdtheme=light] .cdp-tabs button.on{color:#0b7d55!important;border-color:rgba(15,157,107,.4)!important;'
    + 'background:rgba(15,157,107,.12)!important}'
    + 'html[data-cdtheme=light] .cdp-inp input,html[data-cdtheme=light] .cdp-inp select{background:#fff!important;'
    + 'border-color:rgba(15,23,42,.14)!important;color:#0f1a2b!important}'
    + 'html[data-cdtheme=light] .cdp-al{background:rgba(15,23,42,.03)!important;border-color:rgba(15,23,42,.09)!important}'
    + 'html[data-cdtheme=light] .cdp-cmp-bar{background:rgba(15,23,42,.08)!important}'
    + 'html[data-cdtheme=light] .up{color:#c2303f!important}html[data-cdtheme=light] .down{color:#0b7d55!important}'
    + '#cdpTagList{display:flex;flex-wrap:wrap;gap:7px;margin-top:4px}'
    + '#cdpTagList button{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:var(--txt);'
    + 'font-family:inherit;font-size:12px;padding:7px 12px;border-radius:9px;cursor:pointer}'
    + 'html[data-cdtheme=light] #cdpTagList button{background:#fff!important;border-color:rgba(15,23,42,.14)!important;'
    + 'color:#1a2436!important}';

  function style() {
    if (G('cdpCSS2')) return;
    var s = mk('style'); s.id = 'cdpCSS2'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ================= 批量选择 ================= */
  var selMode = false, sel = {};
  function selCount() { return Object.keys(sel).length; }
  function refresh() {
    var n = G('cdpSelN');
    if (n) n.textContent = '已选 ' + selCount() + ' 条';
    var c = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < c.length; i++) c[i].classList.toggle('sel', !!sel[c[i].getAttribute('data-id')]);
  }
  function enter() {
    selMode = true; sel = {};
    document.body.classList.add('cdp-select');
    var b = G('cdpMulti'); if (b) b.classList.add('on');
    refresh();
    tip('多选模式：点卡片勾选');
  }
  function exit() {
    selMode = false; sel = {};
    document.body.classList.remove('cdp-select');
    var b = G('cdpMulti'); if (b) b.classList.remove('on');
    refresh();
  }
  function toggleSel(id) { if (sel[id]) delete sel[id]; else sel[id] = 1; refresh(); }
  function items() {
    var all = bms(), out = [];
    for (var i = 0; i < all.length; i++) if (sel[all[i].id]) out.push(all[i]);
    return out;
  }
  function selAll() {
    var ids = [];
    var c = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < c.length; i++) ids.push(c[i].getAttribute('data-id'));
    var on = selCount() < ids.length;
    sel = {};
    if (on) ids.forEach(function (id) { if (id) sel[id] = 1; });
    refresh();
  }
  function selDelete() {
    var list = items();
    if (!list.length) { tip('还没选中任何卡片'); return; }
    var btn = G('cdpSelDel');
    if (btn && btn.getAttribute('data-arm') !== '1') {
      btn.setAttribute('data-arm', '1');
      btn.textContent = '再点一次删 ' + list.length + ' 条';
      setTimeout(function () { if (btn) { btn.setAttribute('data-arm', '0'); btn.textContent = '删除'; } }, 4000);
      return;
    }
    try { if (window.cdp && window.cdp.snap) window.cdp.snap('批量删除前'); } catch (e) {}
    var all = bms(), gone = {};
    var jobs = [];
    list.forEach(function (b) {
      gone[b.id] = 1;
      try {
        if (typeof FAVS !== 'undefined' && FAVS && FAVS.delete) FAVS.delete(keyOf(b.url));
      } catch (e) {}
      if (b.src === 'cloud' && b.cid && typeof cloudDelete === 'function') {
        jobs.push(cloudDelete(b).catch(function () {}));
      }
    });
    for (var j = all.length - 1; j >= 0; j--) if (gone[all[j].id]) all.splice(j, 1);
    try { if (typeof saveFavs === 'function') saveFavs(); } catch (e) {}
    saveRender();
    var n = list.length;
    exit();
    tip('已删除 ' + n + ' 条');
    Promise.all(jobs).catch(function () {});
  }
  async function selPush() {
    var list = items().filter(function (b) { return b.src !== 'cloud'; });
    if (!list.length) { tip('选中这些都已经在云端了'); return; }
    if (typeof cloudAdd !== 'function') { tip('云端没启用'); return; }
    try { if (window.cdp && window.cdp.snap) window.cdp.snap('批量上云前'); } catch (e) {}
    var ok = 0, bad = 0;
    for (var i = 0; i < list.length; i++) {
      try {
        var row = await cloudAdd(list[i]);
        list[i].id = row.id; list[i].cid = row.cid; list[i].src = 'cloud'; list[i].created = row.created;
        ok++;
      } catch (e) {
        bad++;
        if (/40[13]/.test(String((e && e.message) || ''))) break;
      }
    }
    saveRender();
    exit();
    tip(bad ? ('上传 ' + ok + ' 条成功，' + bad + ' 条失败（看口令）') : ('已上传 ' + ok + ' 条到云端'));
  }
  function selTag() {
    var list = items();
    if (!list.length) { tip('还没选中任何卡片'); return; }
    var tags = [];
    var arr = lsj(TAG, []);
    if (Array.isArray(arr)) arr.forEach(function (t) { if (t && t.k) tags.push(t.k); });
    if (!tags.length) tags = ['工作', '金融', '学习', '工具', '资讯', '其他'];
    var box = G('cdpTagList');
    if (!box) return;
    box.innerHTML = tags.map(function (t) { return `<button data-t='${esc(t)}'>${esc(t)}</button>`; }).join('')
      + `<button data-t=''>（改成其他）</button>`;
    G('cdpTagMask').classList.add('show');
  }
  function applyTag(t) {
    var list = items();
    list.forEach(function (b) {
      b.tag = t || '其他';
      if (b.src === 'cloud' && b.cid && typeof cloudEdit === 'function') { try { cloudEdit(b); } catch (e) {} }
    });
    saveRender();
    G('cdpTagMask').classList.remove('show');
    exit();
    tip('已把 ' + list.length + ' 条改成「' + (t || '其他') + '」');
  }

  function buildMulti() {
    var head = document.querySelector('.bm-head');
    if (!head || G('cdpMulti')) return;
    var b = document.createElement('button');
    b.className = 'btn-ico'; b.id = 'cdpMulti'; b.title = '批量选择';
    b.innerHTML = `<svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' ` +
      `stroke-linecap='round' stroke-linejoin='round'><path d='M4 6h13'/><path d='M4 12h13'/><path d='M4 18h9'/>` +
      `<path d='M20 5.5l1.6 1.6L24 4.6'/></svg>`;
    var add = G('btnAdd');
    if (add && add.parentNode === head) head.insertBefore(b, add); else head.appendChild(b);
    b.addEventListener('click', function (e) { e.stopPropagation(); if (selMode) exit(); else enter(); });
  }
  function buildBar() {
    if (G('cdpSelBar')) return;
    var bar = mk('div', 'cdp-selbar');
    bar.id = 'cdpSelBar';
    bar.innerHTML = `<span id='cdpSelN'>已选 0 条</span>` +
      `<button data-k='all'>全选</button><button data-k='tag'>打标签</button>` +
      `<button data-k='push' class='ok'>上云</button>` +
      `<button data-k='del' class='danger' id='cdpSelDel'>删除</button>` +
      `<button data-k='x'>退出</button>`;
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'BUTTON') return;
      var k = t.getAttribute('data-k');
      if (k === 'all') selAll();
      else if (k === 'tag') selTag();
      else if (k === 'push') selPush();
      else if (k === 'del') selDelete();
      else if (k === 'x') exit();
    });
  }
  function buildTagMask() {
    if (G('cdpTagMask')) return;
    var m = mk('div', 'mask');
    m.id = 'cdpTagMask';
    m.innerHTML = `<div class='modal'><h3>批量打标签</h3>` +
      `<div class='sub'>选中的卡片会一起改成同一个标签。</div>` +
      `<div id='cdpTagList'></div>` +
      `<div class='modal-foot'><button class='btn' id='cdpTagClose'>取消</button></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('show'); });
    G('cdpTagClose').onclick = function () { m.classList.remove('show'); };
    G('cdpTagList').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'BUTTON') return;
      applyTag(t.getAttribute('data-t') || '');
    });
  }
  function hookGrid() {
    var g = G('bmGrid');
    if (!g || g.__cdpB) return;
    g.__cdpB = 1;
    g.addEventListener('click', function (e) {
      if (!selMode) return;
      e.preventDefault(); e.stopPropagation();
      var c = e.target && e.target.closest ? e.target.closest('.bk') : null;
      if (c) toggleSel(c.getAttribute('data-id'));
    }, true);
    g.addEventListener('touchstart', function (e) { if (selMode) e.stopPropagation(); }, true);
    g.addEventListener('touchend', function (e) { if (selMode) e.stopPropagation(); }, true);
  }

  /* ================= 失效自检 ================= */
  function deadMap() {
    var a = lsj(K.dead, []), m = {};
    if (Array.isArray(a)) a.forEach(function (u) {
      /* 历史上被误标的 http 目标不再显示，避免"中国人民银行打不开"这种错标一直挂着 */
      var s = String(u);
      if (/^https:\/\//i.test(s)) m[s] = 1;
    });
    return m;
  }
  function paintDead() {
    var m = deadMap(), all = bms(), cards = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], id = c.getAttribute('data-id'), b = null;
      for (var j = 0; j < all.length; j++) if (all[j].id === id) { b = all[j]; break; }
      var key = b ? keyOf(b.url) : '';
      var bad = !!(key && m[key]);
      c.classList.toggle('cdp-dead', bad);
      var tg = c.querySelector('.cdp-dead-tag');
      if (bad && !tg) {
        var s = mk('span', 'cdp-dead-tag');
        s.textContent = '没响应';
        c.appendChild(s);
      } else if (!bad && tg) tg.parentNode.removeChild(tg);
    }
  }
  var checking = false;
  async function checkAll() {
    if (checking) { tip('还在检查，稍等'); return; }
    var all = bms();
    if (!all.length) { tip('还没有收藏'); return; }
    checking = true;
    var btn = G('cdpCheck');
    var say = function (t) { var i = btn && btn.querySelector('i'); if (i) i.textContent = t; };
    if (btn) btn.classList.add('cd-busy');
    var dead = [], queue = all.slice(0), done = 0, skip = 0, unsure = 0;
    /* 探测原则（踩过的坑都在这）：
       1) http:// 的地址在 https 页面里会被浏览器按"混合内容"直接拦，
          探出来必然是失败 —— 中国人民银行那条就是这么被误标"打不开"的。
       2) 内网/PNA、跨域资源策略(CORP)、DNS 秒答失败，都会在几百毫秒内
          直接 reject，同样不代表网站挂了（github、stackoverflow 就是这种）。
       所以只把"整整等满 12 秒都没动静"算没响应（国内线路慢的站不会被误标），其余失败一律不下结论。 */
    async function worker() {
      while (queue.length) {
        var b = queue.shift();
        if (!b) continue;
        var u = String(b.url || '');
        var ok = false, ms = 0;
        if (!/^https:\/\//i.test(u)) {
          skip++; done++;
          say('正在检查 ' + done + ' / ' + all.length);
          continue;
        }
        var t0 = Date.now();
        try {
          await fetch(u, { mode: 'no-cors', cache: 'no-store', signal: abortAfter(12000) });
          ok = true;
        } catch (e) { ok = false; }
        ms = Date.now() - t0;
        done++;
        if (!ok && ms >= 11000) dead.push(keyOf(u));
        else if (!ok) unsure++;
        say('正在检查 ' + done + ' / ' + all.length);
      }
    }
    var ws = [];
    for (var i = 0; i < Math.min(3, all.length); i++) ws.push(worker());
    try { await Promise.all(ws); } catch (e) {}
    lss(K.dead, JSON.stringify(dead));
    checking = false;
    if (btn) { btn.classList.remove('cd-busy'); say('逐个探测收藏的网址还能不能打开'); }
    paintDead();
    var msg = dead.length
      ? ('检查完了：' + dead.length + ' 条 12 秒没响应，已标「没响应」')
      : '检查完了：全部有响应';
    if (skip) msg += '；' + skip + ' 条 http 网址浏览器不检测';
    if (unsure) msg += '；' + unsure + ' 条被浏览器限制，未判定';
    tip(msg);
  }

  /* ================= 汇率工具箱 ================= */
  function svgTrend(pts) {
    var W = 320, H = 96, P = 9;
    var vs = pts.map(function (p) { return p.v; });
    var min = Math.min.apply(null, vs), max = Math.max.apply(null, vs);
    var span = (max - min) || (Math.abs(max) * 0.004) || 0.0001;
    var step = (W - 2 * P) / ((pts.length - 1) || 1);
    var xy = pts.map(function (p, i) { return [P + i * step, P + (H - 2 * P) * (1 - (p.v - min) / span)]; });
    var d = xy.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    var up = pts[pts.length - 1].v >= pts[0].v;
    var c = col(up);
    var last = xy[xy.length - 1];
    var area = d + ' L' + last[0].toFixed(1) + ' ' + (H - P) + ' L' + P + ' ' + (H - P) + ' Z';
    return `<svg class='cdp-tr-svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>` +
      `<path d='${area}' fill='${c}' opacity='.12'></path>` +
      `<path d='${d}' fill='none' stroke='${c}' stroke-width='1.8' stroke-linejoin='round' stroke-linecap='round'></path>` +
      `<circle cx='${last[0].toFixed(1)}' cy='${last[1].toFixed(1)}' r='2.6' fill='${c}'></circle></svg>`;
  }
  async function loadTrend() {
    var box = G('cdpTrend');
    if (!box) return;
    var p = pair();
    if (FRANK.indexOf(p.from) < 0 || FRANK.indexOf(p.to) < 0) {
      box.innerHTML = `<div class='cdp-tr-h'><b>${esc(p.from)} / ${esc(p.to)}</b></div>` +
        `<div class='cdp-note'>这个币种没有公开的历史行情（欧洲央行参考汇率只覆盖主要货币），换 USD / EUR / GBP / JPY / HKD 这些看走势。</div>`;
      return;
    }
    box.innerHTML = `<div class='cdp-note'>正在取最近 30 天行情…</div>`;
    var url = 'https://api.frankfurter.dev/v1/' + ymd(ago(32)) + '..' + ymd(new Date()) +
      '?base=' + p.from + '&symbols=' + p.to;
    try {
      var r = await fetch(url, { cache: 'no-store', signal: abortAfter(12000) });
      if (!r.ok) throw new Error('http');
      var j = await r.json();
      var rates = j && j.rates;
      if (!rates) throw new Error('none');
      var ks = Object.keys(rates).sort(), pts = [];
      ks.forEach(function (k) {
        var v = rates[k] && rates[k][p.to];
        if (typeof v === 'number') pts.push({ d: k, v: v });
      });
      if (pts.length < 2) throw new Error('few');
      var f = pts[0], l = pts[pts.length - 1];
      var chg = f.v ? ((l.v - f.v) / f.v * 100) : 0;
      var up = chg >= 0;
      box.innerHTML = `<div class='cdp-tr-h'><b>1 ${esc(p.from)} = ${l.v.toFixed(4)} ${esc(p.to)}</b>` +
        `<span class='${up ? 'up' : 'down'}'>${up ? '+' : ''}${chg.toFixed(2)}% · ${pts.length} 天</span></div>` +
        svgTrend(pts) +
        `<div class='cdp-tr-f'><span>${esc(f.d)} · ${f.v.toFixed(4)}</span><span>${esc(l.d)} · ${l.v.toFixed(4)}</span></div>`;
    } catch (e) {
      box.innerHTML = `<div class='cdp-tr-h'><b>${esc(p.from)} / ${esc(p.to)}</b></div>` +
        `<div class='cdp-note'>历史行情没取到（网络或接口限流），过会儿点这个标签再试。</div>`;
    }
  }
  function alerts() { var a = lsj(K.alerts, []); return Array.isArray(a) ? a : []; }
  function renderAlerts() {
    var box = G('cdpAlertList');
    if (!box) return;
    var arr = alerts(), p = pair(), now = rateOf(p.from, p.to);
    if (!arr.length) {
      box.innerHTML = `<div class='cdp-note'>还没有提醒。填一个价格，到位就提示你（页面开着才检查）。</div>`;
      return;
    }
    box.innerHTML = arr.map(function (a, i) {
      return `<div class='cdp-al'><b>${esc(a.from)}/${esc(a.to)}</b>` +
        `<span>${a.op === '>=' ? '涨到 ≥ ' : '跌到 ≤ '}${a.val}${a.hit ? ' · 已触发' : ''}${a.on ? '' : '（已停）'}</span>` +
        `<button data-i='${i}'>移除</button></div>`;
    }).join('') + (now ? `<div class='cdp-note'>当前 1 ${esc(p.from)} = ${now.toFixed(4)} ${esc(p.to)}</div>` : '');
  }
  function addAlert() {
    var p = pair(), v = G('cdpAlertVal'), op = G('cdpAlertOp');
    var num = parseFloat(String((v && v.value) || '').replace(/[^\d.]/g, ''));
    if (!num || num <= 0) { tip('先填一个价格，比如 7.10'); return; }
    var arr = alerts();
    arr.push({ from: p.from, to: p.to, op: (op && op.value) || '<=', val: num, on: true, hit: 0 });
    lss(K.alerts, JSON.stringify(arr));
    if (v) v.value = '';
    renderAlerts();
    tip('已加提醒：' + p.from + '/' + p.to + ' ' + ((op && op.value) === '>=' ? '≥ ' : '≤ ') + num);
  }
  function flash() {
    var h = document.querySelector('.fx .hl-num') || document.querySelector('.fx');
    if (!h) return;
    h.classList.remove('cdp-flash');
    void h.offsetWidth;
    h.classList.add('cdp-flash');
    setTimeout(function () { h.classList.remove('cdp-flash'); }, 3000);
  }
  function evalAlerts() {
    var arr = alerts();
    if (!arr.length) return;
    var p = pair(), now = rateOf(p.from, p.to);
    if (!now) return;
    var dirty = false;
    arr.forEach(function (a) {
      if (!a.on || a.from !== p.from || a.to !== p.to) return;
      var hit = a.op === '>=' ? (now >= a.val) : (now <= a.val);
      if (!hit) return;
      a.on = false; a.hit = Date.now(); dirty = true;
      tip('⚠ ' + a.from + '/' + a.to + ' 已' + (a.op === '>=' ? '涨到 ' : '跌到 ') + a.val + '（现在 ' + now.toFixed(4) + '）');
      flash();
      try {
        var t0 = document.title.replace(/^⚠\s*/, '');
        document.title = '⚠ ' + t0;
        setTimeout(function () { document.title = document.title.replace(/^⚠\s*/, ''); }, 8000);
      } catch (e) {}
    });
    if (dirty) { lss(K.alerts, JSON.stringify(arr)); renderAlerts(); }
  }
  async function loadCmp() {
    var box = G('cdpCmp');
    if (!box) return;
    box.innerHTML = `<div class='cdp-note'>正在取最近 30 天行情…</div>`;
    var syms = WATCH.filter(function (c) { return FRANK.indexOf(c) >= 0 && c !== 'CNY'; }).join(',');
    var url = 'https://api.frankfurter.dev/v1/' + ymd(ago(32)) + '..' + ymd(new Date()) +
      '?base=CNY&symbols=' + syms;
    try {
      var r = await fetch(url, { cache: 'no-store', signal: abortAfter(12000) });
      if (!r.ok) throw new Error('http');
      var j = await r.json();
      var rates = j && j.rates;
      if (!rates) throw new Error('none');
      var ks = Object.keys(rates).sort();
      if (ks.length < 2) throw new Error('few');
      var a = rates[ks[0]], b = rates[ks[ks.length - 1]], rows = [];
      WATCH.forEach(function (c) {
        if (c === 'CNY' || !a || !b) return;
        if (typeof a[c] !== 'number' || typeof b[c] !== 'number') return;
        rows.push({ c: c, chg: a[c] ? ((b[c] - a[c]) / a[c] * 100) : 0 });
      });
      rows.sort(function (x, y) { return y.chg - x.chg; });
      var mx = 0;
      rows.forEach(function (t) { mx = Math.max(mx, Math.abs(t.chg)); });
      if (!mx) mx = 1;
      box.innerHTML = rows.map(function (t) {
        var up = t.chg >= 0;
        var w = Math.min(50, Math.abs(t.chg) / mx * 50);
        return `<div class='cdp-cmp-row'><em>${esc(t.c)}</em>` +
          `<div class='cdp-cmp-bar'><i style='left:${(up ? 50 : 50 - w).toFixed(1)}%;width:${w.toFixed(1)}%;` +
          `background:${col(up)}'></i></div>` +
          `<b class='${up ? 'up' : 'down'}'>${up ? '+' : ''}${t.chg.toFixed(2)}%</b></div>`;
      }).join('') +
        `<div class='cdp-note'>人民币对这 9 个币近 ${ks.length} 个交易日的变化。红色=该币相对人民币变贵，绿色=变便宜。</div>`;
    } catch (e) {
      box.innerHTML = `<div class='cdp-note'>行情没取到（网络或接口限流），过会儿点这个标签再试。</div>`;
    }
  }
  var loaded = { t: 0, c: 0 };
  function buildFx() {
    var card = document.querySelector('.card.fx') || document.querySelector('.fx');
    if (!card || G('cdpFxx')) return;
    var w = mk('div', 'cdp-fxx');
    w.id = 'cdpFxx';
    w.innerHTML = `<button class='cdp-fxx-t' id='cdpFxxT'><b>汇率工具</b>` +
      `<i>走势 · 提醒 · 对比</i><em id='cdpFxxEm'>展开</em></button>` +
      `<div class='cdp-fxx-b' id='cdpFxxB'>` +
      `<div class='cdp-tabs'><button data-p='trend' class='on'>30 天走势</button>` +
      `<button data-p='alert'>到价提醒</button><button data-p='cmp'>常看涨跌</button></div>` +
      `<div class='cdp-pane' id='cdpTrend' data-p='trend'><div class='cdp-note'>点开就取最近 30 天行情。</div></div>` +
      `<div class='cdp-pane' id='cdpAlert' data-p='alert' hidden>` +
      `<div class='cdp-inp'><select id='cdpAlertOp'>` +
      `<option value='<='>跌到 ≤（低于这个价提醒）</option>` +
      `<option value='>='>涨到 ≥（高于这个价提醒）</option></select></div>` +
      `<div class='cdp-inp'><input id='cdpAlertVal' type='text' inputmode='decimal' placeholder='目标价，例如 7.10'>` +
      `<button id='cdpAlertAdd'>加提醒</button></div><div id='cdpAlertList'></div></div>` +
      `<div class='cdp-pane' id='cdpCmp' data-p='cmp' hidden><div class='cdp-note'>点开就取最近 30 天行情。</div></div>` +
      `</div>`;
    card.appendChild(w);

    G('cdpFxxT').addEventListener('click', function (e) {
      e.stopPropagation();
      var on = w.classList.toggle('open');
      G('cdpFxxEm').textContent = on ? '收起' : '展开';
      if (!on) return;
      var act = w.querySelector('.cdp-tabs button.on');
      var p = act ? act.getAttribute('data-p') : 'trend';
      if (p === 'trend') { loaded.t = 1; loadTrend(); }
      if (p === 'cmp') { loaded.c = 1; loadCmp(); }
      if (p === 'alert') renderAlerts();
    });

    var tabs = w.querySelectorAll('.cdp-tabs button');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (e) {
        e.stopPropagation();
        var p = this.getAttribute('data-p');
        var all = w.querySelectorAll('.cdp-tabs button');
        for (var k = 0; k < all.length; k++) all[k].classList.toggle('on', all[k] === this);
        var panes = w.querySelectorAll('.cdp-pane');
        for (var m = 0; m < panes.length; m++) panes[m].hidden = panes[m].getAttribute('data-p') !== p;
        if (p === 'trend') { loaded.t = 1; loadTrend(); }
        if (p === 'cmp') { loaded.c = 1; loadCmp(); }
        if (p === 'alert') renderAlerts();
      });
    }
    G('cdpAlertAdd').addEventListener('click', function (e) { e.stopPropagation(); addAlert(); });
    G('cdpAlertList').addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'BUTTON') return;
      var arr = alerts();
      arr.splice(Number(t.getAttribute('data-i')), 1);
      lss(K.alerts, JSON.stringify(arr));
      renderAlerts();
    });

    var last = pair().from + '/' + pair().to;
    setInterval(function () {
      var p2 = pair(), now = p2.from + '/' + p2.to;
      if (now === last) return;
      last = now;
      loaded.t = 0; loaded.c = 0;
      if (!w.classList.contains('open')) return;
      var act = w.querySelector('.cdp-tabs button.on');
      var pp = act ? act.getAttribute('data-p') : 'trend';
      if (pp === 'trend') { loaded.t = 1; loadTrend(); }
      if (pp === 'cmp') { loaded.c = 1; loadCmp(); }
      if (pp === 'alert') renderAlerts();
    }, 1200);
  }

  /* ================= 面板按钮 ================= */
  function dockAct(id, ico, cls, title, sub) {
    var b = document.createElement('button');
    b.className = 'cd-act'; b.id = id;
    b.innerHTML = `<span class='ico ${cls}'>${ico}</span><span class='txt'><b>${title}</b><i>${sub}</i></span>`;
    b.addEventListener('click', function (e) { e.stopPropagation(); });
    return b;
  }
  function addDock() {
    var body = document.querySelector('#cdDockPanel .cd-dock-body');
    if (!body || G('cdpCheck')) return false;
    var chk = dockAct('cdpCheck', '🩺', 'info', '检查链接可用性', '逐个探测收藏的网址还能不能打开');
    chk.onclick = function () { checkAll(); };
    body.insertBefore(chk, body.firstChild);
    return true;
  }

  function boot() {
    style();
    try { buildMulti(); } catch (e) {}
    try { buildBar(); } catch (e) {}
    try { buildTagMask(); } catch (e) {}
    try { hookGrid(); } catch (e) {}
    try { paintDead(); } catch (e) {}
    try { buildFx(); } catch (e) {}

    var g = G('bmGrid');
    if (g && window.MutationObserver) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () {
          try { paintDead(); if (selMode) refresh(); } catch (e) {}
        }, 40);
      }).observe(g, { childList: true });
    }

    var n = 0;
    var iv = setInterval(function () {
      n++;
      try { if (addDock()) clearInterval(iv); } catch (e) {}
      if (n > 40) clearInterval(iv);
    }, 250);

    try { evalAlerts(); setInterval(evalAlerts, 5000); } catch (e) {}

    window.cdp2 = {
      check: checkAll, trend: loadTrend, cmp: loadCmp, alerts: alerts, evalAlerts: evalAlerts,
      sel: function () { return { mode: selMode, n: selCount() }; },
      version: 'plus-2'
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
