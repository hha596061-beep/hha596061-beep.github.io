/* 分条备忘录：本机 localStorage 为准，登录后随账号同步到云端；支持置顶与关键词筛选 */
(function () {
  var NOTE_KEY = 'currency-desk.notes.v1';
  var OLD_MEMO = 'currency-desk.memo.v1';
  var BAK_KEY = 'currency-desk.notes.bak.v1';

  function loadNotes(){
    var arr = [];
    try { arr = JSON.parse(localStorage.getItem(NOTE_KEY) || '[]') || []; } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    if (!arr.length) {
      var old = '';
      try { old = localStorage.getItem(OLD_MEMO) || ''; } catch (e) { old = ''; }
      if (old.trim()) arr = [{ id: 'n' + Date.now(), text: old, created: Date.now() }];
    }
    return arr.filter(function (n) { return n && n.text; }).map(function (n) {
      if (typeof n.pin !== 'boolean') n.pin = false;
      return n;
    });
  }
  var cloudState = 'off';          /* off 未动过 / pending 上传中 / ok 已上云 / fail 只在本机 */
  function loggedIn(){
    try {
      var s = JSON.parse(localStorage.getItem('currency-desk.auth.v1') || 'null');
      return !!(s && s.access_token);
    } catch (e) { return false; }
  }
  function syncCloud(){
    if (!window.cdSync || !window.cdSync.syncNow) return;
    cloudState = 'pending';
    paintState();
    window.cdSync.syncNow().then(function (ok) {
      cloudState = ok ? 'ok' : 'fail';
      paintState();
    }).catch(function () { cloudState = 'fail'; paintState(); });
  }
  function saveNotes(arr){
    var ok = false;
    try {
      /* 写之前把上一版留一份，被误清空时能一键找回 */
      var cur = localStorage.getItem(NOTE_KEY) || '';
      if (cur) {
        var old = JSON.parse(cur);
        if (Array.isArray(old) && old.length) {
          localStorage.setItem(BAK_KEY, JSON.stringify({ at: Date.now(), list: old }));
        }
      }
    } catch (e) {}
    try { localStorage.setItem(NOTE_KEY, JSON.stringify(arr)); ok = true; } catch (e) { ok = false; }
    /* 登录状态：写完立刻推云端，不等定时扫描；推不动就留个标记，联网后自动补 */
    if (ok && loggedIn()) syncCloud();
    return ok;
  }

  function readBak(){
    try {
      var o = JSON.parse(localStorage.getItem(BAK_KEY) || 'null');
      if (o && Array.isArray(o.list) && o.list.length) return o;
    } catch (e) {}
    return null;
  }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function say(msg){ if (typeof toast === 'function') toast(msg); }

  var CSS = ''
    + '#cdMemoMask .modal{width:min(560px,100%)}'
    + '.cd-add{display:flex;gap:8px;align-items:stretch;margin-bottom:10px}'
    + '.cd-add textarea{flex:1;min-height:56px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:11px;padding:9px 11px;color:#eaf0fb;font-family:inherit;font-size:12.5px;line-height:1.6;outline:0;resize:vertical;transition:.16s}'
    + '.cd-add textarea:focus{border-color:rgba(55,169,245,.55);background:rgba(55,169,245,.08);box-shadow:0 0 0 3px rgba(55,169,245,.1)}'
    + '.cd-add .btn{width:76px;flex:none;height:auto;align-self:stretch}'
    + '.cd-filter{position:relative;margin-bottom:10px}'
    + '.cd-filter input{width:100%;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,.09);'
    +   'background:rgba(255,255,255,.04);color:#eaf0fb;font-family:inherit;font-size:12px;padding:0 11px;outline:0;transition:.16s}'
    + '.cd-filter input:focus{border-color:rgba(55,169,245,.5);background:rgba(55,169,245,.07)}'
    + '.cd-filter input::placeholder{color:#67748c}'
    + '.cd-list{max-height:286px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding-right:3px}'
    + '.cd-note{border:1px solid rgba(255,255,255,.09);border-radius:12px;background:rgba(255,255,255,.04);padding:9px 10px 8px;display:flex;flex-direction:column;gap:5px;transition:.16s}'
    + '.cd-note:hover{border-color:rgba(255,255,255,.16);background:rgba(255,255,255,.06)}'
    + '.cd-note.pin{border-color:rgba(255,209,102,.34);background:rgba(255,209,102,.06)}'
    + '.cd-note-top{display:flex;align-items:flex-start;gap:8px}'
    + '.cd-note-txt{flex:1;min-width:0;font-size:12.5px;line-height:1.65;color:#eaf0fb;white-space:pre-wrap;word-break:break-word;cursor:text}'
    + '.cd-note-txt:hover{color:#fff}'
    + '.cd-note-bar{display:flex;align-items:center;gap:6px}'
    + '.cd-note-time{font-size:10px;color:#67748c;letter-spacing:.03em;flex:1}'
    + '.cd-note-btn{width:22px;height:22px;border-radius:7px;border:1px solid transparent;background:rgba(255,255,255,.05);color:#9aa7bd;display:grid;place-items:center;cursor:pointer;font-size:12px;font-family:inherit;line-height:1;transition:.15s;flex:none}'
    + '.cd-note-btn:hover{background:rgba(255,255,255,.13);color:#fff}'
    + '.cd-note-btn.pin.on{color:#ffd166;background:rgba(255,209,102,.16)}'
    + '.cd-note-btn.del:hover{background:rgba(255,107,122,.2);color:#ffc4ca}'
    + '.cd-note-btn.del.confirm{width:auto;padding:0 7px;font-size:9.5px;background:rgba(255,107,122,.24);color:#ffc4ca}'
    + '.cd-note-edit{width:100%;min-height:64px;background:rgba(4,9,18,.6);border:1px solid rgba(55,169,245,.5);border-radius:9px;padding:7px 9px;color:#eaf0fb;font-family:inherit;font-size:12.5px;line-height:1.65;outline:0;resize:vertical}'
    + '.cd-empty{font-size:11.5px;color:#67748c;text-align:center;padding:22px 0;line-height:1.8}'
    + '#cdMemoState{font-size:10.5px;color:#67748c;letter-spacing:.04em;margin-top:10px}'
    + '#cdMemoState.ok{color:#3ddc97}'
    + '#cdMemoRestore{display:none;margin-top:8px;background:none;border:0;padding:0;font-family:inherit;'
    +   'font-size:11.5px;color:#3ddc97;text-decoration:underline;cursor:pointer}'
    + '#cdMemoRestore.on{display:inline-block}';

  var els = {};
  var notes = [];
  var pendingDel = null;
  var query = '';

  function fmtTime(ts){
    var d = new Date(ts || Date.now());
    var p = function (n) { return String(n).padStart(2, '0'); };
    var t = new Date();
    var same = d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
    return same
      ? ('今天 ' + p(d.getHours()) + ':' + p(d.getMinutes()))
      : ((d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes()));
  }

  function sorted(){
    return notes.slice().sort(function (a, b) {
      if (!!a.pin !== !!b.pin) return a.pin ? -1 : 1;
      return (b.created || 0) - (a.created || 0);
    });
  }

  function visible(){
    var q = query.trim().toLowerCase();
    var arr = sorted();
    if (!q) return arr;
    return arr.filter(function (n) { return String(n.text || '').toLowerCase().indexOf(q) >= 0; });
  }

  function cloudTag(){
    try {
      var s = JSON.parse(localStorage.getItem('currency-desk.auth.v1') || 'null');
      if (s && s.access_token) return ' · 已连云端';
    } catch (e) {}
    return ' · 只在本机';
  }

  function paintState(){
    if (!els.state) return;
    els.state.classList.remove('ok');
    var pinned = notes.filter(function (n) { return n.pin; }).length;
    var base = query.trim()
      ? ('筛出 ' + visible().length + ' / ' + notes.length + ' 条')
      : ('共 ' + notes.length + ' 条' + (pinned ? (' · 置顶 ' + pinned) : ''));
    var tag;
    if (cloudState === 'pending') tag = ' · 正在上传云端…';
    else if (cloudState === 'ok') { tag = ' · 已存云端'; els.state.classList.add('ok'); }
    else if (cloudState === 'fail') tag = ' · 本机已存，联网后自动补传';
    else tag = cloudTag();
    els.state.textContent = base + tag;
    if (els.restore) {
      var bak = readBak();
      els.restore.classList.toggle('on', !!(bak && !notes.length));
      if (bak && !notes.length) els.restore.textContent = '恢复上次的 ' + bak.list.length + ' 条备忘';
    }
  }

  function render(){
    if (!els.list) return;
    var list = visible();
    if (!notes.length) {
      els.list.innerHTML = '<div class="cd-empty">还没有备忘<br>在上面写一条，点「添加」</div>';
    } else if (!list.length) {
      els.list.innerHTML = '<div class="cd-empty">没有匹配「' + esc(query.trim()) + '」的备忘</div>';
    } else {
      els.list.innerHTML = list.map(function (n) {
        return '<div class="cd-note' + (n.pin ? ' pin' : '') + '" data-id="' + n.id + '">'
          + '<div class="cd-note-top"><div class="cd-note-txt" data-act="edit">' + esc(n.text) + '</div></div>'
          + '<div class="cd-note-bar">'
          +   '<span class="cd-note-time">' + (n.pin ? '📌 ' : '') + fmtTime(n.created) + '</span>'
          +   '<button class="cd-note-btn pin' + (n.pin ? ' on' : '') + '" data-act="pin" title="' + (n.pin ? '取消置顶' : '置顶') + '">★</button>'
          +   '<button class="cd-note-btn" data-act="edit" title="编辑">✎</button>'
          +   '<button class="cd-note-btn del" data-act="del" title="删除">✕</button>'
          + '</div></div>';
      }).join('');
    }
    paintState();
  }

  function add(){
    var t = els.input.value.trim();
    if (!t) { els.input.focus(); return; }
    notes.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), text: t, created: Date.now(), pin: false });
    if (!saveNotes(notes)) say('浏览器存储不可用');
    els.input.value = '';
    pendingDel = null;
    render();
    say(loggedIn() ? '已保存，正在上传云端' : '已保存到本机');
  }

  function togglePin(id){
    var n = notes.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    n.pin = !n.pin;
    saveNotes(notes);
    render();
    say(n.pin ? '已置顶' : '已取消置顶');
  }

  function startEdit(id){
    var n = notes.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    var card = els.list.querySelector('.cd-note[data-id="' + id + '"]');
    if (!card) return;
    var txt = card.querySelector('.cd-note-txt');
    if (!txt) return;
    var ta = document.createElement('textarea');
    ta.className = 'cd-note-edit';
    ta.value = n.text;
    txt.replaceWith(ta);
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    var done = false;
    function finish(keep){
      if (done) return;
      done = true;
      var v = ta.value.trim();
      if (keep && v) { n.text = v; saveNotes(notes); }
      render();
    }
    ta.addEventListener('blur', function () { finish(true); });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finish(true); }
    });
  }

  function del(id){
    if (pendingDel !== id) {
      pendingDel = id;
      render();
      var btn = els.list.querySelector('.cd-note[data-id="' + id + '"] .cd-note-btn.del');
      if (btn) { btn.classList.add('confirm'); btn.textContent = '确认删除'; }
      clearTimeout(del._t);
      del._t = setTimeout(function () { pendingDel = null; render(); }, 3200);
      return;
    }
    pendingDel = null;
    notes = notes.filter(function (x) { return x.id !== id; });
    saveNotes(notes);
    render();
  }

  function open(){
    notes = loadNotes();
    pendingDel = null;
    query = '';
    els.search.value = '';
    els.input.value = '';
    els.mask.classList.add('show');
    render();
    setTimeout(function () { els.input.focus(); }, 60);
    /* 打开就对准云端：先补传本机改动，再把云端最新拉下来 */
    if (loggedIn()) syncCloud();
  }
  function close(){ els.mask.classList.remove('show'); }

  /* 供外部（同步拉取 / 手机多页面切换）刷新列表：必须重新读库，否则拿到的是旧数组 */
  try {
    window.cdMemoRefresh = function () {
      notes = loadNotes();
      render();
    };
    /* 切到备忘页时用：重读 + 顺带对准云端 */
    window.cdMemoSync = function () {
      notes = loadNotes();
      render();
      if (loggedIn()) syncCloud();
    };
  } catch (e) {}

  function build(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'cdMemoMask';
    mask.innerHTML = ''
      + '<div class="modal">'
      +   '<h3>备忘录</h3>'
      +   '<div class="sub">登录后随账号同步到其他设备；没登录就只存在这台设备</div>'
      +   '<div class="cd-add">'
      +     '<textarea id="cdNoteInput" placeholder="写点什么…（Ctrl + Enter 添加）" spellcheck="false"></textarea>'
      +     '<button class="btn primary" id="cdNoteAdd">添加</button>'
      +   '</div>'
      +   '<div class="cd-filter"><input id="cdNoteSearch" type="text" placeholder="筛选备忘…" spellcheck="false"></div>'
      +   '<div class="cd-list" id="cdNoteList"></div>'
      +   '<div id="cdMemoState">共 0 条 · 只在本机</div>'
      +   '<button id="cdMemoRestore" type="button">恢复上次备份</button>'
      +   '<div class="modal-foot"><button class="btn" id="cdMemoDone">关闭</button></div>'
      + '</div>';
    /* 手机端多页面：直接把备忘录嵌进「备忘」页，不再用全屏遮罩 */
    var memoHost = document.getElementById('cdMemoHost');
    if (memoHost){
      mask.className = 'cd-memo-inline';
      memoHost.appendChild(mask);
    } else {
      document.body.appendChild(mask);
    }

    els.mask = mask;
    els.input = document.getElementById('cdNoteInput');
    els.list = document.getElementById('cdNoteList');
    els.state = document.getElementById('cdMemoState');
    els.search = document.getElementById('cdNoteSearch');
    els.restore = document.getElementById('cdMemoRestore');

    els.restore.onclick = function () {
      var bak = readBak();
      if (!bak) return;
      notes = bak.list.slice();
      if (!saveNotes(notes)) say('浏览器存储不可用');
      render();
      say('已恢复 ' + notes.length + ' 条备忘');
    };

    document.getElementById('cdNoteAdd').onclick = add;
    document.getElementById('cdMemoDone').onclick = close;
    if (memoHost){
      var doneBtn = document.getElementById('cdMemoDone');
      if (doneBtn) doneBtn.style.display = 'none';
      notes = loadNotes();
      render();
      if (loggedIn()) syncCloud();
    }
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); }
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    els.search.addEventListener('input', function () { query = els.search.value; render(); });
    els.search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); els.search.value = ''; query = ''; render(); els.search.blur(); }
    });
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    els.list.addEventListener('click', function (e) {
      var card = e.target.closest('.cd-note');
      if (!card) return;
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'pin') togglePin(card.dataset.id);
      if (btn.dataset.act === 'edit') startEdit(card.dataset.id);
      if (btn.dataset.act === 'del') del(card.dataset.id);
    });

    var exp = document.getElementById('btnExport');
    var head = exp && exp.parentNode;
    if (!head) return;

    var btn = document.createElement('button');
    btn.className = 'btn-ico';
    btn.id = 'cdMemoBtn';
    btn.title = '备忘录（登录后随账号同步）';
    btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 10h7"/><path d="M8 14h7"/><path d="M8 18h4"/></svg>';
    btn.onclick = open;
    head.insertBefore(btn, exp);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
