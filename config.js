window.CLOUD = {
  url: 'https://ojjianlwndmuwxkpxxmb.supabase.co',
  key: 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo',
  table: 'bookmarks'
};

/* 界面增强：口令弹窗 / 口令按钮 / 刷新 / 本机保存 / 同步状态 / 本机·云端角标 / 拖拽排序 / Ctrl+K
   备忘录在 memo.js，右下角工具面板在 panel.js */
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
    + '.bk .src.local{color:#8b98ae;border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.05)}'
    + '.bk .src.cloud{color:#7fe3ff;border-color:rgba(55,169,245,.34);background:rgba(55,169,245,.12)}'
    + '#bmGrid .bk[draggable="true"]{cursor:grab}'
    + '#bmGrid .bk.dragging{opacity:.42;transform:none!important;cursor:grabbing}';

  var pending = null;
  var forceLocal = false;
  var injected = false;
  var els = {};
  var syncState = { ts: 0, err: false };
  var decorating = false;
  var rafId = 0;
  var dragEl = null;

  function say(m){ if (typeof toast === 'function') toast(m); }

  function cloudEnabled(){
    return (typeof CLOUD_ON !== 'undefined') ? !!CLOUD_ON : !!(window.CLOUD && window.CLOUD.url && window.CLOUD.key);
  }

  function keyOfEl(card){
    var id = card && card.dataset ? card.dataset.id : '';
    if (typeof bookmarks !== 'undefined' && Array.isArray(bookmarks)){
      for (var i = 0; i < bookmarks.length; i++){
        if (bookmarks[i] && bookmarks[i].id === id){
          try { return typeof ukey === 'function' ? ukey(bookmarks[i].url) : id; } catch (e) { return id; }
        }
      }
    }
    return id;
  }

  function applyOrder(){
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.bk'));
    if (!cards.length) return;
    var idx = {};
    loadOrder().forEach(function (k, i) { idx[k] = i; });
    var sorted = cards.slice().sort(function (a, b) {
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
      c.draggable = true;
      var host = c.querySelector('.host');
      if (!host) continue;
      var src = host.querySelector('.src');
      if (src){
        if (src.textContent !== '云端') src.textContent = '云端';
        src.classList.remove('local');
        src.classList.add('cloud');
      } else if (on){
        var e = document.createElement('i');
        e.className = 'src local';
        e.textContent = '本机';
        host.appendChild(e);
      }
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
      for (var i = 0; i < bookmarks.length; i++) if (bookmarks[i] && bookmarks[i].src === 'cloud') cloud++;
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
    try { applyOrder(); addBadges(); updateSync(); } catch (e) {} finally { decorating = false; }
  }

  function schedule(){
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; decorate(); });
  }

  function enableDrag(){
    var grid = document.getElementById('bmGrid');
    if (!grid || grid.dataset.cdDrag) return;
    grid.dataset.cdDrag = '1';

    grid.addEventListener('dragstart', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.bk') : null;
      if (!c) return;
      dragEl = c;
      c.classList.add('dragging');
      try {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', c.dataset.id || '');
      } catch (err) {}
    });

    grid.addEventListener('dragover', function (e) {
      if (!dragEl) return;
      e.preventDefault();
      var c = e.target && e.target.closest ? e.target.closest('.bk') : null;
      if (!c || c === dragEl) return;
      var r = c.getBoundingClientRect();
      var after = (e.clientY - r.top) > r.height / 2;
      if (after) c.parentNode.insertBefore(dragEl, c.nextSibling);
      else c.parentNode.insertBefore(dragEl, c);
    });

    grid.addEventListener('drop', function (e) { if (dragEl) e.preventDefault(); });

    grid.addEventListener('dragend', function () {
      if (!dragEl) return;
      dragEl.classList.remove('dragging');
      dragEl = null;
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.bk'));
      var vis = cards.map(keyOfEl);
      var rest = loadOrder().filter(function (k) { return vis.indexOf(k) < 0; });
      saveOrder(vis.concat(rest));
      say('排序已保存');
    });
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
      setTimeout(function () {
        var fav = false;
        try { fav = (typeof FAVS !== 'undefined' && FAVS && FAVS.has) ? FAVS.has(k) : false; } catch (err) {}
        var o = loadOrder().filter(function (x) { return x !== k; });
        if (fav) o.unshift(k); else o.push(k);
        saveOrder(o);
        decorate();
      }, 30);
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

  function watchGrid(){
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    enableDrag();
    bindStar();
    new MutationObserver(function () { schedule(); }).observe(grid, { childList: true });
    decorate();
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
      setTimeout(function () { forceLocal = false; }, 600);
    });
    injected = true;
    return true;
  }

  function buildUI(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'cdPassMask';
    mask.innerHTML = ''
      + '<div class="modal">'
      +   '<h3 id="cdPassTitle">口令</h3>'
      +   '<div class="sub" id="cdPassSub">输入口令后可新增、修改、删除共享收藏</div>'
      +   '<div class="field"><label>口令</label>'
      +     '<input id="cdPassInput" type="password" placeholder="请输入口令" spellcheck="false" autocomplete="off">'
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
    mask.addEventListener('click', function (e) { if (e.target === mask) close(null); });
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
    });

    bindKeys();
    watchGrid();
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

  async function refreshList(btn){
    if (typeof cloudPull !== 'function' || typeof renderBm !== 'function'){ say('云端未启用'); return; }
    btn.classList.add('cd-spin');
    try{
      var n = await cloudPull();
      renderBm();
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

  function markSync(r){
    syncState.ts = Date.now();
    syncState.err = !(r && r.ok);
    updateSync();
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

    ['memo.js', 'panel.js'].forEach(function (f) {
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
      if (url.indexOf(base) !== 0) return rawFetch(input, init);

      var m = ((init && init.method) || 'GET').toUpperCase();
      var saving = (m === 'POST' || m === 'PATCH');
      var writable = (saving || m === 'DELETE');

      if (saving && forceLocal){
        forceLocal = false;
        softToast('未保存云端 · 仅存在这台设备');
        return fakeLocalResponse();
      }

      var r;
      try {
        r = await rawFetch(input, withToken(init));
      } catch (err) {
        markSync(null);
        throw err;
      }
      markSync(r);
      if (!writable || (r.status !== 401 && r.status !== 403)) return r;

      if (isMuted()) return r;

      var v = await askPass();
      if (v === 'local'){
        softToast(m === 'DELETE' ? '未保存云端 · 刷新后这条还会回来' : '未保存云端 · 仅存在这台设备');
        return r;
      }
      if (v == null || !String(v).trim()) return r;

      var r2;
      try {
        r2 = await rawFetch(input, withToken(init));
      } catch (err2) {
        markSync(null);
        throw err2;
      }
      markSync(r2);
      return r2;
    };
  });
})();
