/* 多设备同步：登录后把 收藏 / 标签 / 备忘 / 排序 / 常用 上云并双向同步
   规则：
   - 只有登录后才工作，未登录一切照旧只在本机
   - 首次同步某类数据：云端有就下载，云端没有就上传本机（不会互相覆盖）
   - 之后按服务端 updated_at 后写胜，20 秒拉一次，本地改动 3 秒内推上去
   - 拉下来有新内容时：备忘走热刷新，其它键重载页面（避开正在输入/弹层打开） */
(function () {
  if (window.cdSync) return;

  var TB = 'sync_docs';
  var AUTH_KEY = 'currency-desk.auth.v1';
  var META_KEY = 'currency-desk.sync.meta.v1';
  var SEEN_KEY = 'currency-desk.sync.seen.v1';
  var OWNER_KEY = 'currency-desk.sync.owner.v1';
  var AT_KEY = 'currency-desk.sync.at.v1';
  var ERR_KEY = 'currency-desk.sync.err.v1';
  var PULL_MS = 20000;
  var SCAN_MS = 3000;

  var KEYS = [
    'currency-desk.bookmarks.v2',
    'currency-desk.tags.v1',
    'currency-desk.memo.v1',
    'currency-desk.order.v1',
    'currency-desk.favs.v1',
    'currency-desk.notes.v1',
    'currency-desk.todo.v1',
    'currency-desk.removed-shared.v1'
  ];

  var MEMO_KEYS = ['currency-desk.notes.v1', 'currency-desk.memo.v1'];
  var KEY_LABEL = { 'currency-desk.notes.v1': '备忘' };

  var pulling = false;
  var pushing = false;
  var lastPull = 0;
  var pending = null;
  var pendingMemoOnly = false;
  var timer = null;

  function cfg() {
    var c = window.CLOUD || {};
    return { url: String(c.url || '').replace(/\/+$/, ''), key: String(c.key || '') };
  }

  function sess() {
    try {
      var o = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      if (!o || !o.access_token) return null;
      return o;
    } catch (e) { return null; }
  }

  function jget(k, d) {
    try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function jset(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function meta() { return jget(META_KEY, {}) || {}; }
  function seen() { return jget(SEEN_KEY, {}) || {}; }

  /* 时间戳统一转毫秒再比：云端返回 +00:00 格式，本地是 Z 格式，直接比字符串会错 */
  function ts(s) {
    if (!s) return 0;
    var v = Date.parse(s);
    return isNaN(v) ? 0 : v;
  }

  function say(t) {
    if (typeof window.toast === 'function') { try { window.toast(t); return; } catch (e) {} }
  }

  /* 备忘并集：按 id 去重，同 id 取文本更长的那个 */
  /* 书签并集：按网址去重，本机字段优先，云端独有的补进来。
     宁可在本机多留一条，也不能让刚添加的网址被云端旧清单冲掉。 */
  function mergeBookmarks(localStr, cloudStr) {
    var A = null, B = null;
    try { A = JSON.parse(localStr); } catch (e) { return null; }
    try { B = JSON.parse(cloudStr); } catch (e) { return null; }
    if (!Array.isArray(A) || !Array.isArray(B)) return null;
    if (!B.length && A.length) return JSON.stringify(A);
    var out = [], seen = {};
    function norm(u) { return String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, ''); }
    function add(x) {
      if (!x || !x.url) return;
      var k = norm(x.url);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(x);
    }
    A.forEach(add);
    B.forEach(add);
    /* 云端已经有同一条网址的，角标就该是「云端」：
       否则即便推上去了，本机那份仍标着「本机」，看着像没同步 */
    var cloudKeys = {};
    B.forEach(function (x) { if (x && x.url) cloudKeys[norm(x.url)] = 1; });
    out.forEach(function (x) { if (x && x.url && cloudKeys[norm(x.url)]) x.src = 'cloud'; });
    return JSON.stringify(out);
  }

  function mergeNotes(localStr, cloudStr) {    try {
      var a = JSON.parse(localStr || '[]');
      var b = JSON.parse(cloudStr || '[]');
      if (!Array.isArray(a) || !Array.isArray(b)) return null;
      var map = {};
      var out = [];
      b.concat(a).forEach(function (n) {
        if (!n || !n.text) return;
        var id = n.id || ('m' + (n.created || 0) + '_' + String(n.text).slice(0, 8));
        if (map[id]) {
          if (String(n.text).length > String(map[id].text).length) map[id].text = n.text;
          return;
        }
        var copy = {};
        for (var kk in n) if (Object.prototype.hasOwnProperty.call(n, kk)) copy[kk] = n[kk];
        copy.id = id;
        map[id] = copy;
        out.push(copy);
      });
      return JSON.stringify(out);
    } catch (e) { return null; }
  }

  function api(path, opts) {
    var c = cfg();
    var s = sess();
    if (!c.url || !c.key || !s) return Promise.reject(new Error('未登录'));
    var h = Object.assign({
      apikey: c.key,
      Authorization: 'Bearer ' + s.access_token
    }, (opts && opts.headers) || {});
    return fetch(c.url + '/rest/v1/' + path, Object.assign({ cache: 'no-store' }, opts, { headers: h }))
      .then(function (r) {
        if (r.status === 401 && window.cdAuth) {
          return window.cdAuth.refresh().then(function () { return api(path, opts); })
            .catch(function (e) {
              /* 续期也失败：票据废了，交给 auth 打过期标记并在界面上提示重新登录 */
              try { if (window.cdAuth.expire) window.cdAuth.expire(); } catch (x) {}
              throw e;
            });
        }
        if (!r.ok) {
          return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 120)); });
        }
        return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
      });
  }

  /* ---------- 拉取 ---------- */
  var pullPromise = null;
  function pull() {
    if (!sess()) return Promise.resolve(0);
    /* 同一时刻只跑一次，调用方拿到的都是这一次的结果（打开备忘弹层时要等得到） */
    if (pulling) return pullPromise || Promise.resolve(0);
    pulling = true;
    lastPull = Date.now();
    pullPromise = api(TB + '?select=doc_key,payload,updated_at', { method: 'GET', headers: {} })
      .then(function (rows) {
        var m = meta();
        var sn = seen();
        var changed = 0;
        var keysChanged = [];
        (rows || []).forEach(function (r) {
          var k = r.doc_key;
          if (KEYS.indexOf(k) < 0) return;
          var cloud = typeof r.payload === 'string' ? r.payload : (r.payload == null ? null : JSON.stringify(r.payload));
          var local = localStorage.getItem(k);
          if (cloud == null) return;
          var cloudMs = ts(r.updated_at);
          var mineMs = ts(m[k]);
          if (cloud === local) {
            if (cloudMs > mineMs) { m[k] = r.updated_at; }
            sn[k] = cloud;
            return;
          }
          /* 本机这条还有没推上去的改动（和上次同步基线不一样）：先别拿云端盖掉，等推送完成 */
          if (sn[k] !== undefined && sn[k] !== local && local != null) return;
          /* 最后一道闸：云端是空的、本机还有内容，说明本机那次根本没写进云，
             不能反过来把本机清空（宁可在本机多留一份，也不让人丢内容） */
          if (MEMO_KEYS.indexOf(k) >= 0 && local) {
            try {
              var lArr = JSON.parse(local);
              var cArr = JSON.parse(cloud);
              if (Array.isArray(lArr) && Array.isArray(cArr) && lArr.length > 0 && cArr.length === 0) {
                /* 清掉这条基线，下一轮扫描会重新推一次，直到云端真的有内容为止 */
                try { var sn3 = seen(); delete sn3[k]; jset(SEEN_KEY, sn3); } catch (e) {}
                say('备忘还没上云，已先留在本机，稍后自动重试');
                return;
              }
            } catch (e) {}
          }
          if (!mineMs || cloudMs > mineMs) {
            /* 书签也做并集：本机刚加的、还没来得及上云的那条，
               不能因为云端还是旧清单就被抹掉（这是"加了网址、刷新后不见"的根因） */
            if (k === 'currency-desk.bookmarks.v2' && local != null && cloud) {
              var mx = mergeBookmarks(local, cloud);
              if (mx != null && mx !== local) {
                try { localStorage.setItem(k, mx); } catch (e) {}
                m[k] = r.updated_at;
                /* 基线留在云端那版：本机比它多，下一轮扫描会把这版推上去 */
                sn[k] = cloud;
                changed++;
                keysChanged.push(k);
                return;
              }
              if (mx === local) { m[k] = r.updated_at; sn[k] = cloud; return; }
            }
            /* 备忘首次同步：两台设备可能各有一条没上过云，做成并集再推，避免一边被覆盖掉 */
            if (!mineMs && k === 'currency-desk.notes.v1' && local != null) {
              var mergedNotes = mergeNotes(local, cloud);
              if (mergedNotes != null && mergedNotes !== cloud) {
                try { localStorage.setItem(k, mergedNotes); } catch (e) {}
                m[k] = r.updated_at;
                sn[k] = cloud;
                changed++;
                keysChanged.push(k);
                return;
              }
            }
            try { localStorage.setItem(k, cloud); } catch (e) {}
            m[k] = r.updated_at;
            sn[k] = cloud;
            changed++;
            keysChanged.push(k);
          }
        });
        jset(META_KEY, m);
        jset(SEEN_KEY, sn);
        jset(AT_KEY, Date.now());
        if (changed) afterPull(keysChanged);
        return changed;
      })
      .catch(function () { return 0; })
      .then(function (n) { pulling = false; pullPromise = null; return n; });
    return pullPromise;
  }

  function busyInput() {
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    var marks = ['#cdMemoMask', '#cdRestoreMask', '#cdAuthMask', '#cdUpdMask', '#cdCityPop'];
    for (var i = 0; i < marks.length; i++) {
      var el = document.querySelector(marks[i]);
      if (el && (el.classList.contains('on') || el.classList.contains('show') || !el.hidden)) {
        if (el.id === 'cdCityPop' && el.hidden) continue;
        return true;
      }
    }
    return false;
  }

  var MEMO_KEYS = ['currency-desk.notes.v1', 'currency-desk.memo.v1'];
  function afterPull(keys) {    var hasMemo = false;
    var onlyMemo = true;
    (keys || []).forEach(function (k) {
      if (MEMO_KEYS.indexOf(k) >= 0) hasMemo = true; else onlyMemo = false;
    });
    /* 备忘改动：热刷新列表即可，不用整页重载（避免打断正在输入的内容） */
    if (hasMemo && typeof window.cdMemoRefresh === 'function') {
      try { window.cdMemoRefresh(); } catch (e) {}
    }
    if (busyInput()) { pending = true; pendingMemoOnly = onlyMemo; return; }
    if (onlyMemo) { say('备忘录已同步'); return; }
    say('已同步最新数据，正在刷新…');
    setTimeout(function () { location.reload(); }, 900);
  }

  function flushPending() {
    if (!pending) return;
    var onlyMemo = pendingMemoOnly;
    pending = null; pendingMemoOnly = false;
    if (onlyMemo) {
      if (typeof window.cdMemoRefresh === 'function') { try { window.cdMemoRefresh(); } catch (e) {} }
      say('备忘录已同步');
      return;
    }
    say('已同步最新数据，正在刷新…');
    setTimeout(function () { location.reload(); }, 600);
  }

  /* ---------- 推送 ----------
     返回 Promise<boolean>：true 表示本机改动已经在云上了（含本来就没改动的空推） */
  var pushPromise = null;
  function scan() {
    if (!sess()) return Promise.resolve(false);
    if (pushing) return pushPromise || Promise.resolve(false);
    var sn = seen();
    var m = meta();
    var rows = [];
    var now = new Date().toISOString();
    KEYS.forEach(function (k) {
      var v = localStorage.getItem(k);
      if (v == null) return;
      if (sn[k] === v) return;
      /* 新设备/新账号第一次同步：本机空数据不能拿去覆盖云端，否则云上内容会被清空 */
      if (v === '[]' && sn[k] === undefined) return;
      rows.push({ doc_key: k, payload: v, updated_at: now });
    });
    if (!rows.length) return Promise.resolve(true);
    pushing = true;
    pushPromise = api(TB + '?on_conflict=user_id,doc_key', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(rows)
    }).then(function () {
      var sn2 = seen();
      rows.forEach(function (r) {
        sn2[r.doc_key] = r.payload;
        m[r.doc_key] = r.updated_at;
      });
      jset(SEEN_KEY, sn2);
      jset(META_KEY, m);
      jset(AT_KEY, Date.now());
      try { localStorage.removeItem(ERR_KEY); } catch (e) {}
      return true;
    }).catch(function (e) {
      /* 把失败原因留下来，界面上能说清是权限、登录过期还是网络 */
      try { localStorage.setItem(ERR_KEY, String(e && e.message ? e.message : e).slice(0, 200)); } catch (x) {}
      return false;
    })
      .then(function (ok) { pushing = false; pushPromise = null; return ok; });
    return pushPromise;
  }

  /* 对准云端：
     - 这个账号在本机还没同步过：先拉（拉的时候对备忘做并集），再推
     - 已经同步过：先推本机改动，确认上云成功再拉，避免云端旧版本盖掉刚写的内容 */
  function syncNow() {
    if (!sess()) return Promise.resolve(false);
    var fresh = !Object.keys(seen()).length;
    if (fresh) {
      return pull()
        .then(function () { return scan(); })
        .then(function (ok) { return !!ok; })
        .catch(function () { return false; });
    }
    return scan().then(function (pushed) {
      if (!pushed) return false;
      return pull().then(function () { return true; });
    }).catch(function () { return false; });
  }

  /* ---------- 换账号隔离 ----------
     uid 变了（在同一台设备登了另一个邮箱）时：
     清掉同步比对基线，只从云端拉，不把本机旧账号的数据推给新账号。 */
  var blockPush = false;
  function adopt() {
    var s = sess();
    var uid = (s && s.uid) || '';
    if (!uid) return false;
    var old = '';
    try { old = localStorage.getItem(OWNER_KEY) || ''; } catch (e) {}
    if (old === uid) return false;
    try { localStorage.setItem(OWNER_KEY, uid); } catch (e) {}
    if (!old) return false;                 /* 头一回用同步，按原来的首同步规则走 */
    try {
      localStorage.removeItem(META_KEY);
      localStorage.removeItem(SEEN_KEY);
    } catch (e) {}
    return true;
  }

  /* ---------- 首登：把本机独有、云端没有的也推上去 ---------- */
  function bootstrap() {
    if (!sess()) return Promise.resolve();
    if (adopt()) {
      blockPush = true;
      say('换成了另一个账号，正在从云端拉取；本机原有数据不会自动上传');
    }
    return pull().then(function (n) {
      if (blockPush) {
        blockPush = false;
        if (!n) say('这个账号云端还没有数据，本机内容保持原样');
        return;
      }
      scan();
    });
  }

  function start() {
    if (timer) return;
    bootstrap();
    timer = setInterval(function () {
      if (document.hidden) return;
      scan();
      if (pending && !busyInput()) flushPending();
    }, SCAN_MS);
    setInterval(function () {
      if (!document.hidden && Date.now() - lastPull > PULL_MS) pull();
    }, PULL_MS);
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (!sess()) return;
    scan();
    if (Date.now() - lastPull > 5000) pull();
    if (pending && !busyInput()) setTimeout(flushPending, 400);
  });
  window.addEventListener('focus', function () {
    if (sess() && Date.now() - lastPull > 8000) pull();
  });

  window.addEventListener('cd-auth', function () {
    if (sess()) start(); else stop();
  });

  /* 同步自检：把登录态、云端记录、写入通路一次性问清楚，结果显示在账号弹框里 */
  function diag() {
    var s = sess();
    var c = cfg();
    if (!s) return Promise.resolve('当前没有登录，先登录再来检查。');
    var out = [];
    var exp = s.expires_at || (s.at ? s.at + 3600e3 : 0);
    out.push('登录票据：' + (s.access_token ? '有' : '无')
      + (exp ? '，剩余约 ' + Math.max(0, Math.round((exp - Date.now()) / 60000)) + ' 分钟' : ''));
    out.push('账号：' + (s.email || s.uid || '(未知)'));
    var base = c.url + '/rest/v1/' + TB;
    var h = { apikey: c.key, Authorization: 'Bearer ' + s.access_token };

    return fetch(base + '?select=doc_key,updated_at', { cache: 'no-store', headers: h })
      .then(function (r) { return r.text().then(function (t) { return { st: r.status, t: t }; }); })
      .then(function (res) {
        if (res.st !== 200) { out.push('读取云端：HTTP ' + res.st + ' · ' + res.t.slice(0, 140)); return out.join('\n'); }
        var rows = [];
        try { rows = JSON.parse(res.t) || []; } catch (e) {}
        out.push('云端记录：' + rows.length + ' 条'
          + (rows.length ? '（' + rows.map(function (x) { return String(x.doc_key).replace('currency-desk.', ''); }).join('、') + '）' : ''));
        return fetch(base + '?on_conflict=user_id,doc_key', {
          method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, h),
          body: JSON.stringify([{ doc_key: '__selftest__', payload: 'ok', updated_at: new Date().toISOString() }])
        }).then(function (r2) {
          return r2.text().then(function (t2) {
            out.push('写入测试：HTTP ' + r2.status + (t2 ? ' · ' + t2.slice(0, 160) : ' · 成功'));
            if (!r2.ok) return out.join('\n');
            return fetch(base + '?doc_key=eq.__selftest__', { method: 'DELETE', headers: h })
              .then(function () { out.push('测试行已清理'); return out.join('\n'); })
              .catch(function () { return out.join('\n'); });
          });
        });
      })
      .catch(function (e) { out.push('网络失败：' + (e && e.message ? e.message : e)); return out.join('\n'); });
  }

  window.cdSync = {
    pull: pull,
    push: scan,
    syncNow: syncNow,
    diag: diag,
    start: start,
    stop: stop,
    keys: KEYS.slice()
  };

  if (sess()) start();
})();
