/* 右下角可折叠工具浮层：推本机到云端 / 备份数据 / 恢复备份 / 清除本地网址 */
(function () {
  var REMOVED_KEY = 'currency-desk.removed-shared.v1';
  var BM_KEY = 'currency-desk.bookmarks.v2';
  var TAG_KEY = 'currency-desk.tags.v1';
  var FAV_KEY = 'currency-desk.favs.v1';
  var NOTE_KEY = 'currency-desk.notes.v1';
  var MEMO_KEY = 'currency-desk.memo.v1';
  var ORDER_KEY = 'currency-desk.order.v1';

  var CSS = ''
    + '.cd-dock{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none}'
    + '.cd-dock-fab{width:46px;height:46px;border-radius:15px;border:1px solid rgba(255,255,255,.16);'
    +   'background:linear-gradient(160deg,rgba(55,169,245,.26),rgba(61,220,151,.2));color:#cfe8ff;'
    +   'display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);'
    +   'box-shadow:0 16px 34px -16px rgba(0,0,0,.9);transition:.2s;pointer-events:auto}'
    + '.cd-dock-fab:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.3)}'
    + '.cd-dock.open .cd-dock-fab{background:linear-gradient(160deg,#3ddc97,#25b9d8);color:#04121a;border-color:transparent}'
    + '.cd-dock-panel{width:312px;border-radius:18px;border:1px solid rgba(255,255,255,.16);'
    +   'background:linear-gradient(180deg,#131c2e,#0d1524);box-shadow:0 30px 70px -24px #000;overflow:hidden;'
    +   'opacity:0;transform:translateY(10px) scale(.98);pointer-events:none;visibility:hidden;transition:.2s;max-height:min(74vh,560px);overflow-y:auto}'
    + '.cd-dock.open .cd-dock-panel{opacity:1;transform:none;pointer-events:auto;visibility:visible}'
    + '@media (max-width:600px){'
    +   '.cd-dock{right:12px;bottom:12px}'
    +   '.cd-dock-panel{width:min(312px,calc(100vw - 24px));max-height:min(62vh,460px)}'
    +   '.cd-dock-fab{width:44px;height:44px;border-radius:14px}'
    + '}'
    + '.cd-dock-head{display:flex;align-items:center;justify-content:space-between;padding:13px 14px 9px;border-bottom:1px solid rgba(255,255,255,.07)}'
    + '.cd-dock-head h4{font-size:12.5px;font-weight:600;letter-spacing:.14em;color:#9aa7bd}'
    + '.cd-dock-head span{font-size:10.5px;color:#67748c;cursor:pointer;letter-spacing:.04em}'
    + '.cd-dock-head span:hover{color:#cfe8ff}'
    + '.cd-dock-body{padding:10px;display:flex;flex-direction:column;gap:8px}'
    + '.cd-act{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:10px 11px;'
    +   'border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.04);'
    +   'color:#eaf0fb;font-family:inherit;cursor:pointer;transition:.16s}'
    + '.cd-act:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.18)}'
    + '.cd-act .ico{width:26px;height:26px;border-radius:8px;flex:none;display:grid;place-items:center;'
    +   'background:rgba(255,107,122,.14);color:#ffb3bc;font-size:13px}'
    + '.cd-act .ico.info{background:rgba(55,169,245,.16);color:#9bd6ff}'
    + '.cd-act .ico.ok{background:rgba(61,220,151,.16);color:#8ef0c4}'
    + '.cd-act .ico.warn{background:rgba(255,209,102,.16);color:#ffd98a}'
    + '.cd-act .txt{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}'
    + '.cd-act .txt b{font-size:12.5px;font-weight:600}'
    + '.cd-act .txt i{font-style:normal;font-size:10.5px;color:#8b98ae;line-height:1.5}'
    + '.cd-act.danger{background:rgba(255,107,122,.14);border-color:rgba(255,107,122,.42)}'
    + '.cd-act.danger .txt b{color:#ffc4ca}'
    + '.cd-act.cd-busy{opacity:.65;pointer-events:none}'
    + '.cd-foot{padding:0 14px 12px;font-size:10px;color:#5b677c;letter-spacing:.02em;line-height:1.6}'
    + '#cdRestoreMask .modal{width:min(430px,100%)}'
    + '#cdRestoreMask .modal-foot .btn{font-size:12px}';

  var els = {};
  var armed = false;
  var armTimer = null;
  var pendingRestore = null;

  function say(m){ if (typeof toast === 'function') toast(m); }

  function locals(){
    if (typeof bookmarks === 'undefined' || !Array.isArray(bookmarks)) return [];
    return bookmarks.filter(function (b) { return b && b.src !== 'cloud'; });
  }

  function keyOf(u){
    try { return typeof ukey === 'function' ? ukey(u) : String(u); } catch (e) { return String(u); }
  }

  function readArr(k){
    try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function writeJson(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function refreshCount(){
    if (els.sub) {
      var n = locals().length;
      els.sub.textContent = n
        ? ('把 ' + n + ' 条只在本机的收藏发布到云端')
        : '当前没有待上传的本地网址';
    }
    if (els.bakSub) {
      var total = 0;
      try { total = (typeof bookmarks !== 'undefined' && bookmarks.length) ? bookmarks.length : readArr(BM_KEY).length; } catch (e) { total = 0; }
      els.bakSub.textContent = '导出全部收藏、标签、备忘为 JSON（' + total + ' 条收藏）';
    }
    if (els.btn) els.btn.classList.toggle('danger', armed);
  }

  function disarm(){
    armed = false;
    clearTimeout(armTimer);
    if (els.title) els.title.textContent = '清除本地网址';
    if (els.btn) els.btn.classList.remove('danger');
    refreshCount();
  }

  /* ---------- 推本机到云端 ---------- */
  async function cloudUrlSet(){
    try{
      if (typeof cloudBase !== 'function' || typeof cloudHead !== 'function') return null;
      var r = await fetch(cloudBase() + '?select=url', { headers: cloudHead(), cache: 'no-store' });
      if (!r.ok) return null;
      var rows = await r.json();
      var s = {};
      (rows || []).forEach(function (x) { if (x && x.url) s[keyOf(x.url)] = 1; });
      return s;
    } catch (e){ return null; }
  }

  async function pushLocal(){
    var list = locals();
    if (!list.length){ say('没有待上传的本机网址'); return; }
    if (typeof cloudAdd !== 'function'){ say('云端未启用'); return; }
    if (typeof window.cdSignedIn === 'function' && !window.cdSignedIn()){
      say('还没登录，登录后这些收藏会自动上云');
      if (window.cdAuth && window.cdAuth.open) window.cdAuth.open();
      return;
    }

    var old = els.pushTitle.textContent;
    els.push.classList.add('cd-busy');
    els.pushTitle.textContent = '正在检查云端…';

    var have = await cloudUrlSet();
    var queue = have ? list.filter(function (b) { return !have[keyOf(b.url)]; }) : list;
    var skip = list.length - queue.length;

    if (!queue.length){
      els.pushTitle.textContent = old;
      els.push.classList.remove('cd-busy');
      refreshCount();
      say('这些网址云端已经有了，无需重复上传');
      return;
    }

    var ok = 0, fail = 0, aborted = false, lastErr = '';
    for (var i = 0; i < queue.length; i++){
      /* 票据中途被清（续期失败）就立刻停下，别把剩下的都刷成"失败" */
      if (typeof window.cdSignedIn === 'function' && !window.cdSignedIn()){ aborted = true; break; }
      els.pushTitle.textContent = '正在上传 ' + (i + 1) + ' / ' + queue.length + '…';
      var b = queue[i];
      try{
        var row = await cloudAdd(b);
        b.id = row.id;
        b.cid = row.cid;
        b.src = 'cloud';
        b.created = row.created;
        ok++;
      } catch (e){
        fail++;
        var msg = String((e && e.message) || '');
        lastErr = msg;
        /* 只有 401 才是"登录失效"；403 是云端按规则拒绝写入，
           续期救不了，也不能因此把用户踢下线 */
        if (/\b401\b/.test(msg)){ aborted = true; break; }
        if (typeof window.cdSignedIn === 'function' && !window.cdSignedIn()){ aborted = true; break; }
      }
    }

    els.pushTitle.textContent = old;
    els.push.classList.remove('cd-busy');
    if (typeof saveBm === 'function') saveBm();
    if (typeof renderBm === 'function') renderBm();
    refreshCount();

    if (aborted){
      if (/\b401\b/.test(lastErr)){
        say('登录已过期，已停止上传 · 重新登录后再点一次「推本机到云端」');
        if (window.cdAuth && window.cdAuth.open) { try { window.cdAuth.open(); } catch (e) {} }
      } else {
        say('云端拒绝这次写入：' + String(lastErr).replace(/^add\s*/, '').slice(0, 70));
      }
    }
    else if (fail) say('已上传 ' + ok + ' 条，' + fail + ' 条失败');
    else say('已上传 ' + ok + ' 条到云端' + (skip ? ('，跳过 ' + skip + ' 条已存在') : ''));
  }

  /* ---------- 备份 / 恢复 ---------- */
  function stamp(){
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function backup(){
    var keys = [BM_KEY, TAG_KEY, FAV_KEY, NOTE_KEY, MEMO_KEY, ORDER_KEY];
    var data = { app: 'currency-desk', version: 1, exported: new Date().toISOString(), store: {} };
    keys.forEach(function (k) {
      var raw = null;
      try { raw = localStorage.getItem(k); } catch (e) {}
      if (raw == null) return;
      try { data.store[k] = JSON.parse(raw); } catch (e) { data.store[k] = raw; }
    });
    var count = Array.isArray(data.store[BM_KEY]) ? data.store[BM_KEY].length : 0;
    var text = JSON.stringify(data, null, 2);
    try{
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '工作站备份-' + stamp() + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2500);
      say('备份已下载 · ' + count + ' 条收藏');
    } catch (e){
      say('下载失败，已改为复制到剪贴板');
      try { navigator.clipboard.writeText(text); } catch (e2) {}
    }
  }

  function openRestoreModal(d){
    pendingRestore = d;
    var st = d.store || {};
    var bm = Array.isArray(st[BM_KEY]) ? st[BM_KEY].length : 0;
    var nt = Array.isArray(st[NOTE_KEY]) ? st[NOTE_KEY].length : 0;
    var when = '';
    try { when = new Date(d.exported).toLocaleString('zh-CN'); } catch (e) { when = ''; }
    els.rsSub.textContent = (when ? (when + ' 的备份') : '备份文件') + '\n收藏 ' + bm + ' 条 · 备忘 ' + nt + ' 条\n\n合并：只补充现在没有的条目；覆盖：用备份替换当前本机数据。恢复后页面会自动刷新。';
    els.rsSub.style.whiteSpace = 'pre-line';
    els.rsMask.classList.add('show');
  }

  function applyRestore(mode){
    var d = pendingRestore;
    if (!d) return;
    var st = d.store || {};
    if (mode === 'replace'){
      [BM_KEY, TAG_KEY, FAV_KEY, NOTE_KEY, MEMO_KEY, ORDER_KEY].forEach(function (k) {
        if (st[k] === undefined) return;
        try { localStorage.setItem(k, typeof st[k] === 'string' ? st[k] : JSON.stringify(st[k])); } catch (e) {}
      });
      say('已用备份覆盖本机数据');
    } else {
      var inBm = Array.isArray(st[BM_KEY]) ? st[BM_KEY] : [];
      var curBm = readArr(BM_KEY);
      var have = {};
      curBm.forEach(function (b) { if (b && b.url) have[keyOf(b.url)] = 1; });
      var added = 0;
      inBm.forEach(function (b) {
        if (!b || !b.url) return;
        var k = keyOf(b.url);
        if (have[k]) return;
        have[k] = 1;
        delete b.cid;
        delete b.src;
        curBm.push(b);
        added++;
      });
      writeJson(BM_KEY, curBm);

      var inNt = Array.isArray(st[NOTE_KEY]) ? st[NOTE_KEY] : [];
      var curNt = readArr(NOTE_KEY);
      var haveN = {};
      curNt.forEach(function (n) { if (n && n.text) haveN[n.text] = 1; });
      inNt.forEach(function (n) {
        if (!n || !n.text || haveN[n.text]) return;
        haveN[n.text] = 1;
        curNt.push(n);
      });
      writeJson(NOTE_KEY, curNt);

      var curF = readArr(FAV_KEY);
      var inF = Array.isArray(st[FAV_KEY]) ? st[FAV_KEY] : [];
      var setF = {};
      curF.forEach(function (x) { setF[x] = 1; });
      inF.forEach(function (x) { if (!setF[x]) { setF[x] = 1; curF.push(x); } });
      writeJson(FAV_KEY, curF);

      var curO = readArr(ORDER_KEY);
      var inO = Array.isArray(st[ORDER_KEY]) ? st[ORDER_KEY] : [];
      inO.forEach(function (x) { if (curO.indexOf(x) < 0) curO.push(x); });
      writeJson(ORDER_KEY, curO);

      var curT = readArr(TAG_KEY);
      var inT = Array.isArray(st[TAG_KEY]) ? st[TAG_KEY] : [];
      inT.forEach(function (t) {
        if (!t || !t.k) return;
        if (!curT.some(function (x) { return x.k === t.k; })) curT.push(t);
      });
      writeJson(TAG_KEY, curT);

      say('已合并备份 · 新增 ' + added + ' 条收藏');
    }
    els.rsMask.classList.remove('show');
    pendingRestore = null;
    setTimeout(function () { location.reload(); }, 1100);
  }

  function toggle(force){
    var open = typeof force === 'boolean' ? force : !els.dock.classList.contains('open');
    els.dock.classList.toggle('open', open);
    if (open) { disarm(); refreshCount(); }
  }

  function build(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var dock = document.createElement('div');
    dock.className = 'cd-dock';
    dock.id = 'cdDock';
    dock.innerHTML = ''
      + '<div class="cd-dock-panel" id="cdDockPanel">'
      +   '<div class="cd-dock-head"><h4>工具</h4><span id="cdDockClose">收起</span></div>'
      +   '<div class="cd-dock-body">'
      +     '<button class="cd-act" id="cdPush">'
      +       '<span class="ico info">☁</span>'
      +       '<span class="txt"><b id="cdPushTitle">推本机到云端</b><i id="cdPushSub">把只在本机的收藏发布到云端</i></span>'
      +     '</button>'
      +     '<button class="cd-act" id="cdBackup">'
      +       '<span class="ico ok">⬇</span>'
      +       '<span class="txt"><b>备份数据</b><i id="cdBakSub">导出全部收藏、标签、备忘为 JSON</i></span>'
      +     '</button>'
      +     '<button class="cd-act" id="cdRestore">'
      +       '<span class="ico warn">⬆</span>'
      +       '<span class="txt"><b>恢复备份</b><i>从 JSON 文件合并或覆盖本机数据</i></span>'
      +     '</button>'
      +     '<button class="cd-act" id="cdCleanLocal">'
      +       '<span class="ico">🧹</span>'
      +       '<span class="txt"><b id="cdCleanTitle">清除本地网址</b><i id="cdCleanSub">删掉只存在本机、未上云端的收藏</i></span>'
      +     '</button>'
      +     '<button class="cd-act" id="cdAccount">'
      +       '<span class="ico ok">◉</span>'
      +       '<span class="txt"><b id="cdAccTitle">账号</b><i id="cdAccSub">邮箱验证码登录 · 多设备同步（可选）</i></span>'
      +     '</button>'
      +   '</div>'
      +   '<div class="cd-foot">登录后收藏和备忘录随账号同步；「清除本地网址」只删未上云端的收藏，备忘录和云端收藏都不受影响。</div>'
      + '</div>'
      + '<button class="cd-dock-fab" id="cdDockBtn" title="工具">'
      +   '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/></svg>'
      + '</button>';
    document.body.appendChild(dock);

    var rsMask = document.createElement('div');
    rsMask.className = 'mask';
    rsMask.id = 'cdRestoreMask';
    rsMask.innerHTML = ''
      + '<div class="modal">'
      +   '<h3>恢复备份</h3>'
      +   '<div class="sub" id="cdRestoreSub"></div>'
      +   '<div class="modal-foot">'
      +     '<button class="btn" id="cdRestoreCancel">取消</button>'
      +     '<button class="btn" id="cdRestoreMerge">合并</button>'
      +     '<button class="btn primary" id="cdRestoreReplace">覆盖</button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(rsMask);

    var file = document.createElement('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.style.display = 'none';
    document.body.appendChild(file);

    els.dock = dock;
    els.btn = document.getElementById('cdCleanLocal');
    els.title = document.getElementById('cdCleanTitle');
    els.sub = document.getElementById('cdCleanSub');
    els.push = document.getElementById('cdPush');
    els.pushTitle = document.getElementById('cdPushTitle');
    els.pushSub = document.getElementById('cdPushSub');
    els.bakSub = document.getElementById('cdBakSub');
    els.rsMask = rsMask;
    els.rsSub = document.getElementById('cdRestoreSub');
    els.file = file;

    document.getElementById('cdDockBtn').onclick = function (e) { e.stopPropagation(); toggle(); };
    document.getElementById('cdDockClose').onclick = function () { toggle(false); };
    dock.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { if (els.dock.classList.contains('open')) toggle(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.dock.classList.contains('open')) toggle(false);
      if (e.key === 'Escape' && els.rsMask.classList.contains('show')){ els.rsMask.classList.remove('show'); pendingRestore = null; }
    });

    els.push.onclick = function (e) { e.stopPropagation(); pushLocal(); };
    document.getElementById('cdBackup').onclick = function (e) { e.stopPropagation(); backup(); };
    document.getElementById('cdRestore').onclick = function (e) { e.stopPropagation(); file.click(); };
    els.btn.onclick = function (e) { e.stopPropagation(); run(); };

    /* 账号：可选登录，登录后多设备同步 */
    var accBtn = document.getElementById('cdAccount');
    var accSub = document.getElementById('cdAccSub');
    var accTitle = document.getElementById('cdAccTitle');
    function syncAcc(){
      var st = { on: false, email: '' };
      try { if (window.cdAuth && window.cdAuth.state) st = window.cdAuth.state() || st; } catch (e) {}
      if (accTitle) accTitle.textContent = st.on ? '已登录' : (st.expired ? '登录已过期' : '账号');
      var sub = st.on
        ? (st.email || '') + ' · 多设备同步已开启'
        : (st.expired ? '点这里重新登录，云端数据不会丢' : '邮箱验证码登录 · 多设备同步（可选）');
      /* 上次续期/同步失败的真实原因直接写在账号行，
         比笼统的一句"登录过期"能说清到底卡在哪里 */
      var err = '';
      try { err = (window.cdAuth && window.cdAuth.lastError ? window.cdAuth.lastError() : '') || ''; } catch (e) {}
      if (st.on && err) sub = (st.email || '') + ' · 上次失败：' + String(err).slice(0, 46);
      if (accSub) accSub.textContent = sub;
    }
    syncAcc();
    try { window.addEventListener('cd-auth', syncAcc); } catch (e) {}
    if (accBtn) accBtn.onclick = function (e) {
      e.stopPropagation();
      if (window.cdAuth && typeof window.cdAuth.open === 'function') window.cdAuth.open();
      else say('账号功能还没加载好，刷新一下试试');
    };

    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        var d = null;
        try { d = JSON.parse(String(fr.result)); } catch (e) { d = null; }
        if (!d || !d.store || !Array.isArray(d.store[BM_KEY])){
          say('这个文件不是本站的备份');
          return;
        }
        openRestoreModal(d);
      };
      fr.onerror = function () { say('读取文件失败'); };
      fr.readAsText(f);
      file.value = '';
    });

    document.getElementById('cdRestoreCancel').onclick = function () {
      els.rsMask.classList.remove('show');
      pendingRestore = null;
    };
    document.getElementById('cdRestoreMerge').onclick = function () { applyRestore('merge'); };
    document.getElementById('cdRestoreReplace').onclick = function () { applyRestore('replace'); };
    rsMask.addEventListener('click', function (e) {
      if (e.target === rsMask){ rsMask.classList.remove('show'); pendingRestore = null; }
    });

    setTimeout(refreshCount, 800);
  }

  function run(){
    var list = locals();
    if (!list.length) { say('没有需要清理的本地网址'); return; }

    if (!armed) {
      armed = true;
      els.title.textContent = '确认清除 ' + list.length + ' 条？';
      els.btn.classList.add('danger');
      clearTimeout(armTimer);
      armTimer = setTimeout(disarm, 4000);
      return;
    }

    var keys = [];
    list.forEach(function (b) { keys.push(keyOf(b.url)); });

    for (var i = bookmarks.length - 1; i >= 0; i--) {
      if (bookmarks[i] && bookmarks[i].src !== 'cloud') bookmarks.splice(i, 1);
    }

    if (typeof FAVS !== 'undefined' && FAVS && FAVS.delete) {
      keys.forEach(function (k) { try { FAVS.delete(k); } catch (e) {} });
      if (typeof saveFavs === 'function') saveFavs();
    }

    try {
      var arr = JSON.parse(localStorage.getItem(REMOVED_KEY) || '[]') || [];
      keys.forEach(function (k) { if (arr.indexOf(k) < 0) arr.push(k); });
      localStorage.setItem(REMOVED_KEY, JSON.stringify(arr));
    } catch (e) {}

    if (typeof saveBm === 'function') saveBm();
    if (typeof renderBm === 'function') renderBm();

    disarm();
    refreshCount();
    say('已清除 ' + list.length + ' 条本地网址');
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
