/* 账号：邮箱验证码登录（Supabase Auth · OTP）
   可选功能：不登录照旧只用本机，登录后开启多设备同步。
   依赖 window.CLOUD（config.js 里定义 url / key）。 */
(function () {
  if (window.cdAuth) return;

  var SK = 'currency-desk.auth.v1';
  var TTL = 50 * 60 * 1000; /* access_token 约 1 小时，50 分主动续一次 */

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
    return o ? { on: true, email: o.email || '', uid: o.uid || '' } : { on: false, email: '', uid: '' };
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
    var o = {
      access_token: sess.access_token,
      refresh_token: sess.refresh_token,
      email: u.email || (read() || {}).email || '',
      uid: u.id || (read() || {}).uid || '',
      at: Date.now()
    };
    write(o);
    schedule((sess.expires_in ? sess.expires_in * 1000 : 3600000) - 600000);
    return o;
  }

  function refresh() {
    var o = read();
    if (!o || !o.refresh_token) return Promise.reject(new Error('未登录'));
    return api('/auth/v1/token?grant_type=refresh_token', { refresh_token: o.refresh_token }).then(function (s) {
      return apply(s);
    }).catch(function (e) {
      /* refresh_token 失效：清掉，回到未登录 */
      if (e && (e.status === 400 || e.status === 401)) write(null);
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
      '#cdAuthMask .bx{width:min(90vw,352px);border-radius:20px;padding:20px;',
      'background:linear-gradient(180deg,#121a2b,#0d1421);border:1px solid rgba(255,255,255,.12);',
      'box-shadow:0 30px 70px -30px #000,inset 0 1px 0 rgba(255,255,255,.08);color:#eaf0fb;',
      'transform:translateY(10px) scale(.98);transition:.22s;font-family:inherit}',
      '#cdAuthMask.on .bx{transform:none}',
      '#cdAuthMask .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:4px}',
      '#cdAuthMask h4{margin:0;font-size:16px;font-weight:700;letter-spacing:.01em}',
      '#cdAuthMask .x{flex:none;width:26px;height:26px;border-radius:9px;border:1px solid rgba(255,255,255,.14);',
      'background:rgba(255,255,255,.05);color:#9fb0c8;font-size:15px;line-height:1;cursor:pointer}',
      '#cdAuthMask p{margin:6px 0 14px;font-size:12px;line-height:1.65;color:#9fb0c8}',
      '#cdAuthMask label{display:block;font-size:11px;letter-spacing:.1em;color:#7f8ea6;margin:0 0 6px}',
      '#cdAuthMask input{width:100%;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.14);',
      'background:rgba(255,255,255,.045);color:#eaf0fb;font-size:15px;padding:0 14px;font-family:inherit;outline:none}',
      '#cdAuthMask input:focus{border-color:rgba(61,220,151,.55);background:rgba(61,220,151,.06)}',
      '#cdAuthMask input.code{letter-spacing:.42em;font-size:19px;text-align:center;font-variant-numeric:tabular-nums}',
      '#cdAuthMask .go{width:100%;height:46px;margin-top:12px;border-radius:12px;cursor:pointer;font-family:inherit;',
      'border:1px solid rgba(61,220,151,.5);background:linear-gradient(160deg,rgba(61,220,151,.24),rgba(37,185,216,.18));',
      'color:#8ff0c6;font-size:14.5px;font-weight:700;letter-spacing:.02em}',
      '#cdAuthMask .go:disabled{opacity:.5;cursor:default}',
      '#cdAuthMask .lnk{width:100%;margin-top:10px;border:0;background:none;color:#7f9dbd;font-size:12px;',
      'cursor:pointer;font-family:inherit;padding:6px 0}',
      '#cdAuthMask .lnk:hover{color:#cfe8ff}',
      '#cdAuthMask .tip{min-height:16px;margin-top:10px;font-size:11.5px;line-height:1.5;color:#f0b46a;opacity:0;transition:.15s}',
      '#cdAuthMask .tip.on{opacity:1}',
      '#cdAuthMask .who{display:flex;align-items:center;gap:11px;padding:12px;border-radius:14px;',
      'background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);margin-bottom:14px}',
      '#cdAuthMask .av{flex:none;width:38px;height:38px;border-radius:12px;display:flex;align-items:center;',
      'justify-content:center;font-size:16px;font-weight:700;color:#04121a;',
      'background:linear-gradient(160deg,#3ddc97,#25b9d8)}',
      '#cdAuthMask .who b{display:block;font-size:13.5px;font-weight:600;word-break:break-all}',
      '#cdAuthMask .who i{display:block;font-style:normal;font-size:10.5px;color:#7f8ea6;margin-top:3px}',
      '#cdAuthMask .out{width:100%;height:42px;border-radius:12px;border:1px solid rgba(255,120,120,.36);',
      'background:rgba(255,110,110,.1);color:#ff9d9d;font-size:13.5px;font-weight:600;cursor:pointer;font-family:inherit}',
      '#cdAuthMask .note{margin-top:12px;font-size:10.5px;line-height:1.6;color:#5f6d83;text-align:center}',
      /* 宽屏（桌面）关掉背景模糊：dpr=1 下 backdrop-filter 会让卡片文字出现重影，且更吃性能 */
      '@media (min-width:1081px){#cdAuthMask{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(4,7,13,.74)}',
      '#cdAuthMask .bx{width:min(90vw,368px)}}'
    ].join('');
    document.head.appendChild(st);
  }

  var mask = null;

  function close() {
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
        + '<button class="out" type="button">退出登录</button>'
        + '<button class="lnk" type="button" data-act="switch">换个邮箱登录</button>'
        + '<div class="note">退出后这台设备回到只用本机的状态，云端数据不会丢。</div>'
        + '</div>';
    } else {
      mask.innerHTML = '<div class="bx">'
        + '<div class="hd"><h4>邮箱登录</h4><button class="x" type="button" aria-label="关闭">×</button></div>'
        + '<p>输入邮箱，收一封 6 位验证码，填进来就能登录。不登录也可以继续只用本机。</p>'
        + '<label>邮箱</label>'
        + '<input id="cdAuthMail" type="email" inputmode="email" autocomplete="email" spellcheck="false" placeholder="you@example.com">'
        + '<button class="go" id="cdAuthSend" type="button">发送验证码</button>'
        + '<div class="tip" id="cdAuthTip"></div>'
        + '<div class="note">验证码 5 分钟内有效；只用来认人，不会发广告。</div>'
        + '</div>';
    }
    document.body.appendChild(mask);
    requestAnimationFrame(function () { mask.classList.add('on'); });

    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    mask.querySelector('.x').addEventListener('click', close);

    if (st.on) {
      mask.querySelector('.out').addEventListener('click', function () {
        logout();
        close();
        say('已退出登录');
        try { window.dispatchEvent(new CustomEvent('cd-auth', { detail: state() })); } catch (e) {}
      });
      mask.querySelector('[data-act="switch"]').addEventListener('click', function () {
        logout();
        close();
        setTimeout(open, 120);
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
        + '<p>已发到 <b style="color:#dfe8f6">' + esc(email) + '</b>，去邮箱找 6 位数字。</p>'
        + '<label>验证码</label>'
        + '<input id="cdAuthCode" class="code" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000">'
        + '<button class="go" id="cdAuthOk" type="button">登录</button>'
        + '<div class="tip" id="cdAuthTip"></div>'
        + '<button class="lnk" type="button" data-act="back">邮箱填错了</button>'
        + '<div class="note">没收到？先看垃圾邮件，或等 60 秒再点一次发送。</div>';
      mask.querySelector('.x').addEventListener('click', close);
      var code = mask.querySelector('#cdAuthCode');
      var ok = mask.querySelector('#cdAuthOk');
      var t2 = mask.querySelector('#cdAuthTip');
      setTimeout(function () { try { code.focus(); } catch (e) {} }, 200);

      mask.querySelector('[data-act="back"]').addEventListener('click', function () { close(); setTimeout(open, 100); });

      function doLogin() {
        var v = String(code.value || '').replace(/\D/g, '');
        if (v.length !== 6) { t2.textContent = '要 6 位数字'; t2.classList.add('on'); return; }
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
        var v = String(code.value || '').replace(/\D/g, '').slice(0, 6);
        if (code.value !== v) code.value = v;
        if (v.length === 6) doLogin();
      });
    }
  }

  /* ---------- 启动：有票据就续期 ---------- */
  (function boot() {
    var o = read();
    if (!o) return;
    var age = Date.now() - (o.at || 0);
    if (o.access_token && age < TTL) {
      schedule(TTL - age);
      return;
    }
    refresh().catch(function () {});
  })();

  window.cdAuth = {
    state: state,
    open: open,
    logout: logout,
    refresh: refresh,
    sendCode: sendCode,
    verifyCode: verifyCode
  };
})();
