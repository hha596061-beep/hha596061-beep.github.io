/* plus3.js — 个人工作站「顺手层」：全局命令面板 / 回收站 / 待办 / 本机·云端筛选 / 剪贴板入库 / 自动同步
   全部通过 localStorage 与应用已公开的 API 工作，不改动原页面内部状态机。 */
(function () {
  if (window.cdPlus3) return;
  window.cdPlus3 = { ver: 'p3-12' };

  var K = {
    BM: 'currency-desk.bookmarks.v2',
    NOTE: 'currency-desk.notes.v1',
    TAGS: 'currency-desk.tags.v1',
    PUSHAT: 'currency-desk.sync.at.v1',
    BRIEF: 'currency-desk.briefs.v1',
    LATER: 'currency-desk.readlater.v1',
    TRASH: 'currency-desk.trash.v1',
    TODO: 'currency-desk.todo.v1',
    FIL: 'currency-desk.fil.v1',
    SNAP: 'currency-desk.snap3.v1',
    LASTPULL: 'currency-desk.pull3.v1'
  };
  var DAY = 86400000;

  function g(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function j(k, d) { try { var v = JSON.parse(g(k, '')); return v == null ? d : v; } catch (e) { return d; } }
  function js(k, o) { s(k, JSON.stringify(o)); }

  function bms() { var a = j(K.BM, []); return Array.isArray(a) ? a : []; }
  function notes() { var a = j(K.NOTE, []); return Array.isArray(a) ? a : []; }
  function pushAt() { var t = parseInt(g(K.PUSHAT, '0'), 10) || 0; return t < 1e12 ? t * 1000 : t; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function host(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return String(u || '').slice(0, 40); } }
  function isDark() {
    var v = g('currency-desk.theme.v1', 'auto');
    if (v === 'dark') return true;
    if (v === 'light') return false;
    try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return true; }
  }
  function maskCls() { return 'p3-mask' + (isDark() ? ' p3-dark' : ''); }
  function toast(t) { try { if (typeof window.toast === 'function') return window.toast(t); } catch (e) {} }

  /* ---------------- 样式 ---------------- */
  var CSS = [
    '.p3-mask{position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,.42);display:flex;align-items:flex-start;justify-content:center}',
    '.p3-box{width:min(640px,94vw);margin:9vh auto 0;background:var(--card,#fff);color:var(--txt,#191919);border:1px solid var(--stroke,#e7e7e7);border-radius:10px;box-shadow:0 18px 48px -20px rgba(0,0,0,.45);overflow:hidden;font-family:var(--font);display:flex;flex-direction:column;max-height:76vh}',
    '.p3-hd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--stroke,#eee)}',
    '.p3-hd b{font-size:14px;font-weight:600}',
    '.p3-hd .x{margin-left:auto;width:26px;height:26px;border-radius:6px;border:1px solid var(--stroke,#e7e7e7);background:var(--bg,#f2f2f2);color:var(--txt-2,#7f7f7f);cursor:pointer;font-size:15px;line-height:1}',
    '.p3-q{display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid var(--stroke,#eee);align-items:center}',
    '.p3-q input{flex:1;height:36px;padding:0 10px;border:1px solid var(--stroke,#e7e7e7);border-radius:6px;background:var(--bg,#f7f7f7);color:var(--txt,#191919);font-size:14px;outline:none}',
    '.p3-q input:focus{border-color:var(--accent,#07c160)}',
    '.p3-q .k{font-size:11px;color:var(--txt-3,#a6a6a6);white-space:nowrap}',
    '.p3-list{overflow:auto;padding:6px 6px 10px}',
    '.p3-sec{font-size:11px;color:var(--txt-3,#a6a6a6);padding:8px 10px 4px;letter-spacing:.04em}',
    '.p3-it{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:6px;cursor:pointer}',
    '.p3-it:hover,.p3-it.cur{background:rgba(127,127,127,.10)}',
    '.p3-ic{width:26px;height:26px;border-radius:6px;display:grid;place-items:center;font-size:13px;background:rgba(127,127,127,.12);color:var(--txt-2,#7f7f7f);flex:0 0 auto}',
    '.p3-tx{min-width:0;flex:1}',
    '.p3-tx b{display:block;font-size:13.5px;font-weight:500;color:var(--txt,#191919);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.p3-tx i{display:block;font-size:11.5px;font-style:normal;color:var(--txt-3,#a6a6a6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.p3-tag{font-size:11px;color:var(--accent-2,#576b95);border:1px solid rgba(87,107,149,.24);border-radius:4px;padding:1px 5px;flex:0 0 auto}',
    '.p3-empty{padding:26px 10px;text-align:center;color:var(--txt-3,#a6a6a6);font-size:13px}',
    '.p3-filter{display:flex;gap:6px;align-items:center;margin:6px 0 2px;flex-wrap:wrap}',
    '.p3-filter span{font-size:11.5px;color:var(--txt-3,#a6a6a6)}',
    '.p3-fc{font-size:12px;padding:3px 9px;border-radius:4px;border:1px solid var(--stroke,#e7e7e7);background:var(--bg,#f2f2f2);color:var(--txt-2,#7f7f7f);cursor:pointer}',
    '.p3-fc.on{background:rgba(7,193,96,.12);border-color:var(--accent,#07c160);color:var(--accent,#07c160)}',
    '.p3-toastbtn{display:inline-block;margin-left:10px;padding:2px 8px;border-radius:4px;background:var(--accent,#07c160);color:#fff;cursor:pointer;font-size:12px}',
    '.p3-row{display:flex;align-items:center;gap:8px;padding:9px 10px;border-bottom:1px solid var(--stroke,#f0f0f0)}',
    '.p3-row .cb{width:17px;height:17px;flex:0 0 auto;accent-color:var(--accent,#07c160);cursor:pointer}',
    '.p3-row .tt{flex:1;min-width:0;font-size:13.5px;color:var(--txt,#191919);word-break:break-word}',
    '.p3-row .tt.done{text-decoration:line-through;color:var(--txt-3,#a6a6a6)}',
    '.p3-row .du{font-size:11.5px;color:var(--txt-2,#7f7f7f);white-space:nowrap}',
    '.p3-row .du.late{color:#e64340}',
    '.p3-row .pr{width:6px;height:6px;border-radius:50%;background:var(--txt-3,#ccc);flex:0 0 auto}',
    '.p3-row .pr.hi{background:#e64340}.p3-row .pr.mid{background:#f5a623}',
    '.p3-row .del{border:0;background:none;color:var(--txt-3,#b2b2b2);cursor:pointer;font-size:14px;padding:2px 4px}',
    '.p3-add{display:flex;gap:6px;padding:10px 12px;border-bottom:1px solid var(--stroke,#eee);flex-wrap:wrap}',
    '.p3-add input[type=text]{flex:1 1 100%;height:34px;padding:0 9px;border:1px solid var(--stroke,#e7e7e7);border-radius:6px;background:var(--bg,#f7f7f7);color:var(--txt,#191919);font-size:13.5px;outline:none}',
    '.p3-add input[type=date]{height:32px;padding:0 6px;border:1px solid var(--stroke,#e7e7e7);border-radius:6px;background:var(--bg,#f7f7f7);color:var(--txt,#191919);font-size:12.5px}',
    '.p3-add select{height:32px;border:1px solid var(--stroke,#e7e7e7);border-radius:6px;background:var(--bg,#f7f7f7);color:var(--txt,#191919);font-size:12.5px}',
    '.p3-add .go{height:32px;padding:0 14px;border-radius:6px;border:1px solid var(--accent,#07c160);background:var(--accent,#07c160);color:#fff;font-size:13px;cursor:pointer}',
    '.p3-tabs{display:flex;gap:4px;padding:8px 12px 0}',
    '.p3-tabs b{font-size:12.5px;font-weight:500;padding:4px 10px;border-radius:4px;cursor:pointer;color:var(--txt-2,#7f7f7f);border:1px solid transparent}',
    '.p3-tabs b.on{background:rgba(7,193,96,.12);color:var(--accent,#07c160);border-color:rgba(7,193,96,.3)}',
    '.p3-foot{padding:9px 12px;border-top:1px solid var(--stroke,#eee);font-size:11.5px;color:var(--txt-3,#a6a6a6);display:flex;gap:10px;align-items:center}',
    '.p3-foot .sp{margin-left:auto}',
    '.p3-link{color:var(--accent-2,#576b95);cursor:pointer}',
    '.p3-dock-item{display:flex;align-items:center;gap:8px}',
    '.p3-dark .p3-box{background:#0f1725;border-color:rgba(255,255,255,.10)}',
    '.p3-dark .p3-mask{background:rgba(0,0,0,.55)}',
    '.p3-dark .p3-q input,.p3-dark .p3-add input[type=text],.p3-dark .p3-add input[type=date],.p3-dark .p3-add select{background:#141c2b;border-color:rgba(255,255,255,.12);color:#eaf0fb}',
    '/* v7：卡片上的「云端 / 本机」角标在浅色下加深，深色保持亮蓝 */',
    '.bk-nm .src{font-weight:600!important;letter-spacing:.02em!important;font-size:9.5px!important;padding:1px 5px!important;border-radius:5px!important;line-height:15px!important}',
    'html[data-cdtheme="light"] .bk-nm .src.cloud{color:#0a5fc0!important;background:#e6f1ff!important;border-color:#a4caf5!important}',
    'html[data-cdtheme="light"] .bk-nm .src.local{color:#5b6473!important;background:#f0f2f5!important;border-color:#dbe1e8!important}',
    'html[data-cdtheme="dark"] .bk-nm .src.cloud{color:#9edbff!important;background:rgba(40,150,235,.22)!important;border-color:rgba(75,175,248,.62)!important}',
    'html[data-cdtheme="dark"] .bk-nm .src.local{color:#a4b1c3!important;background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.18)!important}',
    '@media(max-width:520px){.p3-box{margin:6vh auto 0;max-height:82vh}.p3-q input{font-size:13px}}',
    '/* v8/v9：标签栏铺开换行，窄窗口（手机和电脑小窗）都不会把娱乐挤到屏幕外 */',
    '#tagBar{flex-wrap:wrap!important;overflow:visible!important;height:auto!important;row-gap:6px!important}',
    '#tagBar>*{flex:0 0 auto!important}',
    '/* v10：两列布局时卡片改为自适应高度，窄窗口里描述不再被切掉半行 */',
    '@media(max-width:1200px){#bmGrid{grid-auto-rows:auto!important}.bk{height:auto!important;min-height:132px}}',
    '/* v11：窄窗口的网址页抬头不许被挤成竖排，标题整块不压缩，放不下就换行 */',
    '@media(max-width:1220px){.bm-head{flex-wrap:wrap!important;row-gap:8px!important}.bm-title{flex:0 0 auto!important}.bm-title h2,.bm-title .cnt,#cdSync,.bm-title{white-space:nowrap!important}}'
  ].join('');
  var st = document.createElement('style');
  st.id = 'cdPlus3Css';
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  /* ---------------- 通用弹层 ---------------- */
  function modal(title, bodyHtml, footHtml) {
    closeModal();
    var m = document.createElement('div');
    m.className = maskCls(); m.id = 'p3mask';
    m.innerHTML = '<div class="p3-box"><div class="p3-hd"><b>' + esc(title) + '</b><button class="x" data-p3="close">×</button></div>'
      + '<div class="p3-bodywrap">' + bodyHtml + '</div>'
      + (footHtml ? '<div class="p3-foot">' + footHtml + '</div>' : '') + '</div>';
    m.addEventListener('click', function (e) {
      if (e.target === m || (e.target.closest && e.target.closest('[data-p3=close]'))) closeModal();
    });
    document.body.appendChild(m);
    return m;
  }
  function closeModal() { var m = document.getElementById('p3mask'); if (m) m.remove(); }

  /* ---------------- 一、全局命令面板 ---------------- */
  var newsCache = null, newsAt = 0;
  function newsItems() {
    var c = j('currency-desk.news.cache.v5', null);
    var out = [];
    if (c && c.list && c.list.length) {
      c.list.forEach(function (n) { out.push({ t: n.title || '', s: (n.source || '') + (n.date ? ' · ' + n.date : ''), u: n.url || '' }); });
      return out;
    }
    return out;
  }
  function briefItems() {
    var o = j(K.BRIEF, {}), out = [];
    Object.keys(o).forEach(function (d) {
      var arr = o[d] || [];
      arr.forEach(function (x) { out.push({ t: (x.t || x.title || '') + '', s: d, d: d }); });
    });
    return out;
  }
  function laterItems() {
    var a = j(K.LATER, []); return (Array.isArray(a) ? a : []).map(function (x) { return { t: x.t || x.title || x.url || '', s: x.url || '', u: x.url || '' }; });
  }

  var PL = null, plCur = 0, plRows = [];

  function cmdPalette() {
    if (PL) { PL.q.focus(); return; }
    var m = document.createElement('div');
    m.className = maskCls(); m.id = 'p3pl';
    m.innerHTML = '<div class="p3-box" style="margin-top:7vh">'
      + '<div class="p3-q"><input id="p3q" placeholder="搜收藏、备忘、待办、新闻、资料库…（输入 g 加关键词 = 直接打开对应收藏）" autocomplete="off"><span class="k">Esc 关闭</span></div>'
      + '<div class="p3-list" id="p3list"></div>'
      + '<div class="p3-foot"><span>↑↓ 选择　Enter 打开</span><span class="sp">Ctrl/⌘ + K 随时唤起</span></div></div>';
    m.addEventListener('mousedown', function (e) { if (e.target === m) killPalette(); });
    document.body.appendChild(m);
    PL = { el: m, q: m.querySelector('#p3q'), list: m.querySelector('#p3list') };
    PL.q.addEventListener('input', paintPalette);
    PL.q.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); killPalette(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); plCur = Math.min(plCur + 1, plRows.length - 1); markRow(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); plCur = Math.max(plCur - 1, 0); markRow(); }
      else if (e.key === 'Enter') { e.preventDefault(); runRow(plRows[plCur]); }
    });
    paintPalette();
    setTimeout(function () { PL && PL.q.focus(); }, 30);
  }
  function killPalette() { if (PL) { PL.el.remove(); PL = null; plRows = []; plCur = 0; } }

  function markRow() {
    if (!PL) return;
    [].forEach.call(PL.list.querySelectorAll('.p3-it'), function (el, i) { el.classList.toggle('cur', i === plCur); if (i === plCur) el.scrollIntoView({ block: 'nearest' }); });
  }

  function paintPalette() {
    if (!PL) return;
    var raw = PL.q.value.trim();
    var low = raw.toLowerCase();
    var rows = [];
    function add(sec, arr) { arr.slice(0, 6).forEach(function (r) { r.sec = sec; rows.push(r); }); }

    var bmList = bms().map(function (b) { return { t: b.title || host(b.url), s: (b.note || b.url || ''), ic: '🔗', tag: b.tag || '', act: 'open', url: b.url, id: b.id }; });
    var ntList = notes().map(function (n) { return { t: String(n.text || '').replace(/\s+/g, ' ').slice(0, 70), s: (n.tags || []).join(' '), ic: '📝', act: 'note', id: n.id }; });
    var tdList = (j(K.TODO, []) || []).map(function (t) { return { t: t.text, s: (t.done ? '已完成' : (t.due ? '截止 ' + t.due : '无期限')), ic: t.done ? '✔' : '○', act: 'todo' }; });

    if (/^g\s+/i.test(raw)) {
      var w = raw.replace(/^g\s+/i, '').toLowerCase();
      var hit = bmList.filter(function (b) { return (b.t + ' ' + b.s + ' ' + (b.url || '')).toLowerCase().indexOf(w) >= 0; });
      if (hit.length) { runRow({ act: 'open', url: hit[0].url }); killPalette(); return; }
      rows = [{ t: '没有匹配的收藏：' + w, s: '试试更短的关键词', ic: '?', act: 'none' }];
    } else {
      function filt(arr) { if (!low) return arr; return arr.filter(function (x) { return (x.t + ' ' + x.s).toLowerCase().indexOf(low) >= 0; }); }
      add('收藏', filt(bmList));
      add('备忘', filt(ntList));
      add('待办', filt(tdList));
      add('新闻', filt(newsItems()));
      add('资料库', filt(briefItems()));
      add('稍后读', filt(laterItems()));
    }

    plRows = rows; plCur = Math.min(plCur, Math.max(rows.length - 1, 0));
    if (!rows.length) { PL.list.innerHTML = '<div class="p3-empty">没有匹配的内容</div>'; return; }
    var html = '', lastSec = '';
    rows.forEach(function (r, i) {
      if (r.sec && r.sec !== lastSec) { html += '<div class="p3-sec">' + esc(r.sec) + '</div>'; lastSec = r.sec; }
      html += '<div class="p3-it' + (i === plCur ? ' cur' : '') + '" data-i="' + i + '">'
        + '<span class="p3-ic">' + (r.ic || '•') + '</span>'
        + '<span class="p3-tx"><b>' + esc(r.t) + '</b><i>' + esc(r.s) + '</i></span>'
        + (r.tag ? '<span class="p3-tag">' + esc(r.tag) + '</span>' : '')
        + '</div>';
    });
    PL.list.innerHTML = html;
    [].forEach.call(PL.list.querySelectorAll('.p3-it'), function (el) {
      el.addEventListener('click', function () { runRow(plRows[+el.dataset.i]); });
    });
  }

  function runRow(r) {
    if (!r) return;
    if (r.act === 'open' && r.url) { try { window.cdOpen ? window.cdOpen(r.url) : window.open(r.url, '_blank'); } catch (e) {} killPalette(); return; }
    if (r.act === 'note') { killPalette(); openMemoPanel(); return; }
    if (r.act === 'todo') { killPalette(); todoPanel(); return; }
    if (r.u) { try { window.cdOpen ? window.cdOpen(r.u) : window.open(r.u, '_blank'); } catch (e) {} killPalette(); return; }
    killPalette();
  }
  function openMemoPanel() {
    var b = document.querySelector('#cdMemoBtn');
    if (b) { b.click(); return; }
    var t = [].filter.call(document.querySelectorAll('.mtab-i'), function (e) { return /备忘/.test(e.textContent || ''); })[0];
    if (t) t.click();
  }

  /* ---------------- 二、回收站 ---------------- */
  function trash() { var t = j(K.TRASH, { bm: [], note: [] }); if (!t || !t.bm) t = { bm: [], note: [] }; if (!t.note) t.note = []; return t; }
  function saveTrash(t) { js(K.TRASH, t); purgeTrash(t); }
  function purgeTrash(t) {
    var now = Date.now(), ch = false;
    ['bm', 'note'].forEach(function (k) {
      var before = t[k].length;
      t[k] = t[k].filter(function (r) { return now - (r.at || 0) < 30 * DAY; });
      if (t[k].length !== before) ch = true;
    });
    if (ch) js(K.TRASH, t);
    return t;
  }
  function idOf(x) { return String(x && (x.id != null ? x.id : (x.url || x.text || ''))); }

  var lastSnap = null;
  function snapshot() { lastSnap = { bm: bms().map(idOf), note: notes().map(idOf) }; js(K.SNAP, lastSnap); }

  function watchDeletes() {
    var prev = j(K.SNAP, null);
    if (!prev) { snapshot(); return; }
    var cur = { bm: bms(), note: notes() };
    var curBmIds = cur.bm.map(idOf), curNoteIds = cur.note.map(idOf);
    var goneBm = (prev.bm || []).filter(function (id) { return curBmIds.indexOf(id) < 0; });
    var goneNote = (prev.note || []).filter(function (id) { return curNoteIds.indexOf(id) < 0; });
    if (goneBm.length || goneNote.length) {
      var t = purgeTrash(trash());
      var add = 0;
      /* 一次消失太多（多半是同步整体替换）就不进回收站，避免塞满 */
      if (goneBm.length <= 8) {
        prev.bmFull = prev.bmFull || {};
        goneBm.forEach(function (id) {
          var it = (prev.items && prev.items.bm || {})[id];
          if (it) { t.bm.unshift({ at: Date.now(), item: it }); add++; }
        });
      }
      if (goneNote.length <= 8) {
        goneNote.forEach(function (id) {
          var it = (prev.items && prev.items.note || {})[id];
          if (it) { t.note.unshift({ at: Date.now(), item: it }); add++; }
        });
      }
      if (add) js(K.TRASH, t);
      if (add) toast('已放入回收站 ' + add + ' 项');
    }
    snapshotWithItems();
  }
  function snapshotWithItems() {
    var items = { bm: {}, note: {} };
    bms().forEach(function (b) { items.bm[idOf(b)] = b; });
    notes().forEach(function (n) { items.note[idOf(n)] = n; });
    js(K.SNAP, { bm: Object.keys(items.bm), note: Object.keys(items.note), items: items });
  }

  function trashPanel() {
    var t = purgeTrash(trash());
    var n = t.bm.length + t.note.length;
    var body = '<div class="p3-list" style="padding:8px 12px 12px">';
    if (!n) body += '<div class="p3-empty">回收站是空的。删掉的收藏和备忘会在这里保留 30 天，随时能捡回来。</div>';
    if (t.bm.length) {
      body += '<div class="p3-sec">收藏（' + t.bm.length + '）</div>';
      t.bm.forEach(function (r, i) {
        body += '<div class="p3-row"><span class="p3-ic">🔗</span><span class="tt">' + esc(r.item.title || host(r.item.url)) + '<br><i style="font-style:normal;font-size:11.5px;color:var(--txt-3,#a6a6a6)">' + esc(r.item.url || '') + '</i></span>'
          + '<button class="p3-fc" data-rb="bm" data-i="' + i + '">恢复</button></div>';
      });
    }
    if (t.note.length) {
      body += '<div class="p3-sec">备忘（' + t.note.length + '）</div>';
      t.note.forEach(function (r, i) {
        body += '<div class="p3-row"><span class="p3-ic">📝</span><span class="tt">' + esc(String(r.item.text || '').slice(0, 80)) + '</span>'
          + '<button class="p3-fc" data-rb="note" data-i="' + i + '">恢复</button></div>';
      });
    }
    body += '</div>';
    var m = modal('回收站', body, '<span>保留 30 天，过期自动清理</span><span class="sp p3-link" data-p3="empty">清空回收站</span>');
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-rb]');
      if (b) { restoreOne(b.dataset.rb, +b.dataset.i); return; }
      if (e.target.closest && e.target.closest('[data-p3=empty]')) { js(K.TRASH, { bm: [], note: [] }); snapshotWithItems(); closeModal(); toast('回收站已清空'); }
    });
  }

  function restoreOne(kind, i) {
    var t = trash(), r = (t[kind] || [])[i];
    if (!r) return;
    if (kind === 'bm') {
      var arr = bms();
      arr.push(r.item);
      js(K.BM, arr);
    } else {
      var arr2 = notes();
      arr2.push(r.item);
      js(K.NOTE, arr2);
    }
    t[kind].splice(i, 1);
    js(K.TRASH, t);
    snapshotWithItems();
    closeModal();
    toast('已恢复，正在刷新…');
    setTimeout(function () { location.reload(); }, 700);
  }

  /* ---------------- 三、待办 ---------------- */
  function todos() { var a = j(K.TODO, []); return Array.isArray(a) ? a : []; }
  function saveTodos(a) { js(K.TODO, a); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function endOfWeek() { var d = new Date(); var k = (d.getDay() + 6) % 7; d.setDate(d.getDate() + (6 - k)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  var tdTab = 'today';

  function todoPanel() {
    var m = modal('待办', buildTodoBody(), '<span>今天 ' + countTodo('today') + ' 项 · 本周 ' + countTodo('week') + ' 项</span><span class="sp p3-link" data-p3="all">查看全部</span>');
    m.addEventListener('click', function (e) {
      var del = e.target.closest && e.target.closest('[data-td=del]');
      if (del) { var a = todos(); a.splice(+del.dataset.i, 1); saveTodos(a); repaintTodo(); return; }
      var tab = e.target.closest && e.target.closest('[data-td=tab]');
      if (tab) { tdTab = tab.dataset.v; repaintTodo(); return; }
      if (e.target.closest && e.target.closest('[data-p3=all]')) { tdTab = 'all'; repaintTodo(); return; }
      var done = e.target.closest && e.target.closest('.cb');
      if (done) {
        var a2 = todos(); var it = a2[+done.dataset.i];
        if (it) { it.done = done.checked; saveTodos(a2); setTimeout(repaintTodo, 200); }
      }
    });
    m.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'p3pr') { /* noop */ }
    });
    var addBtn = m.querySelector('#p3tdGo');
    if (addBtn) addBtn.addEventListener('click', function () {
      var q = m.querySelector('#p3tdTxt').value.trim();
      if (!q) { m.querySelector('#p3tdTxt').focus(); return; }
      var due = m.querySelector('#p3tdDue').value || '';
      var pr = m.querySelector('#p3tdPr').value || 'lo';
      var a = todos();
      a.unshift({ id: 't' + Date.now(), text: q, due: due, prio: pr, done: false, created: Date.now() });
      saveTodos(a);
      m.querySelector('#p3tdTxt').value = '';
      repaintTodo();
    });
    var txt = m.querySelector('#p3tdTxt');
    if (txt) txt.addEventListener('keydown', function (e) { if (e.key === 'Enter') addBtn.click(); });
  }

  function countTodo(scope) {
    var list = todos().filter(function (t) { return !t.done; });
    if (scope === 'today') return list.filter(function (t) { return t.due && t.due <= todayStr(); }).length;
    if (scope === 'week') return list.filter(function (t) { return t.due && t.due <= endOfWeek(); }).length;
    return list.length;
  }

  function buildTodoBody() {
    var all = todos();
    var scope = tdTab;
    var list = all.filter(function (t) {
      if (scope === 'all') return true;
      if (scope === 'today') return t.due && t.due <= todayStr() && !t.done;
      if (scope === 'week') return t.due && t.due <= endOfWeek() && !t.done;
      if (scope === 'undone') return !t.done;
      return true;
    }).sort(function (x, y) { if (!!x.done !== !!y.done) return x.done ? 1 : -1; return (x.due || '9999') < (y.due || '9999') ? -1 : 1; });

    var h = '<div class="p3-tabs">'
      + ['today:今天', 'week:本周', 'undone:未完成', 'all:全部'].map(function (x) { var kv = x.split(':'); return '<b data-td="tab" data-v="' + kv[0] + '" class="' + (scope === kv[0] ? 'on' : '') + '">' + kv[1] + '</b>'; }).join('')
      + '</div>'
      + '<div class="p3-add"><input type="text" id="p3tdTxt" placeholder="要做什么？回车即添加">'
      + '<input type="date" id="p3tdDue" value="' + todayStr() + '">'
      + '<select id="p3tdPr"><option value="lo">普通</option><option value="mid">重要</option><option value="hi">紧急</option></select>'
      + '<button class="go" id="p3tdGo">添加</button></div>'
      + '<div class="p3-list" style="padding:0 4px 10px">';
    if (!list.length) h += '<div class="p3-empty">这个视图里没有待办。<br>写一条，回车就存下来了。</div>';
    list.forEach(function (t) {
      var idx = all.indexOf(t);
      var late = !t.done && t.due && t.due < todayStr();
      h += '<div class="p3-row"><input type="checkbox" class="cb" data-i="' + idx + '"' + (t.done ? ' checked' : '') + '>'
        + '<span class="pr ' + (t.prio === 'hi' ? 'hi' : t.prio === 'mid' ? 'mid' : '') + '"></span>'
        + '<span class="tt' + (t.done ? ' done' : '') + '">' + esc(t.text) + '</span>'
        + (t.due ? '<span class="du' + (late ? ' late' : '') + '">' + (late ? '逾期 ' : '') + t.due.slice(5) + '</span>' : '')
        + '<button class="del" data-td="del" data-i="' + idx + '">×</button></div>';
    });
    h += '</div>';
    return h;
  }

  function repaintTodo() {
    var m = document.getElementById('p3mask');
    if (!m) return;
    var box = m.querySelector('.p3-bodywrap');
    if (box) box.innerHTML = buildTodoBody();
    var foot = m.querySelector('.p3-foot');
    if (foot) foot.innerHTML = '<span>今天 ' + countTodo('today') + ' 项 · 本周 ' + countTodo('week') + ' 项</span><span class="sp p3-link" data-p3="all">查看全部</span>';
    var addBtn = m.querySelector('#p3tdGo');
    if (addBtn) addBtn.addEventListener('click', function () {
      var q = m.querySelector('#p3tdTxt').value.trim();
      if (!q) { m.querySelector('#p3tdTxt').focus(); return; }
      var a = todos(); a.unshift({ id: 't' + Date.now(), text: q, due: m.querySelector('#p3tdDue').value || '', prio: m.querySelector('#p3tdPr').value || 'lo', done: false, created: Date.now() });
      saveTodos(a); m.querySelector('#p3tdTxt').value = ''; repaintTodo();
    });
    var txt = m.querySelector('#p3tdTxt');
    if (txt) txt.addEventListener('keydown', function (e) { if (e.key === 'Enter') addBtn.click(); });
  }

  /* ---------------- 四、本机 / 云端筛选 ---------------- */
  var FIL = g(K.FIL, 'all') || 'all';
  function cloudIdsFrom() {
    /* 云端整份文档 = 上次 push 成功的时间点；此后新增的都还只在本机 */
    return pushAt();
  }
  function isCloud(b) {
    if (b && b.src === 'cloud') return true;
    var t = cloudIdsFrom();
    if (!t) return false;
    var c = b && b.created;
    if (!c) return false;
    if (typeof c === 'string') c = Date.parse(c) || 0;
    return c <= t;
  }
  function applyFilter() {
    var grid = document.getElementById('bmGrid');
    if (!grid) return;
    var map = {}, arr = bms();
    arr.forEach(function (b) { map[String(b.id)] = b; });
    [].forEach.call(grid.querySelectorAll('.bk'), function (card) {
      var it = map[String(card.dataset.id)];
      var show = true;
      if (FIL !== 'all' && it) {
        var c = isCloud(it);
        if (FIL === 'cloud') show = c;
        else if (FIL === 'local') show = !c;
      }
      card.style.display = show ? '' : 'none';
    });
  }
  function filterBar() {
    var host = document.getElementById('tagBar');
    if (!host) host = document.querySelector('.bm-tools') || document.querySelector('.card.bm');
    if (!host || document.getElementById('p3fil')) return;
    var bar = document.createElement('div');
    bar.className = 'p3-filter'; bar.id = 'p3fil';
    bar.innerHTML = '<span>来源</span>'
      + [['all', '全部'], ['local', '仅本机'], ['cloud', '已在云端']].map(function (x) {
        return '<button class="p3-fc' + (FIL === x[0] ? ' on' : '') + '" data-fil="' + x[0] + '">' + x[1] + '</button>';
      }).join('')
      + '<span id="p3filTip"></span>';
    host.parentNode.insertBefore(bar, host.nextSibling);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-fil]');
      if (!b) return;
      FIL = b.dataset.fil; s(K.FIL, FIL);
      [].forEach.call(bar.querySelectorAll('[data-fil]'), function (x) { x.classList.toggle('on', x.dataset.fil === FIL); });
      tipFilter(); applyFilter();
    });
    tipFilter();
  }
  function tipFilter() {
    var tip = document.getElementById('p3filTip');
    if (!tip) return;
    if (FIL === 'cloud' && !pushAt()) tip.textContent = '还没同步过，云端暂时是空的';
    else if (FIL === 'local' && pushAt()) tip.textContent = '上次同步之后新增的会出现在这里';
    else tip.textContent = '';
  }

  /* ---------------- 五、剪贴板一键入库 ---------------- */
  function urlIn(txt) {
    var m = String(txt || '').match(/https?:\/\/[^\s"'<>）)]+/i);
    return m ? m[0].replace(/[.,;]+$/, '') : '';
  }
  function addBm(url) {
    var arr = bms();
    var exists = arr.some(function (b) { return String(b.url || '').replace(/\/$/, '') === url.replace(/\/$/, ''); });
    if (exists) { toast('这个网址已经在收藏里了'); return; }
    arr.push({ id: 'u' + Date.now(), title: host(url), url: url, note: '从剪贴板添加', tag: '其他', created: Date.now() });
    js(K.BM, arr);
    snapshotWithItems();
    toast('已加入收藏，刷新后可见');
    setTimeout(function () { location.reload(); }, 900);
  }
  function hookPaste() {
    document.addEventListener('paste', function (e) {
      var t = '';
      try { t = (e.clipboardData || window.clipboardData).getData('text'); } catch (err) {}
      var u = urlIn(t);
      if (!u) return;
      offer(u);
    }, true);
  }
  function offer(u) {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:9500;background:var(--card,#fff);color:var(--txt,#191919);border:1px solid var(--stroke,#e7e7e7);border-radius:8px;box-shadow:0 10px 30px -18px rgba(0,0,0,.5);padding:10px 12px;font-size:13px;display:flex;align-items:center;gap:8px;max-width:92vw;font-family:var(--font)';
    box.innerHTML = '<span style="max-width:56vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(u) + '</span>'
      + '<button class="p3-fc" data-a="add" style="border-color:var(--accent,#07c160);color:var(--accent,#07c160)">添加到收藏</button>'
      + '<button class="p3-fc" data-a="no">不用</button>';
    document.body.appendChild(box);
    var tm = setTimeout(function () { box.remove(); }, 9000);
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]');
      if (!b) return;
      clearTimeout(tm);
      if (b.dataset.a === 'add') addBm(u);
      box.remove();
    });
  }

  /* ---------------- 六、自动同步 ---------------- */
  var syncTimer = null, lastHash = '', syncing = false;
  function signedIn() { try { return typeof window.cdSignedIn === 'function' ? window.cdSignedIn() : false; } catch (e) { return false; } }
  function hashState() {
    var t = [K.BM, K.NOTE, K.TAGS].map(function (k) { return g(k, '').length + ':' + g(k, '').slice(-40); }).join('|');
    return t;
  }
  function kickSync(why) {
    if (!signedIn() || syncing) return;
    if (typeof window.cdSync === 'undefined' || !window.cdSync) return;
    syncing = true;
    var p = null;
    try { p = (window.cdSync.push || window.cdSync.syncNow)(); } catch (e) { syncing = false; return; }
    Promise.resolve(p).then(function () {
      syncing = false; lastHash = hashState(); applyFilter(); tipFilter();
    }).catch(function () { syncing = false; });
  }
  function autoSync() {
    lastHash = hashState();
    setInterval(function () {
      if (!signedIn()) return;
      var h = hashState();
      if (h === lastHash) return;
      lastHash = h;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function () { kickSync('change'); }, 1200);
    }, 2500);
    /* 回到页面时拉一次，超过 60 秒才拉，避免来回切标签狂请求 */
    function pullIfStale() {
      if (!signedIn() || document.hidden) return;
      var last = parseInt(g(K.LASTPULL, '0'), 10) || 0;
      if (Date.now() - last < 60000) return;
      s(K.LASTPULL, String(Date.now()));
      try { if (window.cdSync && window.cdSync.pull) Promise.resolve(window.cdSync.pull()).then(function () { applyFilter(); }); } catch (e) {}
    }
    document.addEventListener('visibilitychange', pullIfStale);
    window.addEventListener('focus', pullIfStale);
    setTimeout(pullIfStale, 4000);
  }

  /* ---------------- 工具坞入口 ---------------- */
  function dockHook() {
    var panel = document.querySelector('.cd-dock-panel');
    if (!panel || panel.querySelector('[data-p3dock]')) { if (panel) decorate(panel); return; }
    decorate(panel);
  }
  function refreshDockCount() {
    var el = document.querySelector('[data-p3cnt]');
    var sub = document.querySelector('[data-p3sub]');
    var tr = document.querySelector('[data-p3trash]');
    var n = countTodo('today'), w = countTodo('week');
    if (el) {
      el.textContent = n ? String(n) : '';
      el.style.cssText = n ? 'display:inline-block;min-width:15px;text-align:center;margin-left:5px;font-size:11px;line-height:14px;border-radius:8px;background:var(--accent,#07c160);color:#fff;padding:0 4px;vertical-align:1px' : '';
    }
    if (sub) sub.textContent = n ? '今天 ' + n + ' 项，本周还有 ' + w + ' 项' : '今天该做的事、截止日与优先级';
    if (tr) { var t = trash(); var c = t.bm.length + t.note.length; tr.textContent = c ? '回收站里 ' + c + ' 项，30 天内能捡回来' : '删掉的收藏和备忘，30 天内能捡回来'; }
  }
  function decorate(panel) {
    if (panel.querySelector('[data-p3do]')) return;
    var body = panel.querySelector('.cd-dock-body') || panel;
    var box = document.createElement('div');
    box.dataset.p3dock = '1';
    box.innerHTML = ''
      + '<button class="cd-act" data-p3do="todo"><span class="ico info">✅</span><span class="txt"><b>待办<span data-p3cnt></span></b><i data-p3sub>今天该做的事、截止日与优先级</i></span></button>'
      + '<button class="cd-act" data-p3do="trash"><span class="ico info">🗑</span><span class="txt"><b>回收站</b><i data-p3trash>删掉的收藏和备忘，30 天内能捡回来</i></span></button>'
      + '<button class="cd-act" data-p3do="palette"><span class="ico info">🔍</span><span class="txt"><b>命令面板</b><i>收藏、备忘、待办、新闻一次搜完（Ctrl+K）</i></span></button>';
    if (body.firstChild) body.insertBefore(box, body.firstChild); else body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-p3do]');
      if (!b) return;
      if (b.dataset.p3do === 'todo') todoPanel();
      else if (b.dataset.p3do === 'trash') trashPanel();
      else cmdPalette();
    });
  }

  /* ---------------- 手机「我的」页入口 ---------------- */
  function addMeCard(page) {
    if (page.querySelector('#p3me')) return;
    var card = document.createElement('div');
    card.className = 'card me-group';
    card.id = 'p3me';
    card.innerHTML = '<div class="me-head">顺手工具</div>'
      + '<div class="me-row" data-p3me="todo"><span class="tx2"><b>待办<span data-p3mecnt></span></b><i data-p3mesub>今天该做的事、截止日与优先级</i></span><span class="go">›</span></div>'
      + '<div class="me-row" data-p3me="trash"><span class="tx2"><b>回收站</b><i data-p3metrash>删掉的收藏和备忘，30 天内能捡回来</i></span><span class="go">›</span></div>'
      + '<div class="me-row" data-p3me="palette"><span class="tx2"><b>命令面板</b><i>收藏、备忘、待办、新闻一起搜（桌面 Ctrl+K）</i></span><span class="go">›</span></div>';
    page.insertBefore(card, page.firstChild);
    card.addEventListener('click', function (e) {
      var r = e.target.closest && e.target.closest('[data-p3me]');
      if (!r) return;
      if (r.dataset.p3me === 'todo') todoPanel();
      else if (r.dataset.p3me === 'trash') trashPanel();
      else cmdPalette();
    });
    refreshMeCount();
  }
  function meHook() {
    var host = document.querySelector('[data-for="cdAuth"]');
    var page = host && host.closest('.mpage');
    if (!page) return;
    /* 我的页每次切换都会重绘，这里盯着它，重绘后立刻把入口补回去 */
    if (!page.__p3obs) {
      page.__p3obs = 1;
      try { new MutationObserver(function () { if (!page.querySelector('#p3me')) addMeCard(page); }).observe(page, { childList: true }); } catch (e) {}
    }
    addMeCard(page);
  }
  function refreshMeCount() {
    var c1 = document.querySelector('[data-p3mecnt]'), s1 = document.querySelector('[data-p3mesub]'), t1 = document.querySelector('[data-p3metrash]');
    var n = countTodo('today'), w = countTodo('week');
    if (c1) { c1.textContent = n ? String(n) : ''; c1.style.cssText = n ? 'display:inline-block;min-width:15px;text-align:center;margin-left:5px;font-size:11px;line-height:14px;border-radius:8px;background:var(--accent,#07c160);color:#fff;padding:0 4px;vertical-align:1px' : ''; }
    if (s1) s1.textContent = n ? '今天 ' + n + ' 项，本周还有 ' + w + ' 项' : '今天该做的事、截止日与优先级';
    if (t1) { var t = trash(); var k = t.bm.length + t.note.length; t1.textContent = k ? '回收站里 ' + k + ' 项，30 天内能捡回来' : '删掉的收藏和备忘，30 天内能捡回来'; }
  }

  /* ---------------- 离线提示 ---------------- */
  var offChip = null;
  function offlineWatch() {
    function paint() {
      var off = !navigator.onLine;
      if (off && !offChip) {
        offChip = document.createElement('div');
        offChip.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:15000;background:var(--card,#fff);color:var(--txt-2,#7f7f7f);border:1px solid var(--stroke,#e7e7e7);border-radius:6px;padding:5px 9px;font-size:11.5px;box-shadow:0 6px 18px -12px rgba(0,0,0,.5);font-family:var(--font)';
        offChip.textContent = '离线中 · 已用本地缓存，联网后自动同步';
        document.body.appendChild(offChip);
      } else if (!off && offChip) { offChip.remove(); offChip = null; }
    }
    window.addEventListener('online', function () { paint(); kickSync('online'); });
    window.addEventListener('offline', paint);
    setTimeout(paint, 1500);
  }

  /* ---------------- 启动 ---------------- */
  function keyhook(e) {
    /* 应用自己也监听 Ctrl+K（document 捕获阶段）会同时抢焦点：这里放到 window 捕获阶段，
       抢在它前面拦下，避免两个搜索框一起弹。 */
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation(); else e.stopPropagation();
      cmdPalette();
    } else if (e.key === 'Escape' && PL) {
      if (e.stopImmediatePropagation) e.stopImmediatePropagation(); else e.stopPropagation();
      killPalette();
    }
  }

  /* ---------------- 一次性补几家常看站点 ---------------- */
  function normU(u) {
    return String(u || '').toLowerCase().replace(/https?:\/\//, '').replace(/\/+$/, '').replace(/^www\./, '');
  }
  var SEED = [
    { title: 'Facebook', url: 'https://www.facebook.com', note: '海外社交主页，看动态和公共主页。', tag: '娱乐' },
    { title: 'Messenger', url: 'https://www.messenger.com', note: 'Facebook 私信网页版，不用装客户端。', tag: '娱乐' },
    { title: 'Telegram', url: 'https://web.telegram.org', note: '纸飞机网页版，频道与文件传输都稳。', tag: '工具' },
    { title: 'WhatsApp', url: 'https://web.whatsapp.com', note: '扫码登录的网页版，海外沟通用。', tag: '生活' },
    { title: 'Instagram', url: 'https://www.instagram.com', note: '图片与短视频，看海外账号动态。', tag: '娱乐' },
    { title: 'X (Twitter)', url: 'https://x.com', note: '实时资讯与行业账号，消息最快。', tag: '资讯' },
    { title: 'YouTube', url: 'https://www.youtube.com', note: '视频检索与教程，可开字幕。', tag: '娱乐' },
    { title: 'Discord', url: 'https://discord.com/app', note: '社群与语音频道网页版。', tag: '工具' }
  ];
  function seedSites() {
    var flag = 'currency-desk.seed7.v1';
    if (g(flag, '') === 'ok') return;
    var arr = bms();
    var have = arr.map(function (x) { return normU(x.url); });
    var added = 0, now = Date.now();
    for (var i = 0; i < SEED.length; i++) {
      var it = SEED[i];
      if (have.indexOf(normU(it.url)) >= 0) continue;
      arr.unshift({
        id: 'b' + (now + i) + Math.random().toString(36).slice(2, 6),
        title: it.title, url: it.url, note: it.note, tag: it.tag,
        fav: false, created: now + i
      });
      added++;
    }
    s(flag, 'ok');
    if (added) {
      js(K.BM, arr);
      setTimeout(function () { try { location.reload(); } catch (e) {} }, 500);
    }
  }

  /* 窄窗口（电脑小窗口 / 缩放后）让网址页抬头自动换行，标题和新增按钮都不被挤裁 */
  function headFit() {
    var h = document.querySelector('.bm-head');
    if (!h) return;
    var t = document.querySelector('.bm-title');
    var narrow = window.innerWidth <= 1220;
    try {
      if (narrow) {
        h.style.setProperty('flex-wrap', 'wrap', 'important');
        h.style.setProperty('row-gap', '10px', 'important');
        if (t) t.style.setProperty('flex', '0 0 auto', 'important');
      } else {
        h.style.removeProperty('flex-wrap');
        h.style.removeProperty('row-gap');
        if (t) t.style.removeProperty('flex');
      }
    } catch (e) {}
  }

  function boot() {
    seedSites();
    headFit();
    window.addEventListener('resize', function () { headFit(); });
    purgeTrash(trash());
    snapshotWithItems();
    hookPaste();
    autoSync();
    offlineWatch();
    filterBar();
    applyFilter();
    window.addEventListener('keydown', keyhook, true);
    setInterval(function () {
      watchDeletes();
      headFit();
      dockHook();
      refreshDockCount();
      meHook();
      refreshMeCount();
      filterBar();
      applyFilter();
      var msg = document.querySelector('.cd-memo-msg');
    }, 2000);
    /* 卡片重新渲染后自动重新套用筛选 */
    var grid = document.getElementById('bmGrid');
    if (grid) new MutationObserver(function () { applyFilter(); }).observe(grid, { childList: true });
    var bodyObs = new MutationObserver(function () { dockHook(); });
    try { bodyObs.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
