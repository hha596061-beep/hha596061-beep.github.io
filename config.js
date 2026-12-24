window.CLOUD = {
  url: 'https://ojjianlwndmuwxkpxxmb.supabase.co',
  key: 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo',
  table: 'bookmarks'
};

/* 界面增强：口令弹窗 / 口令按钮 / 刷新 / 本机保存 / 同步状态 / 本机·云端角标 / 拖拽排序 / Ctrl+K
   备忘录在 memo.js，右下角工具面板在 panel.js，对方当地时间的在 time.js */
(function () {
  var PASS_KEY = 'currency-desk.pass.v1';
  var MUTE_KEY = 'currency-desk.pass.mute.v1';
  var ORDER_KEY = 'currency-desk.order.v1';

  function lsGet(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }

  function getPass(){ return lsGet(PASS_KEY); }
  function setPass(v){ lsSet(PASS_KEY, v); }
  function isMuted(){ return lsGet(MUTE_KEY) === '1'; }
  function setMuted(on){ lsSet(MUTE_KEY, on ? '1' : '0'); }

  function loadOrder(){
    try { var a = JSON.parse(lsGet(ORDER_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveOrder(a){ lsSet(ORDER_KEY, JSON.stringify(a)); }

  var COARSE = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);

  /* 「打开」换成真正的链接：手机端由浏览器原生跳转，不再依赖 window.open（会被当弹窗拦掉） */
  function toLink(card){
    var b = bmById(card && card.dataset ? card.dataset.id : '');
    if (!b || !b.url) return;
    var btn = card.querySelector('.act.open');
    if (!btn || btn.tagName === 'A') return;
    var href = safeUrl(b.url);
    if (!href) return;
    var a = document.createElement('a');
    a.className = btn.className;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.draggable = false;
    a.title = '在新标签打开';
    a.innerHTML = btn.innerHTML;
    btn.parentNode.replaceChild(a, btn);
  }

  var CSS = ''
    + '.cd-spin svg{animation:cdsp .9s linear}'
    + '@keyframes cdsp{to{transform:rotate(360deg)}}'
    + '.cd-chk{display:flex;align-items:center;gap:9px;margin-top:12px;cursor:pointer;user-select:none;font-size:11.5px;color:#9aa7bd}'
    + '.cd-chk input{width:15px;height:15px;accent-color:#3ddc97;cursor:pointer;flex:none;margin:0}'
    + '.field input[type=password]{letter-spacing:.18em}'
    + '#mLocal{border-color:rgba(61,220,151,.42);color:#8ef0c4}'
    + '#mLocal:hover{border-color:rgba(61,220,151,.75);color:#baffdd}'
    + '#cdSync{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;color:#67748c;'
    +   'letter-spacing:.03em;font-variant-numeric:tabular-nums;padding:3px 9px;border-radius:999px;'
    +   'border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);white-space:nowrap;cursor:default}'
    + '#cdSync::before{content:"";width:5px;height:5px;border-radius:50%;background:#3ddc97;flex:none;box-shadow:0 0 6px rgba(61,220,151,.8)}'
    + '#cdSync.err{color:#ff9aa5;border-color:rgba(255,107,122,.34);background:rgba(255,107,122,.08)}'
    + '#cdSync.err::before{background:#ff6b7a;box-shadow:0 0 6px rgba(255,107,122,.9)}'
    + '.host .src.cloud{color:#7fe3ff;border-color:rgba(55,169,245,.4);background:rgba(55,169,245,.14);font-weight:600}'
    + '.host .src.local{color:#c8d3e4;border-color:rgba(255,255,255,.2);background:rgba(255,255,255,.08);font-weight:600}'
    + '#bmGrid .bk[draggable="true"]{cursor:grab}'
    + '#bmGrid .bk.dragging{opacity:.45;cursor:grabbing}'
    + '#bmGrid.cd-dragging .bk{transition:none!important}'
    + '#bmGrid.cd-dragging .bk:hover{transform:none!important;border-color:rgba(255,255,255,.09)!important;background:rgba(255,255,255,.045)!important;box-shadow:none!important}'
    + '#bmGrid.cd-dragging .bk.dragging{outline:1px dashed rgba(55,169,245,.6);outline-offset:-3px}'
    + '.grid .act.open{text-decoration:none}'
    + '.grid .act.open:active{background:rgba(61,220,151,.3)}'
    + '@media (hover:none),(pointer:coarse){'
    +   '.grid .bk:hover{transform:none!important;border-color:rgba(255,255,255,.09)!important;box-shadow:none!important;'
    +     'background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015))!important}'
    +   '.grid .bk.pinned:hover{border-color:rgba(255,207,92,.26)!important;background:linear-gradient(180deg,rgba(255,207,92,.07),rgba(255,255,255,.018))!important}'
    +   '.act,.bk,.chip,.tag,.btn,.btn-ico,.btn-add,.key,.pick,.icon-btn,a{touch-action:manipulation}'
    +   '.act{width:34px;height:34px;border-radius:9px}'
    +   '.act.open{height:34px;padding:0 13px;font-size:11px}'
    +   '.act.star,.act.del{-webkit-touch-callout:none}'
    +   '.bk-note{cursor:pointer}'
    +   'html,body{touch-action:manipulation;-webkit-text-size-adjust:100%}'
    +   '#bmGrid .bk,#bmGrid .bk *{transition:none!important}'
    +   '#bmGrid .bk{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}'
    +   '.act:hover,.btn:hover,.chip:hover,.tag:hover,.bk-note:hover,.btn-ico:hover,.btn-add:hover,.icon-btn:hover,.key:hover,.pick:hover{transform:none!important;box-shadow:none!important}'
    +   '.grid .bk:active{transform:none!important}'
    +   '.grid .act.open{display:inline-flex;align-items:center;justify-content:center}'
    + '}'
    + '@media (max-width:700px){'
    +   '.fx{padding:14px 14px 12px}'
    +   '.fx .headline{padding-right:52px}'
    +   '.fx .swap{width:44px;height:44px}'
    +   '.fx .headline .swap:hover{transform:none}'
    +   '.fx .icon-btn{width:40px;height:40px;border-radius:12px}'
    +   '.fx .rows{gap:10px}'
    +   '.fx .row{height:56px;border-radius:15px;padding:0 6px 0 14px;gap:6px;overflow:hidden}'
    +   '.fx .row input{font-size:16px}'
    +   '.fx .pick{height:100%;min-height:44px;padding:0 10px 0 14px;gap:8px;border-radius:0 10px 10px 0}'
    +   '.fx .pick .nm{font-size:15px}'
    +   '.fx .pick .cd{font-size:11px}'
    +   '.fx .pick .cv{transform:none;font-size:10px}'
    +   '.fx .hl-num{font-size:34px}'
    +   '.fx .hl-num{font-size:clamp(30px,8.6vw,40px)}'
    +   '.fx .watch-h{font-size:11px;margin-bottom:8px}'
    +   '.fx .watch-grid{grid-template-columns:repeat(3,1fr);gap:8px}'
    +   '.fx .chip{min-height:54px;padding:8px 10px;border-radius:12px}'
    +   '.fx .chip b{font-size:11px}'
    +   '.fx .chip span{font-size:14.5px}'
    +   '.fx .meta{font-size:11px}'
    +   'body .dd{width:min(320px,calc(100vw - 20px))!important;max-width:calc(100vw - 20px);max-height:min(56vh,400px)}'
    +   'body .dd-item{min-height:46px;padding:11px 10px;border-radius:10px}'
    +   'body .dd-item .c{font-size:12px;width:38px}'
    +   'body .dd-item .n{font-size:13.5px}'
    +   'body .dd-item .r{font-size:11.5px}'
    +   'body .dd-search{padding:10px}'
    +   'body .dd-search input{font-size:16px;padding:9px 11px}'
    +   '.search{height:40px;min-width:0;flex:1 1 auto;padding:0 12px}'
    +   '.search input{font-size:16px;line-height:38px;height:38px}'
    +   '.bm-head{flex-wrap:wrap;gap:8px}'
    +   '.bm-head .search{order:5;width:100%;flex:1 0 100%;margin-left:0}'
    + '}'
    + '.search{cursor:text}'
    + '.search input{min-height:30px}'
    /* 老内核不认 inset 简写，补一份四边定位，避免弹窗遮罩塌成 0 尺寸 */
    + '.mask{top:0;right:0;bottom:0;left:0}'
    + '#bmGrid.cd-dragging{touch-action:none}'
    + '#bmGrid .bk.dragging{border-color:rgba(55,169,245,.75)!important;'
    +   'box-shadow:0 16px 36px rgba(0,0,0,.5),0 0 0 1px rgba(55,169,245,.5) inset!important}'
    + '.fx .chip{position:relative}'
    + '.fx .chip.on{border-color:rgba(61,220,151,.72)!important;background:rgba(61,220,151,.16)!important;'
    +   'box-shadow:inset 0 0 0 1px rgba(61,220,151,.45)!important}'
    + '.fx .chip.on b{color:#8ef0c4!important}'
    + '.fx .chip.on span{color:#f2fffb!important}'
    + '.fx .chip.on::after{content:"";position:absolute;top:7px;right:8px;width:5px;height:5px;border-radius:50%;'
    +   'background:#3ddc97;box-shadow:0 0 7px rgba(61,220,151,.9)}';

  var pending = null;
  var forceLocal = false;
  var injected = false;
  var els = {};
  var syncState = { ts: 0, err: false };
  var cloudSet = null;
  var decorating = false;
  var rafId = 0;
  var dragEl = null;
  var dragging = false;
  var downOnBtn = false;
  var rafDrag = 0;
  var lastEv = null;
  var localGuardAt = 0;

  function say(m){ if (typeof toast === 'function') toast(m); }

  function cloudEnabled(){
    return (typeof CLOUD_ON !== 'undefined') ? !!CLOUD_ON : !!(window.CLOUD && window.CLOUD.url && window.CLOUD.key);
  }

  function keyOfUrl(u){
    try { return typeof ukey === 'function' ? ukey(u) : String(u || ''); } catch (e) { return String(u || ''); }
  }

  function bmById(id){
    if (typeof bookmarks === 'undefined' || !Array.isArray(bookmarks)) return null;
    for (var i = 0; i < bookmarks.length; i++) if (bookmarks[i] && bookmarks[i].id === id) return bookmarks[i];
    return null;
  }

  function keyOfEl(card){
    var b = bmById(card && card.dataset ? card.dataset.id : '');
    if (b) return keyOfUrl(b.url);
    return card && card.dataset ? (card.dataset.id || '') : '';
  }

  /* 依据云端真实数据判断某条收藏是否在云端 */
  function isCloudBm(b){
    if (!b || !b.url) return false;
    if (cloudSet) return !!cloudSet[keyOfUrl(b.url)];
    return b.src === 'cloud';
  }

  async function loadCloudSet(){
    if (!cloudEnabled()) return;
    try{
      if (typeof cloudBase !== 'function' || typeof cloudHead !== 'function') return;
      var r = await fetch(cloudBase() + '?select=url', { headers: cloudHead(), cache: 'no-store' });
      if (!r.ok) return;
      var rows = await r.json();
      var s = {};
      (rows || []).forEach(function (x) { if (x && x.url) s[keyOfUrl(x.url)] = 1; });
      cloudSet = s;
      repairSrc();
      decorate();
    } catch (e) {}
  }

  /* 云端已经没有、但本地还标着 cloud 的条目，退回本机 */
  function repairSrc(){
    if (!cloudSet || typeof bookmarks === 'undefined' || !Array.isArray(bookmarks)) return;
    var changed = false;
    bookmarks.forEach(function (b) {
      if (!b || !b.url) return;
      if (b.src === 'cloud' && !cloudSet[keyOfUrl(b.url)]){
        delete b.src;
        delete b.cid;
        changed = true;
      }
    });
    if (changed){
      try { if (typeof saveBm === 'function') saveBm(); if (typeof renderBm === 'function') renderBm(); } catch (e) {}
    }
  }

  function applyOrder(){
    if (dragging) return;
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.bk'));
    if (!cards.length) return;
    var idx = {};
    loadOrder().forEach(function (k, i) { idx[k] = i; });
    var sorted = cards.slice().sort(function (a, b) {
      /* 星标（pinned）永远排前面，这一步不依赖任何异步读取，手机上最稳 */
      var pa = a.classList.contains('pinned') ? 0 : 1;
      var pb = b.classList.contains('pinned') ? 0 : 1;
      if (pa !== pb) return pa - pb;
      var ka = keyOfEl(a), kb = keyOfEl(b);
      var ua = idx[ka] === undefined, ub = idx[kb] === undefined;
      if (ua && ub) return cards.indexOf(a) - cards.indexOf(b);
      if (ua) return -1;
      if (ub) return 1;
      if (idx[ka] !== idx[kb]) return idx[ka] - idx[kb];
      return cards.indexOf(a) - cards.indexOf(b);
    });
    if (cards.map(keyOfEl).join('\u0001') === sorted.map(keyOfEl).join('\u0001')) return;
    var frag = document.createDocumentFragment();
    sorted.forEach(function (c) { frag.appendChild(c); });
    grid.appendChild(frag);
  }

  function addBadges(){
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    var on = cloudEnabled();
    var cards = grid.querySelectorAll('.bk');
    for (var i = 0; i < cards.length; i++){
      var c = cards[i];
      c.draggable = !COARSE;
      try { toLink(c); } catch (e0) {}
      var host = c.querySelector('.host');
      if (!host) continue;
      var tag = host.querySelector('.src');
      if (!on){ if (tag) tag.remove(); continue; }
      if (!tag){
        tag = document.createElement('i');
        tag.className = 'src';
        host.appendChild(tag);
      }
      var b = bmById(c.dataset.id);
      var cloud = b ? isCloudBm(b) : false;
      var want = cloud ? '云端' : '本机';
      if (tag.textContent !== want) tag.textContent = want;
      var cls = 'src ' + (cloud ? 'cloud' : 'local');
      if (tag.className !== cls) tag.className = cls;
    }
  }

  function pad2(n){ return String(n).padStart(2, '0'); }
  function hhmm(ts){ var d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  function updateSync(){
    var chip = document.getElementById('cdSync');
    if (!chip) return;
    var total = 0, cloud = 0;
    if (typeof bookmarks !== 'undefined' && Array.isArray(bookmarks)){
      total = bookmarks.length;
      for (var i = 0; i < bookmarks.length; i++) if (bookmarks[i] && isCloudBm(bookmarks[i])) cloud++;
    }
    var local = total - cloud;
    if (!cloudEnabled()){
      chip.classList.remove('err');
      chip.textContent = '仅本机 · ' + total + ' 条';
      chip.title = '未启用云端，全部收藏只存在这台设备';
      return;
    }
    chip.classList.toggle('err', !!syncState.err);
    var t = syncState.ts ? (' · ' + hhmm(syncState.ts) + (syncState.err ? ' 失败' : ' 已同步')) : '';
    chip.textContent = '云端 ' + cloud + ' · 本机 ' + local + t;
    chip.title = syncState.err
      ? '上次云端操作失败：检查网络或口令'
      : '云端 ' + cloud + ' 条、只在本机 ' + local + ' 条';
  }

  function decorate(){
    if (decorating) return;
    decorating = true;
    try { try { applyOrder(); } catch (e1) {} try { addBadges(); } catch (e2) {} try { updateSync(); } catch (e3) {} }
    finally { decorating = false; }
  }

  function schedule(){
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; decorate(); });
  }

  function moveGhost(e){
    if (!dragEl || !e) return;
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    var c = e.target && e.target.closest ? e.target.closest('.bk') : null;
    if (!c || c === dragEl) return;
    var r = c.getBoundingClientRect();
    var after = (e.clientY - r.top) > r.height / 2;
    var ref = after ? c.nextElementSibling : c;
    if (ref === dragEl) return;
    if (after && dragEl.nextElementSibling === c) return;
    if (!after && dragEl.previousElementSibling === c) return;
    c.parentNode.insertBefore(dragEl, ref);
  }

  function enableDrag(){
    var grid = document.getElementById('bmGrid');
    if (!grid || grid.dataset.cdDrag) return;
    grid.dataset.cdDrag = '1';

    grid.addEventListener('mousedown', function (e) {
      downOnBtn = !!(e.target && e.target.closest && e.target.closest('button, a'));
    });

    grid.addEventListener('dragstart', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.bk') : null;
      if (!c){ return; }
      if (downOnBtn){ e.preventDefault(); return; }
      dragEl = c;
      dragging = true;
      grid.classList.add('cd-dragging');
      c.classList.add('dragging');
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', c.dataset.id || '');
      } catch (err) {}
    });

    grid.addEventListener('dragover', function (e) {
      if (!dragEl) return;
      e.preventDefault();
      lastEv = e;
      if (rafDrag) return;
      rafDrag = requestAnimationFrame(function () { rafDrag = 0; moveGhost(lastEv); });
    });

    grid.addEventListener('drop', function (e) { if (dragEl) e.preventDefault(); });

    grid.addEventListener('dragend', function () { endDrag(); });
  }

  /* 桌面的结束动作，手机长按拖拽也复用它 */
  function endDrag(){
    var grid = document.getElementById('bmGrid');
    if (!dragEl || !grid) { dragging = false; return; }
    dragEl.classList.remove('dragging');
    dragEl = null;
    dragging = false;
    grid.classList.remove('cd-dragging');
    lastEv = null;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.bk'));
    var vis = cards.map(keyOfEl);
    var rest = loadOrder().filter(function (k) { return vis.indexOf(k) < 0; });
    saveOrder(vis.concat(rest));
    decorate();
    say('排序已保存');
  }

  function bindStar(){
    var grid = document.getElementById('bmGrid');
    if (!grid || grid.dataset.cdStar) return;
    grid.dataset.cdStar = '1';
    grid.addEventListener('click', function (e) {
      var act = e.target && e.target.closest ? e.target.closest('[data-act="fav"]') : null;
      if (!act) return;
      var card = act.closest('.bk');
      if (!card) return;
      var k = keyOfEl(card);
      /* 点完星标后按「卡片现在是否置顶」重排，比读 FAVS 更可靠；
         手机 WebView 的 click 可能比桌面晚，补一次延迟复查 */
      function apply(){
        var cs = Array.prototype.slice.call(grid.querySelectorAll('.bk'));
        var t = null;
        for (var i = 0; i < cs.length; i++) if (keyOfEl(cs[i]) === k) t = cs[i];
        if (!t) return;
        var pinned = t.classList.contains('pinned');
        var o = loadOrder().filter(function (x) { return x !== k; });
        if (pinned) o.unshift(k); else o.push(k);
        saveOrder(o);
        decorate();
      }
      setTimeout(apply, 40);
      setTimeout(apply, 380);
    });
  }

  function bindKeys(){
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')){
        var s = document.getElementById('bmSearch');
        if (!s) return;
        e.preventDefault();
        e.stopPropagation();
        s.focus();
        s.select();
        return;
      }
      if (e.key === 'Escape'){
        var a = document.activeElement;
        if (a && a.id === 'bmSearch'){
          a.value = '';
          a.dispatchEvent(new Event('input', { bubbles: true }));
          a.blur();
        }
      }
    }, true);
  }

  /* ---------- 打开网址：WebView / 安卓全兼容 ---------- */
  var SAME_TAB = /MicroMessenger|;\s*wv\)|Doubao|aweme|BytedanceWebview|FBAN|Instagram|baiduboxapp/i
    .test(navigator.userAgent || '');

  function safeUrl(u){
    var s = String(u == null ? '' : u).trim();
    if (!s) return '';
    s = s.split(/\s+/)[0];
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
    try {
      var o = new URL(s);
      if (o.protocol !== 'http:' && o.protocol !== 'https:') return '';
      return o.href;
    } catch (e) { return ''; }
  }

  function openNative(u){
    var url = safeUrl(u);
    if (!url) { say('这条网址格式不对，编辑一下再打开'); return false; }
    if (SAME_TAB) {
      try { location.assign(url); return true; } catch (e) {}
    }
    var w = null;
    try { w = window.open(url, '_blank'); } catch (e) {}
    if (w) { try { w.opener = null; } catch (e) {} return true; }
    try { location.assign(url); return true; } catch (e) {}
    say('打开被拦截了，可长按复制链接');
    return false;
  }

  /* 触屏：轻点卡片即打开；长按 0.5 秒进入拖拽排序。
     只用 touch 事件，不依赖 PointerEvent —— 微信内置、各家手机自带浏览器都一样能用 */
  var suppressTapUntil = 0;
  function bindTap(){
    var grid = document.getElementById('bmGrid');
    if (!grid || grid.dataset.cdTap) return;
    grid.dataset.cdTap = '1';
    var st = { id: null, el: null, sx: 0, sy: 0, t0: 0, moved: false, hold: 0 };

    function card(e){
      var t = e.target;
      if (!t || !t.closest) return null;
      if (t.closest('button, a, [data-act], input, textarea, select')) return null;
      return t.closest('.bk');
    }

    grid.addEventListener('touchstart', function (e) {
      clearTimeout(st.hold);
      if (e.touches.length !== 1) { st.id = null; st.el = null; return; }
      var c = card(e);
      if (!c) { st.id = null; st.el = null; return; }
      var tp = e.touches[0];
      st.id = c.dataset.id;
      st.el = c;
      st.sx = tp.clientX;
      st.sy = tp.clientY;
      st.t0 = Date.now();
      st.moved = false;
      st.hold = setTimeout(function () {
        if (!st.el || st.moved || dragEl) return;
        dragEl = st.el;
        dragging = true;
        grid.classList.add('cd-dragging');
        dragEl.classList.add('dragging');
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (err) {}
        try {
          if (!sessionStorage.getItem('currency-desk.dragtip')) {
            sessionStorage.setItem('currency-desk.dragtip', '1');
            say('已抓起：上下拖动换位置，松手保存');
          }
        } catch (err) {}
      }, 500);
    }, { passive: true });

    grid.addEventListener('touchmove', function (e) {
      if (!st.id) return;
      var tp = e.touches[0];
      if (!st.moved && (Math.abs(tp.clientX - st.sx) > 10 || Math.abs(tp.clientY - st.sy) > 10)) {
        st.moved = true;
        clearTimeout(st.hold);
      }
      if (!dragging || !dragEl) return;
      if (e.cancelable) e.preventDefault();
      var under = document.elementFromPoint(tp.clientX, tp.clientY);
      if (under) moveGhost({ target: under, clientY: tp.clientY });
    }, { passive: false });

    grid.addEventListener('touchend', function (e) {
      clearTimeout(st.hold);
      var id = st.id;
      var moved = st.moved;
      var held = Date.now() - st.t0;
      st.id = null;
      st.el = null;
      if (dragging) {
        endDrag();
        suppressTapUntil = Date.now() + 500;
        return;
      }
      if (!id || moved || held > 700) return;
      if (Date.now() < suppressTapUntil) return;
      var b = bmById(id);
      if (!b || !b.url) return;
      openNative(b.url);
    }, { passive: true });

    grid.addEventListener('touchcancel', function () {
      clearTimeout(st.hold);
      st.id = null;
      st.el = null;
      if (dragging) {
        endDrag();
        suppressTapUntil = Date.now() + 500;
      }
    }, { passive: true });
  }

  function watchGrid(){
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    enableDrag();
    bindStar();
    bindTap();
    new MutationObserver(function () { schedule(); }).observe(grid, { childList: true });
    decorate();
    setTimeout(decorate, 600);
    setTimeout(decorate, 1800);
  }

  function addLocalBtn(foot, save){
    if (!foot || !save || document.getElementById('mLocal')) return false;
    var b = document.createElement('button');
    b.className = 'btn';
    b.id = 'mLocal';
    b.type = 'button';
    b.textContent = '本机保存';
    b.title = '只存这台设备，不写入云端';
    foot.insertBefore(b, save);
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      forceLocal = true;
      save.click();
      setTimeout(function () { forceLocal = false; }, 800);
    });
    injected = true;
    return true;
  }

  /* 常看货币：把当前正在换算的那个币种标出来 */
  function markChips(){
    var g = document.getElementById('watchGrid');
    if (!g) return;
    var cur = '';
    try { if (typeof fx !== 'undefined' && fx) cur = fx.from || ''; } catch (e) {}
    var cs = g.querySelectorAll('.chip');
    for (var i = 0; i < cs.length; i++) cs[i].classList.toggle('on', !!cur && cs[i].dataset.code === cur);
  }

  function watchChips(){
    var g = document.getElementById('watchGrid');
    if (!g || g.dataset.cdOn) return;
    g.dataset.cdOn = '1';
    try { new MutationObserver(function () { markChips(); }).observe(g, { childList: true }); } catch (e) {}
    g.addEventListener('click', function () { setTimeout(markChips, 0); }, true);
    markChips();
  }

  function buildUI(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    /* ——— 手机端点按：防止币种下拉自动弹键盘、金额框误触 ——— */
    var COARSE_TAP = (function () {
      try {
        return window.matchMedia('(pointer:coarse)').matches ||
          /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      } catch (e) { return false; }
    })();
    var ddOpenedAt = 0;
    ['pickFrom', 'pickTo'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { ddOpenedAt = Date.now(); }, true);
    });
    var ddEl = document.getElementById('dd');
    if (ddEl) {
      ddEl.addEventListener('focusin', function (e) {
        var t = e.target;
        if (!COARSE_TAP || !t || t.id !== 'ddSearch') return;
        if (Date.now() - ddOpenedAt < 600) { try { t.blur(); } catch (err) {} }
      }, true);
    }
    ['amtFrom', 'amtTo'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.setAttribute('inputmode', 'decimal');
      el.setAttribute('enterkeyhint', 'done');
      el.setAttribute('autocomplete', 'off');
      el.setAttribute('autocorrect', 'off');
      el.setAttribute('autocapitalize', 'off');
    });
    if (COARSE_TAP) {
      document.addEventListener('pointerdown', function (e) {
        var a = document.activeElement;
        if (!a || (a.id !== 'amtFrom' && a.id !== 'amtTo')) return;
        if (e.target === a) return;
        try { a.blur(); } catch (err) {}
      }, true);
    }

    /* 弹层打开瞬间禁止程序化聚焦（否则安卓上键盘先弹再收＝闪一下） */
    var lastPopAt = 0;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#pickFrom') || t.closest('#pickTo') || t.closest('.cdt-pick')) lastPopAt = Date.now();
    }, true);
    try {
      var rawFocus = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function () {
        try {
          if (COARSE_TAP && (this.id === 'ddSearch' || this.id === 'cdCityQ') && Date.now() - lastPopAt < 900) return;
        } catch (e) {}
        return rawFocus.apply(this, arguments);
      };
    } catch (e) {}

    var mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'cdPassMask';
    mask.innerHTML = ''
      + '<div class="modal">'
      +   '<h3 id="cdPassTitle">口令</h3>'
      +   '<div class="sub" id="cdPassSub">输入口令后可新增、修改、删除共享收藏</div>'
      +   '<div class="field"><label>口令</label>'
      +     '<input id="cdPassInput" type="text" class="pw-mask" placeholder="请输入口令" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" inputmode="text" enterkeyhint="done">'
      +   '</div>'
      +   '<label class="cd-chk"><input type="checkbox" id="cdPassMute"><span>下次不再提醒</span></label>'
      +   '<div class="modal-foot">'
      +     '<button class="btn" id="cdPassCancel">取消</button>'
      +     '<button class="btn" id="cdPassLocal">本机保存</button>'
      +     '<button class="btn primary" id="cdPassOk">保存</button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(mask);

    var exp = document.getElementById('btnExport');
    var head = exp && exp.parentNode;
    if (head){
      var passBtn = document.createElement('button');
      passBtn.className = 'btn-ico';
      passBtn.id = 'cdPassBtn';
      passBtn.title = '设置口令';
      passBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3"/><path d="M17 6l2.5 2.5"/><path d="M14.5 8.5L17 11"/></svg>';

      var refBtn = document.createElement('button');
      refBtn.className = 'btn-ico';
      refBtn.id = 'cdRefBtn';
      refBtn.title = '刷新收藏列表';
      refBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>';

      head.insertBefore(refBtn, exp);
      head.insertBefore(passBtn, refBtn);

      passBtn.onclick = function () { open({ mode: 'set' }); };
      refBtn.onclick = function () { refreshList(refBtn); };
    }

    var cnt = document.getElementById('bmCount');
    if (cnt && cnt.parentNode && !document.getElementById('cdSync')){
      var chip = document.createElement('span');
      chip.id = 'cdSync';
      chip.textContent = '同步状态';
      cnt.parentNode.appendChild(chip);
    }

    var modal = document.querySelector('#mask .modal');
    var save = document.getElementById('mSave');
    var foot = modal && modal.querySelector('.modal-foot');
    addLocalBtn(foot, save);
    if (!injected) watchModal();

    els.mask = mask;
    els.title = document.getElementById('cdPassTitle');
    els.sub = document.getElementById('cdPassSub');
    els.input = document.getElementById('cdPassInput');
    els.mute = document.getElementById('cdPassMute');
    els.ok = document.getElementById('cdPassOk');
    els.cancel = document.getElementById('cdPassCancel');
    els.local = document.getElementById('cdPassLocal');

    els.ok.onclick = function () { submit(); };
    els.cancel.onclick = function () { close(null); };
    els.local.onclick = function () { close('local'); };
    els.mute.addEventListener('change', function () { setMuted(!!els.mute.checked); });
    mask.addEventListener('click', function (e) { if (e.target === mask) close(null); });
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
    });

    /* 「本机保存」后页面自己会提示“云端发布失败（检查网络）”，改成“未保存云端” */
    try {
      if (typeof window.toast === 'function' && !window.__cdToast){
        window.__cdToast = 1;
        var rawToast = window.toast;
        window.toast = function (msg) {
          var s = String(msg == null ? '' : msg);
          if (localGuardAt && Date.now() - localGuardAt < 8000 &&
              /云端发布失败|云端删除失败|云端同步失败|发布失败|删除失败/.test(s)){
            s = s.indexOf('删除') >= 0
              ? '未保存云端 · 刷新后这条还会回来'
              : '未保存云端 · 仅存在这台设备';
          }
          return rawToast.call(this, s);
        };
      }
    } catch (e) {}

    /* 手机上点搜索框的图标或空白处也能聚焦，不必瞄准那一行细输入框 */
    (function () {
      var box = document.querySelector('.bm-head .search');
      var inp = document.getElementById('bmSearch');
      if (!box || !inp) return;
      box.addEventListener('click', function (e) {
        if (e.target === inp) return;
        e.preventDefault();
        try { inp.focus(); } catch (err) {}
      });
    })();

    bindKeys();
    watchGrid();
    watchChips();
    loadCloudSet();

    try {
      if (COARSE && !sessionStorage.getItem('currency-desk.tapv')) {
        sessionStorage.setItem('currency-desk.tapv', '5');
        setTimeout(function () { say('手机端点按与长按排序已就绪'); }, 1200);
      }
    } catch (e) {}
  }

  function watchModal(){
    if (injected) return;
    var obs = new MutationObserver(function () {
      var modal = document.querySelector('#mask .modal');
      var foot = modal && modal.querySelector('.modal-foot');
      var save = document.getElementById('mSave');
      if (addLocalBtn(foot, save)) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 15000);
  }

  function open(opt){
    opt = opt || {};
    els.title.textContent = opt.mode === 'ask' ? '需要口令' : '设置口令';
    els.sub.textContent = opt.mode === 'ask'
      ? '输入口令可写入云端；只想留在这台设备就点「本机保存」'
      : '口令只保存在这台设备的浏览器里';
    els.input.value = getPass();
    els.mute.checked = isMuted();
    els.local.style.display = opt.mode === 'ask' ? '' : 'none';
    els.mask.classList.add('show');
    setTimeout(function () { els.input.focus(); }, 60);
  }

  function close(v){
    els.mask.classList.remove('show');
    if (pending) { var p = pending; pending = null; p(v); }
  }

  function submit(){
    var v = els.input.value.trim();
    if (!v) { els.input.focus(); return; }
    setPass(v);
    setMuted(!!els.mute.checked);
    els.mask.classList.remove('show');
    if (pending) { var p = pending; pending = null; p(v); }
    say('口令已保存');
  }

  function askPass(){
    if (pending) { pending(null); pending = null; }
    open({ mode: 'ask' });
    return new Promise(function (res) { pending = res; });
  }

  window.cdAskPass = askPass;
  window.cdIsCloud = isCloudBm;
  window.cdOpen = function (u) { return openNative(u); };
  window.cdSafeUrl = safeUrl;
  try { window.openUrl = function (u) { return openNative(u); }; } catch (e) {}
  try { document.documentElement.setAttribute('data-cdv', 'v4-touch'); } catch (e) {}

  async function refreshList(btn){
    if (typeof cloudPull !== 'function' || typeof renderBm !== 'function'){ say('云端未启用'); return; }
    btn.classList.add('cd-spin');
    try{
      var n = await cloudPull();
      await loadCloudSet();
      renderBm();
      decorate();
      say('已刷新，' + n + ' 条云端收藏');
    } catch (e){
      say('刷新失败，请检查网络后重试');
    } finally {
      btn.classList.remove('cd-spin');
    }
  }

  function softToast(msg){
    setTimeout(function () { say(msg); }, 2300);
  }

  var setTimer = 0;
  function markSync(r, m){
    syncState.ts = Date.now();
    syncState.err = !(r && r.ok);
    updateSync();
    if (r && r.ok && (m === 'POST' || m === 'PATCH' || m === 'DELETE')){
      clearTimeout(setTimer);
      setTimer = setTimeout(loadCloudSet, 1200);
    }
  }

  function fakeLocalResponse(){
    try {
      return new Response('{"message":"local-only"}', { status: 403, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      return Promise.reject(new Error('local-only'));
    }
  }

  window.addEventListener('DOMContentLoaded', function () {
    buildUI();

    ['memo.js', 'panel.js', 'time.js'].forEach(function (f) {
      var s = document.createElement('script');
      s.src = f;
      s.async = false;
      document.head.appendChild(s);
    });

    var base = (window.CLOUD.url || '').replace(/\/+$/, '') + '/rest/v1/';
    var rawFetch = window.fetch.bind(window);

    var withToken = function (init) {
      var o = {};
      for (var k in (init || {})) o[k] = init[k];
      var h = new Headers((init && init.headers) || {});
      h.set('x-owner-token', getPass());
      o.headers = h;
      return o;
    };

    window.fetch = async function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';

      /* 旧域名 api.frankfurter.app 会 302 到 .dev 并丢掉 CORS 头，这里直接改写 */
      if (typeof input === 'string' && input.indexOf('api.frankfurter.app') >= 0){
        url = input.replace('api.frankfurter.app/latest?from=', 'api.frankfurter.dev/v1/latest?base=')
                   .replace('api.frankfurter.app/latest?to=', 'api.frankfurter.dev/v1/latest?symbols=');
        input = url;
      }
      /* 汇率主源国内偶尔卡住：给个上限，超时立刻转备源 */
      if (/open\.er-api\.com/.test(url) && init && !init.signal &&
          typeof AbortSignal !== 'undefined' && AbortSignal.timeout){
        try { init = Object.assign({}, init, { signal: AbortSignal.timeout(8000) }); } catch (e) {}
      }

      if (url.indexOf(base) !== 0) return rawFetch(input, init);

      var m = ((init && init.method) || 'GET').toUpperCase();
      var saving = (m === 'POST' || m === 'PATCH');
      var writable = (saving || m === 'DELETE');

      if (saving && forceLocal){
        forceLocal = false;
        localGuardAt = Date.now();
        return fakeLocalResponse();
      }

      var r;
      try {
        r = await rawFetch(input, withToken(init));
      } catch (err) {
        markSync(null, m);
        throw err;
      }
      markSync(r, m);
      if (!writable || (r.status !== 401 && r.status !== 403)) return r;

      if (isMuted()) return r;

      var v = await askPass();
      if (v === 'local'){
        localGuardAt = Date.now();
        return r;
      }
      if (v == null || !String(v).trim()) return r;

      var r2;
      try {
        r2 = await rawFetch(input, withToken(init));
      } catch (err2) {
        markSync(null, m);
        throw err2;
      }
      markSync(r2, m);
      return r2;
    };
  });
})();
