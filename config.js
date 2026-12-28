window.CLOUD = {
  url: 'https://ojjianlwndmuwxkpxxmb.supabase.co',
  key: 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo',
  table: 'bookmarks'
};

/* 界面增强：刷新 / 同步状态 / 本机·云端角标 / 拖拽排序 / Ctrl+K
   备忘录在 memo.js，右下角工具面板在 panel.js，对方当地时间的在 time.js
   写入权限完全由「登录账号」+ 云端行级策略决定 */
(function () {
  var ORDER_KEY = 'currency-desk.order.v1';
  var AUTH_KEY = 'currency-desk.auth.v1';

  function lsGet(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }

  /* 有没有登录：登录了才往云端写，没登录就只留本机。
     票据快过期交给 cdAuth.ensure() 自动续，这里只看"有没有票据" */
  function signedIn(){
    try {
      var a = JSON.parse(lsGet(AUTH_KEY) || 'null');
      if (!a || !a.access_token || !a.refresh_token) return false;
      return true;
    } catch (e) { return false; }
  }

  function tokenNow(){
    try {
      var a = JSON.parse(lsGet(AUTH_KEY) || 'null');
      return (a && a.access_token) || '';
    } catch (e) { return ''; }
  }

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
    +   'background:#3ddc97;box-shadow:0 0 7px rgba(61,220,151,.9)}'
    /* ——— 手机端：搜索/标签吸顶 + 最近打开 ——— */
    + '@media (max-width:1080px){'
    +   '.app{display:block!important;height:100dvh!important;padding:0!important;'
    +     'grid-template-columns:none!important;overflow:hidden}'
    +   'body{overflow:hidden}'
    +   '.bm{overflow:visible!important}'
    +   '.bm::before{border-radius:inherit}'
    +   '.bm-tools{position:sticky;top:0;z-index:46;margin:0 -4px 10px;padding:8px 4px 8px;'
    +     'background:linear-gradient(180deg,#070b14 0%,#070b14 90%,rgba(7,11,20,.88) 100%);'
    +     'backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);'
    +     'border-bottom:1px solid rgba(255,255,255,.07);border-radius:0 0 14px 14px}'
    +   '.bm-tools .bm-head{flex-wrap:nowrap;gap:8px;margin-bottom:8px;align-items:center}'
    +   '.bm-tools .bm-title{display:none}'
    +   '.bm-tools .search{flex:1 1 auto;width:auto;min-width:0;margin-left:0;height:40px;border-radius:12px}'
    +   '.bm-tools .search input{font-size:16px;line-height:38px;height:38px}'
    +   '.bm-tools #btnAdd{width:40px;height:40px;padding:0;border-radius:12px;justify-content:center;'
    +     'font-size:0;letter-spacing:0;overflow:hidden}'
    +   '.bm-tools #btnAdd svg{width:15px;height:15px}'
    +   '.bm-tools #btnExport{width:40px;height:40px;border-radius:12px}'
    +   '.bm-tools .tags{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;margin-bottom:0;'
    +     'scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:2px}'
    +   '.bm-tools .tags::-webkit-scrollbar{display:none}'
    +   '.bm-tools .search{order:-1;margin-right:auto}'
    +   '.bm-tools #btnExport{display:none!important}'
    +   '.toast{bottom:calc(60px + env(safe-area-inset-bottom) + 14px)}'
    /* 手机上 toast 挪到顶部，避免压住计算器最后一行按键 */
    +   '.toast{top:calc(env(safe-area-inset-top) + 10px);bottom:auto;'
    +     'transform:translate(-50%,-10px);box-shadow:0 18px 40px -22px #000}'
    +   '.toast.show{transform:translate(-50%,0)}'
    +   '.mpage .bk{background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.026));'
    +     'border-color:rgba(255,255,255,.1);'
    +     'box-shadow:0 18px 40px -26px rgba(0,0,0,.88),inset 0 1px 0 rgba(255,255,255,.075)}'
    +   '.bm-tools .tag{flex:none;white-space:nowrap;height:28px}'
    +   '.bm-recent-wrap{margin:0 0 12px}'
    +   '.bm-recent-h{display:flex;align-items:center;justify-content:space-between;margin:0 2px 7px;font-size:10.5px;color:var(--txt-3)}'
    +   '.bm-recent-h b{font-size:11.5px;font-weight:600;color:var(--txt-2)}'
    +   '.bm-recent{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding:1px 2px 3px;'
    +     'scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    +   '.bm-recent::-webkit-scrollbar{display:none}'
    +   '.bm-rc{flex:none;width:74px;height:72px;border-radius:14px;border:1px solid var(--stroke);'
    +     'background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.02));'
    +     'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;'
    +     'text-decoration:none;color:var(--txt);-webkit-tap-highlight-color:transparent}'
    +   '.bm-rc:active{background:rgba(61,220,151,.12);border-color:rgba(61,220,151,.45)}'
    +   '.bm-rc .fv2{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;'
    +     'font-size:13px;font-weight:700;color:#06131c;flex:none}'
    +   '.bm-rc .n2{font-size:10px;color:var(--txt-2);max-width:64px;white-space:nowrap;overflow:hidden;'
    +     'text-overflow:ellipsis;text-align:center}'
    /* ——— 手机端多页面：底部导航 + 柔光玻璃 ——— */
    +   '.m-shell{position:relative;display:flex;flex-direction:column;height:100dvh;width:100%}'
    +   '.m-body{flex:1 1 auto;min-height:0;position:relative}'
    +   '.mpage{position:absolute;top:0;right:0;bottom:0;left:0;overflow-y:auto;overflow-x:hidden;'
    +     '-webkit-overflow-scrolling:touch;padding:12px 12px 16px;display:none;opacity:0;'
    +     'transform:translateY(8px);transition:opacity .2s ease,transform .2s ease}'
    +   '.mpage.on{display:block;opacity:1;transform:none}'
    +   '.mpage .card{background:linear-gradient(180deg,rgba(255,255,255,.085),rgba(255,255,255,.028));'
    +     'border:1px solid rgba(255,255,255,.11);'
    +     'box-shadow:0 26px 60px -30px rgba(0,0,0,.92),inset 0 1px 0 rgba(255,255,255,.09);'
    +     'backdrop-filter:blur(26px) saturate(1.55);-webkit-backdrop-filter:blur(26px) saturate(1.55)}'
    +   '.mpage .card::after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;'
    +     'pointer-events:none;background:radial-gradient(120% 72% at 10% -12%,rgba(255,255,255,.15),transparent 56%)}'
    +   '.mpage .bm{margin:0;padding:0;background:none;border:0;box-shadow:none;'
    +     'backdrop-filter:none;-webkit-backdrop-filter:none;border-radius:0}'
    +   '.mpage .bm::after{display:none}'
    +   '.mpage .bm-tools{margin:0 0 10px;padding:10px 12px 8px;border-radius:0 0 16px 16px}'
    +   '.mpage #bmGrid{padding:0 4px 10px}'
    +   '.mpage .bm-recent-wrap{padding:0 4px}'
    +   '.mpage .brand{padding:2px 2px 10px;margin:0}'
    +   '.mtab{flex:0 0 auto;display:flex;align-items:stretch;height:60px;'
    +     'padding-bottom:env(safe-area-inset-bottom);background:rgba(12,18,32,.62);'
    +     'backdrop-filter:blur(28px) saturate(1.85);-webkit-backdrop-filter:blur(28px) saturate(1.85);'
    +     'border-top:1px solid rgba(255,255,255,.085);box-shadow:0 -14px 34px -20px rgba(0,0,0,.95)}'
    +   '.mtab-i{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;'
    +     'background:none;border:0;color:#69788f;font-family:var(--font);font-size:10px;letter-spacing:.02em;'
    +     'cursor:pointer;padding:6px 0;transition:color .18s}'
    +   '.mtab-i .ic{display:grid;place-items:center;width:24px;height:24px;transition:transform .18s}'
    +     '.mtab-i .ic svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.7;'
    +     'stroke-linecap:round;stroke-linejoin:round}'
    +   '.mtab-i.on{color:#3ddc97}'
    +   '.mtab-i.on .ic{transform:translateY(-1px) scale(1.07)}'
    +   '.mtab-i:active .ic{transform:scale(.9)}'
    +   '.me-group{padding:4px 14px 6px;margin-bottom:12px}'
    +   '.me-head{font-size:10.5px;color:var(--txt-3);letter-spacing:.06em;margin:2px 0 2px}'
    +   '.me-row{display:flex;align-items:center;gap:12px;padding:13px 2px;'
    +     'border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer}'
    +   '.me-row:last-child{border-bottom:0}'
    +   '.me-row .tx2{min-width:0;flex:1 1 auto}'
    +   '.me-row .tx2 b{display:block;font-size:13px;font-weight:600;color:var(--txt)}'
    +   '.me-row .tx2 i{display:block;font-style:normal;font-size:10.5px;color:var(--txt-3);margin-top:3px;'
    +     'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +   '.me-row .go{flex:none;color:#4c5f78;font-size:15px;line-height:1}'
    +   '.me-row:active{background:rgba(255,255,255,.04)}'
    +   '.memo-host .cd-memo-inline{position:static;top:auto;right:auto;bottom:auto;left:auto;display:block;'
    +     'background:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;overflow:visible}'
    +   '.memo-host .cd-memo-inline .modal{width:100%;max-width:none;max-height:none;border:0;background:none;'
    +     'box-shadow:none;padding:0;animation:none}'
    +   '.memo-host .cd-list{max-height:none}'
    +   '.memo-host .cd-memo-inline .modal h3{font-size:17px}'
    +   '.bm-tools #cdMemoBtn{display:none}'
    /* ——— 手感与性能 ——— */
    +   '.mpage,.m-body{overscroll-behavior-y:contain}'
    +   'html,body{overscroll-behavior-y:none}'
    +   '.mpage .calc,.mpage .fx,.mpage .bm{overscroll-behavior-y:contain}'
    +   '.bm-recent-wrap{min-height:1px}'
    +   '.bm-rc-empty{border:1px dashed rgba(255,255,255,.13);border-radius:14px;padding:14px 12px;'
    +     'font-size:11.5px;color:var(--txt-3);text-align:center;background:rgba(255,255,255,.02)}'
    /* 计算器按键加大，手指更好按 */
    +   '.mpage .calc{padding:14px 14px 12px}'
    +   '.mpage .keys{gap:9px;grid-auto-rows:minmax(56px,1fr)}'
    +   '.mpage .key{min-height:56px;font-size:18px;border-radius:15px}'
    +   '.mpage .key.fn{font-size:16px}'
    +   '.mpage .key.op{font-size:20px}'
    +   '.mpage .key.eq{font-size:21px}'
    +   '.mpage .screen{min-height:78px;margin-bottom:9px}'
    +   '.mpage .sc-main{font-size:31px}'
    +   '.mpage .sc-sub{font-size:12px}'
    +   '.mpage .watch{padding-top:8px}'
    +   '.mpage .watch-grid{gap:5px}'
    +   '.mpage .chip{padding:5px 7px}'
    /* 滚动性能：卡片不做实时模糊（几十张同时模糊会明显掉帧），改用实底柔光，观感几乎一致 */
    +   '.mpage .card{backdrop-filter:none;-webkit-backdrop-filter:none;'
    +     'background:linear-gradient(180deg,rgba(24,33,50,.9),rgba(14,20,32,.93));'
    +     'box-shadow:0 14px 30px -24px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.085)}'
    +   '.mpage .bm-rc{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.025))}'
    + '}';

  var syncState = { ts: 0, err: false };
  var cloudSet = null;
  var decorating = false;
  var rafId = 0;
  var dragEl = null;
  var dragging = false;
  var downOnBtn = false;
  var rafDrag = 0;
  var lastEv = null;
  var localWarned = false;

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

  /* 当前账号本机票据 */
  function tokenOf(){
    try {
      var s = JSON.parse(localStorage.getItem('currency-desk.auth.v1') || 'null');
      return (s && s.access_token) ? s.access_token : '';
    } catch (e) { return ''; }
  }

  /* 云端"哪些网址真的在这个账号里"的唯一判据：
     读自己账号在 sync_docs 里的收藏文档，不再读那张公开的旧表
     （旧表对匿名可读，会把别人的/历史的行算进来，造成"没登录也显示云端 47"
      以及"推上去说已上云、刷新又变回本机"） */
  async function loadCloudSet(){
    if (!cloudEnabled()) return;
    var tk = tokenOf();
    if (!tk){ cloudSet = {}; repairSrc(); decorate(); return; }
    try{
      var base = String((window.CLOUD && window.CLOUD.url) || '').replace(/\/+$/, '');
      if (!base) return;
      var u = base + '/rest/v1/sync_docs?select=payload&doc_key=eq.'
        + encodeURIComponent('currency-desk.bookmarks.v2');
      var r = await fetch(u, {
        cache: 'no-store',
        headers: { apikey: String(window.CLOUD.key || ''), Authorization: 'Bearer ' + tk }
      });
      /* 401 只是票据需要续期，不能把已经算好的结果清空，否则角标会来回跳 */
      if (r.status === 401) return;
      if (!r.ok) return;
      var rows = await r.json();
      var arr = [];
      try { arr = JSON.parse((rows && rows[0] && rows[0].payload) || '[]') || []; } catch (e1) { arr = []; }
      if (!Array.isArray(arr)) arr = (arr && Array.isArray(arr.list)) ? arr.list : [];
      var s = {};
      arr.forEach(function (x) { if (x && x.url) s[keyOfUrl(x.url)] = 1; });
      cloudSet = s;
      repairSrc();
      decorate();
    } catch (e) {}
  }

  /* 给面板等其它脚本共用，避免各自再拼一遍请求 */
  window.cdCloudSet = function () { return cloudSet; };
  window.cdRefreshCloudSet = function () { return loadCloudSet(); };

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
      ? (signedIn() ? '上次云端操作失败：检查网络后重试' : '未登录，改动只存在这台设备')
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
      /* 轻点卡片是最常用的打开方式，这里也必须记一笔，
         否则「最近打开」只有点「打开」按钮才有记录，一直是空的 */
      try { pushRecent(b); } catch (err) {}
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

    var exp = document.getElementById('btnExport');
    var head = exp && exp.parentNode;
    if (head){
      var refBtn = document.createElement('button');
      refBtn.className = 'btn-ico';
      refBtn.id = 'cdRefBtn';
      refBtn.title = '刷新收藏列表';
      refBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>';

      head.insertBefore(refBtn, exp);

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

  window.cdIsCloud = isCloudBm;
  window.cdSignedIn = signedIn;
  /* 兼容旧调用：还有老模块问“要不要口令”时，一律按本机处理，不再弹任何框 */
  window.cdAskPass = function () { return 'local'; };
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

  /* ——————————— 手机端：搜索/标签吸顶 + 最近打开 ——————————— */
  var RECENT_KEY = 'currency-desk.recent.v1';

  function loadRecent(){
    try { var a = JSON.parse(lsGet(RECENT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveRecent(a){ lsSet(RECENT_KEY, JSON.stringify(a)); }

  function safeHref(u){
    try { return typeof safeUrl === 'function' ? safeUrl(u) : String(u || ''); } catch (e) { return ''; }
  }
  function escHtml(s){
    try { return typeof esc === 'function' ? esc(s) : String(s == null ? '' : s); } catch (e) { return String(s == null ? '' : s); }
  }

  function renderRecent(){
    var box = document.getElementById('bmRecent');
    if (!box) return;
    var a = loadRecent();
    /* 0 条时给一句引导，让功能看得见；1 条起就正常展示 */
    if (!a.length){
      box.style.display = '';
      box.innerHTML = '<div class="bm-recent-h"><b>最近打开</b><span>点过就会记住</span></div>'
        + '<div class="bm-rc-empty">从下面点开任意网站，这里就会出现快捷入口</div>';
      return;
    }
    var html = '<div class="bm-recent-h"><b>最近打开</b><span>点一下直达</span></div><div class="bm-recent">';
    for (var i = 0; i < a.length; i++){
      var it = a[i] || {};
      var href = safeHref(it.u);
      if (!href) continue;
      var host = '';
      try { host = typeof hostOf === 'function' ? hostOf(it.u) : ''; } catch (e) {}
      var title = it.t || host || '';
      var hue = 200;
      try { hue = typeof hueOf === 'function' ? hueOf(title || host) : 200; } catch (e) {}
      var ini = String(title || host || '?').trim().charAt(0).toUpperCase();
      html += '<a class="bm-rc" href="' + href + '" target="_blank" rel="noopener noreferrer">'
        + '<span class="fv2" style="background:linear-gradient(145deg,hsl(' + hue + ' 85% 66%),hsl(' + ((hue + 42) % 360) + ' 82% 56%))">' + escHtml(ini) + '</span>'
        + '<span class="n2">' + escHtml(title || host) + '</span>'
        + '</a>';
    }
    html += '</div>';
    box.innerHTML = html;
    box.style.display = '';
  }

  function pushRecent(b){
    if (!b || !b.url) return;
    var list = loadRecent().filter(function (x) { return x && x.u !== b.url; });
    list.unshift({ u: b.url, t: b.title || '' });
    if (list.length > 6) list = list.slice(0, 6);
    saveRecent(list);
    renderRecent();
  }

  function hookRecent(){
    var grid = document.getElementById('bmGrid');
    if (!grid || grid.dataset.cdRecent) return;
    grid.dataset.cdRecent = '1';
    /* 捕获阶段记录：此时「打开」按钮已被 toLink 换成 a，class 仍是 act open */
    grid.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (!t.closest('.act.open')) return;
      var card = t.closest('.bk');
      if (!card) return;
      pushRecent(bmById(card.dataset.id));
    }, true);
  }

  function mobileToolsOn(){ return window.innerWidth <= 1080; }

  /* 手机多页面下隐藏右下角悬浮球（工具已并入「我的」） */
  function hideDock(){
    var d = document.querySelector('.cd-dock');
    if (d && d.style.display !== 'none') d.style.display = 'none';
  }

  function mountMobileTools(){
    if (document.getElementById('bmTools')) return;
    var bm = document.querySelector('.bm');
    var head = bm && bm.querySelector('.bm-head');
    var tags = document.getElementById('tagBar');
    if (!bm || !head || !tags) return;

    var box = document.createElement('div');
    box.className = 'bm-tools';
    box.id = 'bmTools';
    box.appendChild(head);
    box.appendChild(tags);
    bm.insertBefore(box, bm.firstChild);

    var rec = document.createElement('div');
    rec.id = 'bmRecent';
    rec.className = 'bm-recent-wrap';
    bm.insertBefore(rec, box.nextSibling);
    renderRecent();
  }

  function unmountMobileTools(){
    var box = document.getElementById('bmTools');
    if (!box) return;
    var bm = document.querySelector('.bm');
    var grid = document.getElementById('bmGrid');
    var head = box.querySelector('.bm-head');
    var tags = box.querySelector('#tagBar');
    if (bm && grid && head && tags){
      bm.insertBefore(head, grid);
      bm.insertBefore(tags, grid);
    }
    var rec = document.getElementById('bmRecent');
    if (rec && rec.parentNode) rec.parentNode.removeChild(rec);
    if (box.parentNode) box.parentNode.removeChild(box);
  }

  var mtTimer = 0;
  function syncMobileTools(){
    if (mobileToolsOn()) mountMobileTools();
    else unmountMobileTools();
  }
  /* ——— 手机端下拉刷新 ———
     壳里的 SwipeRefreshLayout 已因为"上滑被误判成下拉"被删掉，
     网页这边自己接：只在页面已滚到顶、单指往下拖时触发，
     手指往上滑、横向滑动、卡片长按拖拽一律不管。 */
  var ptrBound = false;
  function bindPullRefresh(){
    if (ptrBound || document.getElementById('cdPtrHint')) return;
    ptrBound = true;
    var hint = document.createElement('div');
    hint.id = 'cdPtrHint';
    hint.style.cssText = 'position:fixed;left:50%;top:6px;transform:translate(-50%,-30px);z-index:9999;'
      + 'padding:7px 14px;border-radius:999px;font-size:12.5px;letter-spacing:.06em;'
      + 'background:linear-gradient(150deg,rgba(55,169,245,.92),rgba(61,220,151,.9));color:#04121a;'
      + 'font-weight:600;box-shadow:0 10px 24px -12px rgba(0,0,0,.8);opacity:0;'
      + 'transition:opacity .16s,transform .16s;pointer-events:none;white-space:nowrap';
    hint.textContent = '下拉刷新';
    document.body.appendChild(hint);
    var S = null;
    function show(t, lift){
      hint.textContent = t;
      hint.style.opacity = '1';
      hint.style.transform = 'translate(-50%,0)';
      if (lift) hint.style.transform = 'translate(-50%,0) scale(.98)';
    }
    function hide(){
      hint.style.opacity = '0';
      hint.style.transform = 'translate(-50%,-30px)';
    }
    function pageOf(el){
      while (el && el !== document.body) {
        if (el.classList && el.classList.contains('mpage')) return el;
        el = el.parentElement;
      }
      return null;
    }
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { S = null; return; }
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, .cd-note-edit')) { S = null; return; }
      if (typeof dragging !== 'undefined' && dragging) { S = null; return; }
      var p = pageOf(e.target);
      if (!p) { S = null; return; }
      if (p.scrollTop > 0) { S = null; return; }
      S = { p: p, y: e.touches[0].clientY, x: e.touches[0].clientX, on: false };
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!S || e.touches.length !== 1) return;
      var tp = e.touches[0];
      var dy = tp.clientY - S.y, dx = Math.abs(tp.clientX - S.x);
      if (!S.on) {
        if (dy < 8) return;
        if (dx > Math.abs(dy)) { S = null; return; }
        if (S.p.scrollTop > 0) { S = null; return; }
        S.on = true;
        show('下拉刷新');
      }
      if (e.cancelable) e.preventDefault();
      show(dy > 88 ? '松手刷新' : '下拉刷新');
    }, { passive: false });
    document.addEventListener('touchend', function () {
      if (!S) return;
      var st = S; S = null;
      if (!st.on) { hide(); return; }
      var last = hint.textContent;
      if (last === '松手刷新') {
        show('正在刷新…');
        try { if (navigator.vibrate) navigator.vibrate(9); } catch (e) {}
        setTimeout(function () { try { location.reload(); } catch (e) {} }, 220);
      } else hide();
    }, { passive: true });
    document.addEventListener('touchcancel', function () { S = null; hide(); }, { passive: true });
  }

  function bindMobileTools(){
    buildMobileTabs();
    bindPullRefresh();
    syncMobileTools();
    hookRecent();
    renderRecent();
    window.addEventListener('resize', function () {
      clearTimeout(mtTimer);
      mtTimer = setTimeout(syncMobileTools, 220);
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(syncMobileTools, 260);
    });
  }
  window.cdRecentRender = renderRecent;

  /* ——————————— 手机端多页面（底部导航，柔光玻璃） ——————————— */
  var TAB_KEY = 'currency-desk.tab.v1';
  var TAB_DEF = [
    { k: 'fx', n: '汇率', ic: '<svg viewBox="0 0 24 24"><path d="M12 3.2v17.6"/><path d="M16.8 6.6c0-1.8-2.1-2.9-4.8-2.9s-4.8 1.1-4.8 2.9 1.9 2.5 4.8 3.2 4.8 1.4 4.8 3.3-2.1 3.2-4.8 3.2-4.8-1.2-4.8-3"/></svg>' },
    { k: 'bm', n: '网址', ic: '<svg viewBox="0 0 24 24"><path d="M6.2 3.6h9.2l4.4 4.4v12.4H6.2z"/><path d="M15.2 3.8v4.4h4.4"/></svg>' },
    { k: 'memo', n: '备忘', ic: '<svg viewBox="0 0 24 24"><path d="M4.8 4.8h14.4v14.4H4.8z"/><path d="M8.2 9.4h7.6"/><path d="M8.2 13.2h7.6"/><path d="M8.2 17h4.4"/></svg>' },
    { k: 'me', n: '我的', ic: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="3.6"/><path d="M5 20.2c.6-3.6 3.5-5.7 7-5.7s6.4 2.1 7 5.7"/></svg>' }
  ];

  function switchTab(k, silent){
    var pages = document.querySelectorAll('.mpage');
    if (!pages.length) return;
    var found = false, i;
    for (i = 0; i < pages.length; i++){
      var on = pages[i].getAttribute('data-p') === k;
      if (on) found = true;
      pages[i].classList.toggle('on', on);
      if (on){ try { pages[i].scrollTop = 0; } catch (e) {} }
    }
    if (!found){
      k = 'fx';
      for (i = 0; i < pages.length; i++) pages[i].classList.toggle('on', pages[i].getAttribute('data-p') === 'fx');
    }
    var btns = document.querySelectorAll('.mtab-i');
    for (i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-p') === k);
    lsSet(TAB_KEY, k);
    if (k === 'memo' && typeof window.cdMemoSync === 'function'){
      try { window.cdMemoSync(); } catch (e) {}
    }
    if (k === 'me'){
      try {
        var meP = document.querySelector('.mpage[data-p="me"]');
        if (meP) buildMePage(meP);
      } catch (e) {}
      hideDock();
    }
    if (!silent){
      try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
    }
  }

  /* ——— 检查更新：App 内走原生 checkUpdate，网页版直接查 version.json 并弹深色卡片 ——— */
  function ensureUpdStyle(){
    if (document.getElementById('cdUpdStyle')) return;
    var st = document.createElement('style');
    st.id = 'cdUpdStyle';
    st.textContent = [
      '#cdUpdMask{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;',
      'background:rgba(4,7,13,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transition:.2s}',
      '#cdUpdMask.on{opacity:1}',
      '#cdUpdMask .bx{width:min(88vw,340px);border-radius:20px;padding:20px 20px 16px;',
      'background:linear-gradient(180deg,#121a2b,#0d1421);border:1px solid rgba(255,255,255,.12);',
      'box-shadow:0 30px 70px -30px #000,inset 0 1px 0 rgba(255,255,255,.08);color:#eaf0fb;',
      'transform:translateY(8px) scale(.98);transition:.22s}',
      '#cdUpdMask.on .bx{transform:none}',
      '#cdUpdMask h4{margin:0 0 6px;font-size:16px;font-weight:700}',
      '#cdUpdMask .l{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;',
      'color:#9fb0c8;padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)}',
      '#cdUpdMask .l b{color:#dfe8f6;font-weight:600}',
      '#cdUpdMask .n{margin:12px 0 14px;font-size:12.5px;line-height:1.65;color:#c3d0e2}',
      '#cdUpdMask .ok{width:100%;height:42px;border-radius:12px;border:1px solid rgba(61,220,151,.45);',
      'background:rgba(61,220,151,.14);color:#3ddc97;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit}',
      '#cdUpdMask .dl{display:flex;align-items:center;justify-content:center;width:100%;height:42px;margin-bottom:8px;',
      'border-radius:12px;border:1px solid rgba(55,169,245,.45);background:rgba(55,169,245,.14);color:#8fd0ff;',
      'font-size:14px;font-weight:600;text-decoration:none;font-family:inherit;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }

  function __cardBase(info, cur, dl, dlVer){
    ensureUpdStyle();
    var old = document.getElementById('cdUpdMask');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var ver = (info && info.version) ? String(info.version) : '';
    var at = (info && info.publishedAt) ? String(info.publishedAt) : '';
    var note = (info && info.notes) ? String(info.notes) : '';
    var same = !!(cur && ver && cur === ver);
    var title = !cur ? (ver ? '最新版本 v' + escHtml(ver) : '检查更新')
              : (same ? '已是最新版本' : (ver ? '发现新版本 v' + escHtml(ver) : '检查更新'));
    var mask = document.createElement('div');
    mask.id = 'cdUpdMask';
    mask.innerHTML =
      '<div class="bx">'
      + '<h4>' + title + '</h4>'
      + (cur ? '<div class="l"><span>当前版本</span><b>v' + escHtml(cur) + '</b></div>' : '')
      + (ver ? '<div class="l"><span>' + (cur ? '最新版本' : '线上版本') + '</span><b>v' + escHtml(ver) + '</b></div>' : '')
      + (at ? '<div class="l"><span>最近发布</span><b>' + escHtml(at) + '</b></div>' : '')
      + (note ? '<div class="n">' + escHtml(note) + '</div>'
              : '<div class="n">网页版每次打开都会自动拉取最新文件，无需手动安装。</div>')
      + (dl ? '<a class="dl" href="' + escHtml(dl) + '" target="_blank" rel="noopener">下载安装包' + (dlVer ? ' v' + escHtml(dlVer) : '') + '</a>' : '')
      + '<button class="ok" type="button">好</button></div>';
    document.body.appendChild(mask);
    requestAnimationFrame(function () { mask.classList.add('on'); });
    function close(){
      mask.classList.remove('on');
      setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 220);
    }
    /* 这里以前是 querySelector('.ok')：加了"下载安装包"链接后它先命中 <a>，
       「好」按钮就没人管了，表现成整张卡点不动。改为只认按钮，并给链接补一个关闭 */
    var okBtn = mask.querySelector('button.ok');
    if (okBtn) okBtn.addEventListener('click', close);
    var dlA = mask.querySelector('a.dl');
    if (dlA) dlA.addEventListener('click', close);
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
  }

  /* 网页版（不在 App 壳里）给一个安装包入口，手机上给 APK、电脑上给安装版，
     原来这里是 window.confirm 弹框，浏览器会把整页卡住，换成卡片里的一行链接 */
  function showUpdateCard(info, cur){
    var isShell = inShell();
    var mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    var t = isShell ? null : (mob ? (info && info.android) : (info && info.desktop));
    var dl = (t && t.url) ? String(t.url) : '';
    var dlVer = (t && t.version) ? String(t.version) : '';
    __cardBase(info, cur, dl, dlVer);
  }

  /* 网页版没有"安装"这回事：打开就是最新，最多刷新一下。
     所以"检查更新"只给 App 壳用，网页端不出现任何更新/下载入口 */
  function inShell(){ return !!(window.deskws || window.DeskWSApp); }

  function checkUpdateSelf(){
    var a = window.deskws || window.DeskWSApp;
    if (a && typeof a.checkUpdate === 'function') { try { a.checkUpdate(); return; } catch (e) {} }
    var cur = '';
    try { if (window.deskws && window.deskws.appVersion) cur = String(window.deskws.appVersion() || ''); } catch (e) {}
    if (!cur) { try { cur = String(window.__cdVer || ''); } catch (e) {} }
    say('正在检查更新…');
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (v) { showUpdateCard(v, cur); })
      .catch(function () { say('检查失败，请稍后再试'); });
  }

  window.cdCheckUpdate = checkUpdateSelf;

  function buildMePage(page){
    var items = [
      { id: 'cdPush', h: '数据', t: '推本机到云端', s: '把只在本机的收藏发布到云端' },
      { id: 'cdBackup', h: '数据', t: '备份数据', s: '导出全部收藏、标签、备忘为 JSON' },
      { id: 'cdRestore', h: '数据', t: '恢复数据', s: '从 JSON 备份恢复' },
      { id: 'cdCleanLocal', h: '数据', t: '清除本地网址', s: '删掉只在本地、未上云端的收藏' },
      { id: 'cdpUpdate', h: '应用', t: '检查更新', s: '有新版就在应用里直接更新', shellOnly: true },
      { id: 'cdReload', h: '应用', t: '刷新页面', s: '页面停在旧版时，点这里重新载入' }
    ];
    var groups = {}, order = [];
    items.forEach(function (it) {
      /* 「检查更新」「刷新页面」是自带能力，不依赖 plus.js 是否加载 */
      if (it.shellOnly && !inShell()) return;
      if (it.id !== 'cdpUpdate' && it.id !== 'cdReload' && !document.getElementById(it.id)) return;
      if (!groups[it.h]) { groups[it.h] = []; order.push(it.h); }
      groups[it.h].push(it);
    });

    var html = '';

    /* 账号卡：登录可选，未登录照旧只用本机 */
    var au = { on: false, email: '' };
    try { if (window.cdAuth && window.cdAuth.state) au = window.cdAuth.state() || au; } catch (e) {}
    html += '<div class="card me-group"><div class="me-head">账号</div>'
      + '<div class="me-row" data-for="cdAuth"><span class="tx2">'
      + '<b>' + (au.on ? '已登录' : '邮箱登录') + '</b>'
      + '<i>' + (au.on ? escHtml(au.email || '') + ' · 多设备同步已开启'
                     : '收验证码登录，可多设备同步；不登录也能用') + '</i>'
      + '</span><span class="go">›</span></div></div>';

    order.forEach(function (g) {
      html += '<div class="card me-group"><div class="me-head">' + g + '</div>';
      groups[g].forEach(function (it) {
        html += '<div class="me-row" data-for="' + it.id + '">'
          + '<span class="tx2"><b>' + it.t + '</b><i>' + it.s + '</i></span>'
          + '<span class="go">›</span></div>';
      });
      html += '</div>';
    });

    var ver = '';
    try {
      if (window.deskws && window.deskws.appVersion) ver = '当前版本 v' + window.deskws.appVersion();
    } catch (e) {}
    html += '<div class="card me-group"><div class="me-head">关于</div>'
      + '<div class="me-row" data-for="__ver">'
      + '<span class="tx2"><b>个人工作站</b><i>' + (ver || '网页版 · 打开即最新') + '</i></span>'
      + '<span class="go">›</span></div></div>';

    page.innerHTML = html;
    page.onclick = function (e) {
      var row = e.target.closest ? e.target.closest('.me-row') : null;
      if (!row) return;
      var id = row.getAttribute('data-for');
      if (!id || id === '__ver') return;
      if (id === 'cdAuth'){
        if (window.cdAuth && typeof window.cdAuth.open === 'function') window.cdAuth.open();
        return;
      }
      if (id === 'cdReload'){
        location.reload();
        return;
      }
      if (id === 'cdpUpdate'){
        if (typeof window.doCheckUpdate === 'function') {
          try { window.doCheckUpdate(); return; } catch (err) {}
        }
        checkUpdateSelf();
        return;
      }
      var btn = document.getElementById(id);
      if (btn) btn.click();
    };
  }

  function buildMobileTabs(){
    if (!mobileToolsOn() || document.getElementById('mShell')) return;
    var app = document.querySelector('.app');
    if (!app) return;

    var pages = {};
    var body = document.createElement('div');
    body.className = 'm-body';

    TAB_DEF.forEach(function (t) {
      var p = document.createElement('section');
      p.className = 'mpage';
      p.setAttribute('data-p', t.k);
      body.appendChild(p);
      pages[t.k] = p;
    });

    var left = document.querySelector('.col-left');
    var right = document.querySelector('.col-right');
    var brand = left && left.querySelector('.brand');
    var fx = left && left.querySelector('.fx');
    var calc = left && left.querySelector('.calc');
    if (brand) pages.fx.appendChild(brand);
    if (fx) pages.fx.appendChild(fx);
    if (calc) pages.fx.appendChild(calc);

    var bm = document.querySelector('.bm');
    if (bm) pages.bm.appendChild(bm);

    var host = document.createElement('div');
    host.id = 'cdMemoHost';
    host.className = 'memo-host';
    pages.memo.appendChild(host);

    buildMePage(pages.me);
    setTimeout(function () { buildMePage(pages.me); }, 900);

    var nav = document.createElement('nav');
    nav.className = 'mtab';
    nav.innerHTML = TAB_DEF.map(function (t) {
      return '<button class="mtab-i" type="button" data-p="' + t.k + '">'
        + '<span class="ic">' + t.ic + '</span><span class="tx">' + t.n + '</span></button>';
    }).join('');

    var shell = document.createElement('div');
    shell.className = 'm-shell';
    shell.id = 'mShell';
    shell.appendChild(body);
    shell.appendChild(nav);
    app.appendChild(shell);

    if (left) left.style.display = 'none';
    if (right) right.style.display = 'none';
    try { document.body.style.overflow = 'hidden'; } catch (e) {}

    /* 多页面自带「我的」入口，右下角悬浮工具球会压住底部导航，隐藏掉 */
    hideDock();
    setTimeout(hideDock, 400);
    setTimeout(hideDock, 1200);
    setTimeout(hideDock, 2600);

    nav.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.mtab-i') : null;
      if (!b) return;
      switchTab(b.getAttribute('data-p'));
    });

    switchTab(lsGet(TAB_KEY) || 'fx', true);
    window.cdSwitchTab = switchTab;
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

  window.addEventListener('DOMContentLoaded', function () {
    buildUI();
    bindMobileTools();

    ['memo.js?v=4', 'panel.js?v=10', 'time.js'].forEach(function (f) {
      var s = document.createElement('script');
      s.src = f;
      s.async = false;
      document.head.appendChild(s);
    });

    var base = (window.CLOUD.url || '').replace(/\/+$/, '') + '/rest/v1/';
    var rawFetch = window.fetch.bind(window);

    /* 云端请求统一出口：先发；遇到 401（票据过期）或 403（请求落成匿名被拒）
       就用 refresh_token 换一张再重放一次。
       重放还失败才判定登录真的失效，清票据并提示重新登录。 */
    async function cloudFetch(input, init){
      var r = await rawFetch(input, init);
      /* 只有 401 才是"票据不被接受"，才值得去续期。
         403 是云端按规则拒绝（权限 / RLS），续期救不了，
         更不能因此清掉登录态——那正是"点一次同步就被踢下线"的来源 */
      if (r.status !== 401) return r;
      var A = window.cdAuth;
      if (!A || typeof A.ensure !== 'function') return r;
      try {
        await A.ensure(true);
      } catch (e) {
        /* 续期没成：不清票、不打过期标记，票据留着下一次接着续，
           不需要用户重新登录 */
        return r;
      }
      var t = tokenNow();
      if (!t) return r;
      var ni = Object.assign({}, init || {});
      var hh;
      try { hh = new Headers((init && init.headers) || {}); } catch (e) { hh = null; }
      if (hh) { hh.set('Authorization', 'Bearer ' + t); ni.headers = hh; }
      var r2;
      try { r2 = await rawFetch(input, ni); } catch (e) { return r; }
      return r2;
    }

    /* 没登录时把写请求就地变成“只存本机”：不发请求、不弹任何框，
       页面按本地成功处理，用户也不会看到一串云端失败提示 */
    function localOnlyResponse(){
      try {
        return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
      } catch (e) {
        return Promise.reject(new Error('local-only'));
      }
    }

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

      /* 多设备同步表走登录态（Bearer + RLS），这里直接放行，不参与任何本地判断 */
      if (url.indexOf('/sync_docs') >= 0) return cloudFetch(input, init);

      var m = ((init && init.method) || 'GET').toUpperCase();
      var writable = (m === 'POST' || m === 'PATCH' || m === 'DELETE');

      /* 写云端只认登录：没登录就只留本机 */
      if (writable && !signedIn()){
        if (!localWarned){
          localWarned = true;
          setTimeout(function () {
            say('未登录 · 这次改动只存在这台设备');
            localWarned = false;
          }, 0);
        }
        return localOnlyResponse();
      }

      var r;
      /* 先保证票据新鲜：快过期就先续，别让用户先吃一次 401/403。
         有 refresh_token 也要走这里——否则 access_token 已过期的票据
         会一直以匿名身份发请求，云端 403，看起来就像"登录了也没用" */
      if (window.cdAuth && typeof window.cdAuth.ensure === 'function' && (tokenNow() || signedIn())) {
        try { await window.cdAuth.ensure(false); } catch (e) {}
      }
      try {
        r = await cloudFetch(input, init);
      } catch (err) {
        markSync(null, m);
        throw err;
      }
      markSync(r, m);
      return r;
    };
  });
})();
