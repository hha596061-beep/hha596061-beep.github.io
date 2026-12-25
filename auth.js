/* 账号：邮箱验证码登录（Supabase Auth · OTP）
   可选功能：不登录照旧只用本机，登录后开启多设备同步。
   依赖 window.CLOUD（config.js 里定义 url / key）。 */
(function () {
  if (window.cdAuth) return;

  var SK = 'currency-desk.auth.v1';
  var TTL = 50 * 60 * 1000; /* access_token 约 1 小时，50 分主动续一次 */
  var LASTKEY = 'currency-desk.auth.lastmail.v1';   /* 记住上次用过的邮箱 */
  var EXPKEY = 'currency-desk.auth.expired.v1';     /* 登录过期标记 */
  var SYNCAT = 'currency-desk.sync.at.v1';          /* 上次同步时间（sync.js 写入） */
  var ERRKEY = 'currency-desk.auth.err.v1';         /* 最近一次账号/续期的失败原因 */

  function cfg() {
    var c = window.CLOUD || {};
    return { url: String(c.url || '').replace(/\/+$/, ''), key: String(c.key || '') };
  }

  function read() {
    try {
      var raw = localStorage.getItem(SK);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.refresh_token) return null;
      return o;
    } catch (e) { return null; }
  }

  function write(o) {
    try {
      if (o) localStorage.setItem(SK, JSON.stringify(o));
      else localStorage.removeItem(SK);
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent('cd-auth', { detail: state() }));
    } catch (e) {}
  }

  function state() {
    var o = read();
    var ex = false;
    try { ex = localStorage.getItem(EXPKEY) === '1'; } catch (e) {}
    if (o) return { on: true, email: o.email || '', uid: o.uid || '', expired: ex };
    return { on: false, email: '', uid: '', expired: ex };
  }

  function markExpired(v) {
    try { if (v) localStorage.setItem(EXPKEY, '1'); else localStorage.removeItem(EXPKEY); } catch (e) {}
  }

  /* 票据失效：只打过期标记，票据本身留着。
     留着的好处是下一次请求还能拿 refresh_token 自动续上，
     不会出现"被踢下线→用户重登→又被踢"的来回。
     真正不可恢复时（refresh 明确返回 invalid_grant），refresh() 才会清票。 */
  function expire() {
    markExpired(true);
  }

  /* 最近一次续期/请求的失败原因，界面上要能看见，别只写"登录过期" */
  function noteErr(msg) {
    try { localStorage.setItem(ERRKEY, String(msg || '').slice(0, 200)); } catch (e) {}
  }
  function getErr() {
    try { return localStorage.getItem(ERRKEY) || ''; } catch (e) { return ''; }
  }

  function lastMail() {
    try { return localStorage.getItem(LASTKEY) || ''; } catch (e) { return ''; }
  }
  function rememberMail(v) {
    try { if (v) localStorage.setItem(LASTKEY, v); } catch (e) {}
  }

  function agoText() {
    var t = 0;
    try { t = Number(localStorage.getItem(SYNCAT) || 0) || 0; } catch (e) {}
    if (!t) return '还没同步过';
    var d = Date.now() - t;
    if (d < 60000) return '刚刚同步';
    if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前同步';
    if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前同步';
    return Math.floor(d / 86400000) + ' 天前同步';
  }

  function say(t) {
    if (typeof window.toast === 'function') { try { window.toast(t); return; } catch (e) {} }
    var d = document.getElementById('cdAuthTip');
    if (d) { d.textContent = t; d.classList.add('on'); }
  }

  function api(path, body, token, method) {
    var c = cfg();
    if (!c.url || !c.key) return Promise.reject(new Error('云端未配置'));
    var h = { apikey: c.key, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(c.url + path, {
      method: method || 'POST',
      headers: h,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) {
          var msg = (j && (j.msg || j.error_description || j.error || j.message)) || ('HTTP ' + r.status);
          var err = new Error(msg);
          err.status = r.status;
          err.code = (j && (j.error_code || j.code)) || '';
          throw err;
        }
        return j;
      });
    });
  }

  /* ---------- 续期 ---------- */
  var timer = null;
  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { refresh().catch(function () {}); }, Math.max(60000, ms || TTL));
  }

  function apply(sess) {
    if (!sess || !sess.access_token) return null;
    var u = sess.user || {};
    var life = (sess.expires_in ? sess.expires_in * 1000 : 3600000);
    var o = {
      access_token: sess.access_token,
      refresh_token: sess.refresh_token,
      email: u.email || (read() || {}).email || '',
      uid: u.id || (read() || {}).uid || '',
      at: Date.now(),
      expires_at: Date.now() + life
    };
    write(o);
    markExpired(false);
    schedule(life - 600000);
    return o;
  }

  /* 续期串行化：Supabase 的 refresh_token 一次性使用，
     并发刷新会让整条链失效，所以同一时刻只允许一个刷新在飞 */
  var refreshing = null;

  /* 跨标签页的刷新锁：refresh_token 是一次性的，
     网页和桌面壳同时开着的时候，两个标签一起刷新会互相把对方的票作废，
     结果就是"明明没退出，却总被要求重新登录"。谁先刷谁刷，另一个等结果。 */
  var LOCKKEY = 'currency-desk.auth.refreshing.v1';
  function lockAge() {
    try { return Date.now() - (Number(localStorage.getItem(LOCKKEY) || 0) || 0); } catch (e) { return 9e9; }
  }
  function lockSet() { try { localStorage.setItem(LOCKKEY, String(Date.now())); } catch (e) {} }
  function lockClear() { try { localStorage.removeItem(LOCKKEY); } catch (e) {} }

  function refresh() {
    if (refreshing) return refreshing;
    var o = read();
    if (!o || !o.refresh_token) return Promise.reject(new Error('未登录'));

    /* 另一个标签页正在续期：等它把新票写进 localStorage，不重复消耗 refresh_token */
    if (lockAge() < 12000) {
      var t0 = Date.now();
      return new Promise(function (res, rej) {
        (function poll() {
          var c = read();
          if (c && c.access_token && Number(c.expires_at || 0) - Date.now() > 30000) { res(c); return; }
          if (Date.now() - t0 > 13000) { lockClear(); refresh().then(res, rej); return; }
          setTimeout(poll, 400);
        })();
      });
    }

    lockSet();
    var usedRt = o.refresh_token;
    refreshing = api('/auth/v1/token?grant_type=refresh_token', { refresh_token: usedRt })
      .then(function (s) {
        refreshing = null;
        lockClear();
        /* 请求在飞的时候如果已经重新登录过，票据已被换成新的，
           别用这次旧续期的结果盖掉它 */
        var cur = read();
        noteErr('');
        markExpired(false);
        if (cur && cur.refresh_token && cur.refresh_token !== usedRt) return cur;
        return apply(s);
      }, function (e) {
        refreshing = null;
        lockClear();
        noteErr('续期失败 ' + (e && e.status ? e.status + ' ' : '') + (e && e.message ? e.message : e));
        /* 票据一律留着：下一条请求还能再试，成功会自动清掉过期标记。
           只有连 access_token 都已经过期了，才点亮"需要重新登录"的提示 */
        var o2 = read();
        if (!(o2 && Number(o2.expires_at || 0) - Date.now() > 60000)) markExpired(true);
        throw e;
      });
    return refreshing;
  }

  /* 拿一张可用的票据：快过期就续，没过期直接返回。
     force=true 用于服务端回了 401、本地却以为还新鲜的情况 */
  function ensure(force) {
    var o = read();
    if (!o || !o.refresh_token) return Promise.reject(new Error('未登录'));
    var exp = Number(o.expires_at || 0);
    if (!exp) {
      /* 老票据没记过期时间：按签发时间 +55 分钟估，顺手补上 */
      exp = Number(o.at || 0) + 55 * 60 * 1000;
      o.expires_at = Number(o.at || Date.now()) + 3600 * 1000;
      write(o);
    }
    if (!force && Date.now() < exp - 120000) {
      markExpired(false);
      return Promise.resolve(o);
    }
    return refresh().catch(function (e) {
      /* 续期失败，但这期间可能已经重新登录拿到了新票，直接用它 */
      var cur = read();
      if (cur && cur.access_token && cur.refresh_token &&
          (!o.refresh_token || cur.refresh_token !== o.refresh_token)) {
        return cur;
      }
      throw e;
    });
  }

  /* ---------- 发码 / 验码 ---------- */
  function sendCode(email) {
    return api('/auth/v1/otp', { email: email, create_user: true }).then(function () { return true; });
  }

  function verifyCode(email, code) {
    return api('/auth/v1/verify', { type: 'email', email: email, token: String(code).replace(/\D/g, '') })
      .then(function (s) { apply(s); return state(); });
  }

  function logout() {
    var o = read();
    var c = cfg();
    write(null);
    markExpired(false);
    if (timer) { clearTimeout(timer); timer = null; }
    if (o && o.access_token && c.url) {
      try {
        api('/auth/v1/logout', null, o.access_token).catch(function () {});
      } catch (e) {}
    }
  }

  /* ---------- 界面 ---------- */
  var STYLE_ID = 'cdAuthStyle';
  function style() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#cdAuthMask{position:fixed;inset:0;z-index:320;display:flex;align-items:center;justify-content:center;padding:16px;',
      'background:rgba(4,7,13,.58);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transition:.2s}',
      '#cdAuthMask.on{opacity:1}',
      '#cdAuthMask .bx{width:min(92vw,440px);border-radius:22px;padding:24px;',
      'background:linear-gradient(180deg,#121a2b,#0d1421);border:1px solid rgba(255,255,255,.12);',
      'box-shadow:0 30px 70px -30px #000,inset 0 1px 0 rgba(255,255,255,.08);color:#eaf0fb;',
      'transform:translateY(10px) scale(.98);transition:.22s;font-family:inherit}',
      '#cdAuthMask.on .bx{transform:none}',
      '#cdAuthMask .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:6px}',
      '#cdAuthMask h4{margin:0;font-size:18px;font-weight:700;letter-spacing:.01em}',
      '#cdAuthMask .x{flex:none;width:28px;height:28px;border-radius:9px;border:1px solid rgba(255,255,255,.14);',
      'background:rgba(255,255,255,.05);color:#9fb0c8;font-size:16px;line-height:1;cursor:pointer}',
      '#cdAuthMask p{margin:8px 0 16px;font-size:12.5px;line-height:1.7;color:#9fb0c8}',
      '#cdAuthMask label{display:block;font-size:11px;letter-spacing:.1em;color:#7f8ea6;margin:0 0 7px}',
      '#cdAuthMask input{width:100%;height:50px;border-radius:13px;border:1px solid rgba(255,255,255,.14);',
      'background:rgba(255,255,255,.045);color:#eaf0fb;font-size:15.5px;padding:0 15px;font-family:inherit;outline:none}',
      '#cdAuthMask input:focus{border-color:rgba(61,220,151,.55);background:rgba(61,220,151,.06)}',
      '#cdAuthMask input.code{letter-spacing:.42em;font-size:20px;text-align:center;font-variant-numeric:tabular-nums}',
      '#cdAuthMask input.code::placeholder{letter-spacing:0;font-size:13.5px;color:#5f6d83}',
      '#cdAuthMask .go{width:100%;height:50px;margin-top:14px;border-radius:13px;cursor:pointer;font-family:inherit;',
      'border:1px solid rgba(61,220,151,.5);background:linear-gradient(160deg,rgba(61,220,151,.24),rgba(37,185,216,.18));',
      'color:#8ff0c6;font-size:15px;font-weight:700;letter-spacing:.02em}',
      '#cdAuthMask .go:disabled{opacity:.5;cursor:default}',
      '#cdAuthMask .resend{width:100%;height:46px;margin-top:10px;border-radius:13px;cursor:pointer;font-family:inherit;',
      'border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#cfe0f5;font-size:13.5px}',
      '#cdAuthMask .resend:disabled{opacity:.45;cursor:default}',
      '#cdAuthMask .lnk{width:100%;margin-top:12px;border:0;background:none;color:#7f9dbd;font-size:12.5px;',
      'cursor:pointer;font-family:inherit;padding:7px 0}',
      '#cdAuthMask .lnk:hover{color:#cfe8ff}',
      '#cdAuthMask .lnk.warn{color:#ff9d9d}',
      '#cdAuthMask .diag{margin:6px 0 2px;padding:11px 13px;border-radius:11px;background:rgba(0,0,0,.34);',
      'border:1px solid rgba(255,255,255,.1);color:#c9d8ec;font-size:11.5px;line-height:1.7;',
      'white-space:pre-wrap;word-break:break-all;font-family:ui-monospace,Menlo,Consolas,monospace}',
      '#cdAuthMask .tip{min-height:16px;margin-top:12px;font-size:12px;line-height:1.5;color:#f0b46a;opacity:0;transition:.15s}',
      '#cdAuthMask .tip.on{opacity:1}',
      '#cdAuthMask .bar{margin:0 0 14px;padding:10px 13px;border-radius:11px;font-size:12px;line-height:1.6;',
      'color:#ffcf80;background:rgba(255,180,80,.12);border:1px solid rgba(255,180,80,.3)}',
      '#cdAuthMask .who{display:flex;align-items:center;gap:13px;padding:14px;border-radius:16px;',
      'background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);margin-bottom:8px}',
      '#cdAuthMask .av{flex:none;width:46px;height:46px;border-radius:14px;display:flex;align-items:center;',
      'justify-content:center;font-size:19px;font-weight:700;color:#04121a;',
      'background:linear-gradient(160deg,#3ddc97,#25b9d8)}',
      '#cdAuthMask .who b{display:block;font-size:14.5px;font-weight:600;word-break:break-all}',
      '#cdAuthMask .who i{display:block;font-style:normal;font-size:11px;color:#7f8ea6;margin-top:4px}',
      '#cdAuthMask .syn{font-size:11.5px;color:#7f8ea6;margin:0 0 16px 3px}',
      '#cdAuthMask .row2{display:flex;gap:10px}',
      '#cdAuthMask .row2>*{flex:1}',
      '#cdAuthMask .ghost{height:46px;border-radius:13px;border:1px solid rgba(255,255,255,.16);',
      'background:rgba(255,255,255,.05);color:#cfe0f5;font-size:13.5px;font-weight:600;cursor:pointer;font-family:inherit}',
      '#cdAuthMask .ghost:disabled{opacity:.5;cursor:default}',
      '#cdAuthMask .out{height:46px;border-radius:13px;border:1px solid rgba(255,120,120,.36);',
      'background:rgba(255,110,110,.1);color:#ff9d9d;font-size:13.5px;font-weight:600;cursor:pointer;font-family:inherit}',
      '#cdAuthMask .note{margin-top:14px;font-size:11px;line-height:1.65;color:#5f6d83;text-align:center}',
      '@media (min-width:1081px){#cdAuthMask{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(4,7,13,.74)}',
      '#cdAuthMask .bx{width:min(92vw,460px)}}'
    ].join('');
    document.head.appendChild(st);
  }

  var mask = null;
  var codeTimer = null;

  function close() {
    if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
    if (!mask) return;
    var m = mask;
    mask = null;
    m.classList.remove('on');
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 220);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function open() {
    style();
    if (mask) close();
    var st = state();
    mask = document.createElement('div');
    mask.id = 'cdAuthMask';
    if (st.on) {
      var ini = (st.email || '?').slice(0, 1).toUpperCase();
      mask.innerHTML = '<div class="bx">'
        + '<div class="hd"><h4>账号</h4><button class="x" type="button" aria-label="关闭">×</button></div>'
        + '<p>已登录。换设备用同一邮箱登录，数据会同步过来。</p>'
        + '<div class="who"><span class="av">' + esc(ini) + '</span>'
        + '<span><b>' + esc(st.email) + '</b><i>已开启多设备同步</i></span></div>'
        + '<div class="syn" id="cdAuthSyn">' + esc(agoText()) + '</div>'
        + '<div class="row2">'
        + '<button class="ghost" id="cdAuthSyncNow" type="button">立即同步</button>'
        + '<button class="out" id="cdAuthOut" type="button">退出登录</button>'
        + '</div>'
        + '<button class="lnk" type="button" data-act="switch">切换账号</button>'
        + '<button class="lnk" type="button" data-act="diag">同步自检</button>'
        + '<pre class="diag" id="cdAuthDiag" hidden></pre>'
        + '<div class="note">退出后这台设备回到只用本机的状态，云端数据不会丢。</div>'
        + '</div>';
    } else {
      mask.innerHTML = '<div class="bx">'
        + '<div class="hd"><h4>邮箱登录</h4><button class="x" type="button" aria-label="关闭">×</button></div>'
        + (st.expired ? '<div class="bar">上次登录已过期，重新登录一次就能继续同步。</div>' : '')
        + '<p>输入邮箱，收一封验证码邮件，填进来就能登录。不登录也可以继续只用本机。</p>'
        + '<label>邮箱</label>'
        + '<input id="cdAuthMail" type="email" inputmode="email" autocomplete="email" spellcheck="false" placeholder="you@example.com" value="' + esc(lastMail()) + '">'
        + '<button class="go" id="cdAuthSend" type="button">发送验证码</button>'
        + '<div class="tip" id="cdAuthTip"></div>'
        + '<div class="note">验证码 10 分钟内有效；只用来认人，不会发广告。</div>'
        + '</div>';
    }
    document.body.appendChild(mask);
    requestAnimationFrame(function () { mask.classList.add('on'); });

    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    mask.querySelector('.x').addEventListener('click', close);

    if (st.on) {
      mask.querySelector('#cdAuthOut').addEventListener('click', function () {
        logout();
        close();
        say('已退出登录');
      });

      var sb = mask.querySelector('#cdAuthSyncNow');
      var sn = mask.querySelector('#cdAuthSyn');
      sb.addEventListener('click', function () {
        if (!window.cdSync || !window.cdSync.pull) { sn.textContent = '同步功能还没加载好'; return; }
        var before = 0;
        try { before = Number(localStorage.getItem(SYNCAT) || 0) || 0; } catch (e) {}
        sb.disabled = true;
        sb.textContent = '同步中…';
        Promise.resolve(window.cdSync.pull()).then(function () {
          setTimeout(function () {
            var after = 0;
            try { after = Number(localStorage.getItem(SYNCAT) || 0) || 0; } catch (e) {}
            sb.disabled = false;
            sb.textContent = '立即同步';
            sn.textContent = after > before ? '刚刚同步' : '这次没拿到新数据，检查网络或重新登录';
          }, 700);
        }).catch(function () {
          sb.disabled = false;
          sb.textContent = '立即同步';
          sn.textContent = '同步失败，检查网络或重新登录';
        });
      });

      var dg = mask.querySelector('[data-act="diag"]');
      var dgBox = mask.querySelector('#cdAuthDiag');
      dg.addEventListener('click', function () {
        if (!window.cdSync || !window.cdSync.diag) {
          dgBox.hidden = false;
          dgBox.textContent = '同步模块还没加载好，刷新页面再试';
          return;
        }
        dgBox.hidden = false;
        dgBox.textContent = '正在检查…';
        window.cdSync.diag().then(function (txt) {
          dgBox.textContent = txt;
        }).catch(function (e) {
          dgBox.textContent = '检查失败：' + (e && e.message ? e.message : e);
        });
      });

      var sw = mask.querySelector('[data-act="switch"]');
      var armT = null;
      var armed = false;
      sw.addEventListener('click', function () {
        if (!armed) {
          armed = true;
          sw.textContent = '再点一次，确认切换账号';
          sw.classList.add('warn');
          armT = setTimeout(function () {
            armed = false;
            sw.textContent = '切换账号';
            sw.classList.remove('warn');
          }, 4000);
          return;
        }
        if (armT) clearTimeout(armT);
        armed = false;
        logout();
        close();
        setTimeout(function () { say('已退出，用新邮箱登录'); open(); }, 160);
      });
      return;
    }

    var mail = mask.querySelector('#cdAuthMail');
    var send = mask.querySelector('#cdAuthSend');
    var tip = mask.querySelector('#cdAuthTip');
    setTimeout(function () { try { mail.focus(); } catch (e) {} }, 220);

    function fail(msg) { tip.textContent = msg; tip.classList.add('on'); }

    send.addEventListener('click', function () {
      var v = String(mail.value || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { fail('邮箱格式不对，检查一下'); return; }
      send.disabled = true;
      send.textContent = '正在发送…';
      tip.classList.remove('on');
      sendCode(v).then(function () {
        rememberMail(v);
        step2(v);
      }).catch(function (e) {
        send.disabled = false;
        send.textContent = '发送验证码';
        var s = e && e.status;
        var cd = e && e.code;
        if (s === 429 || cd === 'over_email_send_rate_limit') fail('发送太频繁，等一分钟再试');
        else if (cd === 'validation_failed' || cd === 'email_address_invalid' || s === 422) fail('这个邮箱填得不对，检查一下');
        else fail('发送失败：' + (e && e.message ? e.message : '网络问题'));
      });
    });

    mail.addEventListener('keydown', function (e) { if (e.key === 'Enter') send.click(); });

    function step2(email) {
      mask.querySelector('.bx').innerHTML =
        '<div class="hd"><h4>输入验证码</h4><button class="x" type="button" aria-label="关闭">×</button></div>'
        + '<p>已发到 <b style="color:#dfe8f6">' + esc(email) + '</b>，去邮箱看最新一封信里的数字。</p>'
        + '<label>验证码</label>'
        + '<input id="cdAuthCode" class="code" type="text" inputmode="numeric" maxlength="12" autocomplete="one-time-code" placeholder="邮件里几位就填几位">'
        + '<button class="go" id="cdAuthOk" type="button">登录</button>'
        + '<div class="tip" id="cdAuthTip"></div>'
        + '<button class="resend" id="cdAuthResend" type="button" disabled>重新发送（60 秒）</button>'
        + '<button class="lnk" type="button" data-act="back">邮箱填错了</button>'
        + '<div class="note">没收到？先看垃圾邮件文件夹。验证码 10 分钟内有效。</div>';
      mask.querySelector('.x').addEventListener('click', close);
      var code = mask.querySelector('#cdAuthCode');
      var ok = mask.querySelector('#cdAuthOk');
      var t2 = mask.querySelector('#cdAuthTip');
      var rs = mask.querySelector('#cdAuthResend');
      setTimeout(function () { try { code.focus(); } catch (e) {} }, 200);

      mask.querySelector('[data-act="back"]').addEventListener('click', function () { close(); setTimeout(open, 100); });

      /* 60 秒冷却：发码后不能马上重发，倒计时结束才可点 */
      var left = 60;
      function paint() {
        if (left > 0) { rs.disabled = true; rs.textContent = '重新发送（' + left + ' 秒）'; }
        else { rs.disabled = false; rs.textContent = '重新发送验证码'; }
      }
      function startCd(sec) {
        left = sec || 60;
        paint();
        if (codeTimer) clearInterval(codeTimer);
        codeTimer = setInterval(function () {
          left--;
          if (left <= 0) { left = 0; if (codeTimer) { clearInterval(codeTimer); codeTimer = null; } }
          paint();
        }, 1000);
      }
      startCd(60);

      rs.addEventListener('click', function () {
        rs.disabled = true;
        rs.textContent = '正在发送…';
        t2.classList.remove('on');
        sendCode(email).then(function () {
          t2.textContent = '已重新发送，去看最新一封邮件';
          t2.classList.add('on');
          startCd(60);
        }).catch(function (e) {
          var s = e && e.status;
          var cd = e && e.code;
          if (s === 429 || cd === 'over_email_send_rate_limit') {
            t2.textContent = '发送太频繁，等一会儿再试';
            startCd(left > 0 ? left : 30);
          } else {
            t2.textContent = '发送失败：' + (e && e.message ? e.message : '网络问题');
            paint();
          }
          t2.classList.add('on');
        });
      });

      function doLogin() {
        var v = String(code.value || '').replace(/\D/g, '');
        if (v.length < 6) { t2.textContent = '照邮件里的位数填完整'; t2.classList.add('on'); return; }
        ok.disabled = true;
        ok.textContent = '正在登录…';
        t2.classList.remove('on');
        verifyCode(email, v).then(function () {
          close();
          say('登录成功');
          try { window.dispatchEvent(new CustomEvent('cd-auth', { detail: state() })); } catch (e) {}
        }).catch(function (e) {
          ok.disabled = false;
          ok.textContent = '登录';
          var s = e && e.status;
          if (s === 403 || s === 400) { t2.textContent = '验证码不对或已过期'; }
          else t2.textContent = '登录失败：' + (e && e.message ? e.message : '网络问题');
          t2.classList.add('on');
        });
      }
      ok.addEventListener('click', doLogin);
      code.addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });
      code.addEventListener('input', function () {
        var v = String(code.value || '').replace(/\D/g, '').slice(0, 12);
        if (code.value !== v) code.value = v;
      });
    }
  }

  /* ---------- 启动：有票据就续期 ---------- */
  (function boot() {
    var o = read();
    if (!o) return;
    ensure().catch(function () {});
  })();

  window.cdAuth = {
    state: state,
    open: open,
    logout: logout,
    expire: expire,
    refresh: refresh,
    ensure: ensure,
    sendCode: sendCode,
    verifyCode: verifyCode,
    lastError: getErr
  };
})();
