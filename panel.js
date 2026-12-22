/* 右下角可折叠工具浮层：第一个功能「清除本地网址」 */
(function () {
  var REMOVED_KEY = 'currency-desk.removed-shared.v1';

  var CSS = ''
    + '.cd-dock{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;flex-direction:column;align-items:flex-end;gap:10px}'
    + '.cd-dock-fab{width:46px;height:46px;border-radius:15px;border:1px solid rgba(255,255,255,.16);'
    +   'background:linear-gradient(160deg,rgba(55,169,245,.26),rgba(61,220,151,.2));color:#cfe8ff;'
    +   'display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);'
    +   'box-shadow:0 16px 34px -16px rgba(0,0,0,.9);transition:.2s}'
    + '.cd-dock-fab:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.3)}'
    + '.cd-dock.open .cd-dock-fab{background:linear-gradient(160deg,#3ddc97,#25b9d8);color:#04121a;border-color:transparent}'
    + '.cd-dock-panel{width:312px;border-radius:18px;border:1px solid rgba(255,255,255,.16);'
    +   'background:linear-gradient(180deg,#131c2e,#0d1524);box-shadow:0 30px 70px -24px #000;overflow:hidden;'
    +   'opacity:0;transform:translateY(10px) scale(.98);pointer-events:none;transition:.2s}'
    + '.cd-dock.open .cd-dock-panel{opacity:1;transform:none;pointer-events:auto}'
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
    + '.cd-act .txt{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}'
    + '.cd-act .txt b{font-size:12.5px;font-weight:600}'
    + '.cd-act .txt i{font-style:normal;font-size:10.5px;color:#8b98ae;line-height:1.5}'
    + '.cd-act.danger{background:rgba(255,107,122,.14);border-color:rgba(255,107,122,.42)}'
    + '.cd-act.danger .txt b{color:#ffc4ca}'
    + '.cd-foot{padding:0 14px 12px;font-size:10px;color:#5b677c;letter-spacing:.02em;line-height:1.6}';

  var els = {};
  var armed = false;
  var armTimer = null;

  function say(m){ if (typeof toast === 'function') toast(m); }

  function locals(){
    if (typeof bookmarks === 'undefined' || !Array.isArray(bookmarks)) return [];
    return bookmarks.filter(function (b) { return b && b.src !== 'cloud'; });
  }

  function refreshCount(){
    if (!els.sub) return;
    var n = locals().length;
    els.sub.textContent = n
      ? ('删掉 ' + n + ' 条只存在本机、未上云端的收藏')
      : '当前没有未上云端的本地网址';
    els.btn.classList.toggle('danger', armed);
  }

  function disarm(){
    armed = false;
    clearTimeout(armTimer);
    if (els.title) els.title.textContent = '清除本地网址';
    if (els.btn) els.btn.classList.remove('danger');
    refreshCount();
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
    list.forEach(function (b) {
      try { keys.push(typeof ukey === 'function' ? ukey(b.url) : String(b.url)); } catch (e) { keys.push(String(b.url)); }
    });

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
      +     '<button class="cd-act" id="cdCleanLocal">'
      +       '<span class="ico">🧹</span>'
      +       '<span class="txt"><b id="cdCleanTitle">清除本地网址</b><i id="cdCleanSub">删掉只存在本机、未上云端的收藏</i></span>'
      +     '</button>'
      +   '</div>'
      +   '<div class="cd-foot">只清理未上云端的本地网址；口令、备忘录、云端收藏都不受影响。</div>'
      + '</div>'
      + '<button class="cd-dock-fab" id="cdDockBtn" title="工具">'
      +   '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/></svg>'
      + '</button>';
    document.body.appendChild(dock);

    els.dock = dock;
    els.btn = document.getElementById('cdCleanLocal');
    els.title = document.getElementById('cdCleanTitle');
    els.sub = document.getElementById('cdCleanSub');

    document.getElementById('cdDockBtn').onclick = function (e) { e.stopPropagation(); toggle(); };
    document.getElementById('cdDockClose').onclick = function () { toggle(false); };
    els.btn.onclick = function (e) { e.stopPropagation(); run(); };
    dock.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { if (els.dock.classList.contains('open')) toggle(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.dock.classList.contains('open')) toggle(false);
    });

    setTimeout(refreshCount, 800);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
