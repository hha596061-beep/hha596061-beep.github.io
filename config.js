window.CLOUD = {
  url: 'https://ojjianlwndmuwxkpxxmb.supabase.co',
  key: 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo',
  table: 'bookmarks'
};

/* 写入保护 + 界面增强：口令弹窗 / 口令按钮 / 收藏刷新 / 本机备忘录 */
(function () {
  var PASS_KEY = 'currency-desk.pass.v1';
  var MUTE_KEY = 'currency-desk.pass.mute.v1';
  var MEMO_KEY = 'currency-desk.memo.v1';

  function getPass(){ try { return localStorage.getItem(PASS_KEY) || ''; } catch (e) { return ''; } }
  function setPass(v){ try { localStorage.setItem(PASS_KEY, v); } catch (e) {} }
  function isMuted(){ try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } }
  function setMuted(on){ try { localStorage.setItem(MUTE_KEY, on ? '1' : '0'); } catch (e) {} }
  function getMemo(){ try { return localStorage.getItem(MEMO_KEY) || ''; } catch (e) { return ''; } }
  function setMemo(v){ try { localStorage.setItem(MEMO_KEY, v); return true; } catch (e) { return false; } }

  var CSS = ''
    + '.cd-spin svg{animation:cdsp .9s linear}'
    + '@keyframes cdsp{to{transform:rotate(360deg)}}'
    + '.cd-chk{display:flex;align-items:center;gap:9px;margin-top:12px;cursor:pointer;user-select:none;font-size:11.5px;color:#9aa7bd}'
    + '.cd-chk input{width:15px;height:15px;accent-color:#3ddc97;cursor:pointer;flex:none;margin:0}'
    + '.cd-chk span{line-height:1.4}'
    + '.btn.key{color:#9fd8ff;background:rgba(55,169,245,.12);border-color:rgba(55,169,245,.28);font-weight:600}'
    + '.btn.key:hover{background:rgba(55,169,245,.22)}'
    + '.field input[type=password]{letter-spacing:.18em}'
    + '#cdMemoText{min-height:188px;font-size:13px;line-height:1.7;resize:vertical}'
    + '#cdMemoState{font-size:10.5px;color:#67748c;letter-spacing:.04em}'
    + '#cdMemoState.ok{color:#3ddc97}';

  var pending = null;
  var els = {};
  var memoTimer = null;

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

    var memo = document.createElement('div');
    memo.className = 'mask';
    memo.id = 'cdMemoMask';
    memo.innerHTML = ''
      + '<div class="modal">'
      +   '<h3>备忘录</h3>'
      +   '<div class="sub">只存在这台设备的浏览器里，不会上传云端</div>'
      +   '<div class="field"><label>内容</label>'
      +     '<textarea id="cdMemoText" placeholder="随手记点什么…" spellcheck="false"></textarea>'
      +   '</div>'
      +   '<div id="cdMemoState">自动保存</div>'
      +   '<div class="modal-foot">'
      +     '<button class="btn primary" id="cdMemoDone">完成</button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(memo);

    var exp = document.getElementById('btnExport');
    var head = exp && exp.parentNode;
    if (!head) return;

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

    var memoBtn = document.createElement('button');
    memoBtn.className = 'btn-ico';
    memoBtn.id = 'cdMemoBtn';
    memoBtn.title = '备忘录（只保存在本机）';
    memoBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 10h7"/><path d="M8 14h7"/><path d="M8 18h4"/></svg>';

    head.insertBefore(refBtn, exp);
    head.insertBefore(memoBtn, exp);
    head.insertBefore(passBtn, refBtn);

    els.mask = mask;
    els.title = document.getElementById('cdPassTitle');
    els.sub = document.getElementById('cdPassSub');
    els.input = document.getElementById('cdPassInput');
    els.mute = document.getElementById('cdPassMute');
    els.ok = document.getElementById('cdPassOk');
    els.cancel = document.getElementById('cdPassCancel');
    els.local = document.getElementById('cdPassLocal');

    els.memoMask = memo;
    els.memoText = document.getElementById('cdMemoText');
    els.memoState = document.getElementById('cdMemoState');
    els.memoDone = document.getElementById('cdMemoDone');

    els.ok.onclick = function () { submit(); };
    els.cancel.onclick = function () { close(null); };
    els.local.onclick = function () { close('local'); };
    mask.addEventListener('click', function (e) { if (e.target === mask) close(null); });
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
    });

    els.memoText.addEventListener('input', function () {
      els.memoState.classList.remove('ok');
      els.memoState.textContent = '正在保存…';
      clearTimeout(memoTimer);
      memoTimer = setTimeout(function () {
        var ok = setMemo(els.memoText.value);
        var d = new Date();
        var p = function (n) { return String(n).padStart(2, '0'); };
        els.memoState.classList.toggle('ok', ok);
        els.memoState.textContent = ok ? ('已保存 ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())) : '浏览器存储不可用';
      }, 350);
    });
    els.memoText.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeMemo(); }
    });
    els.memoDone.onclick = closeMemo;
    memo.addEventListener('click', function (e) { if (e.target === memo) closeMemo(); });

    passBtn.onclick = function () { open({ mode: 'set' }); };
    refBtn.onclick = function () { refreshList(refBtn); };
    memoBtn.onclick = openMemo;
  }

  function openMemo(){
    els.memoText.value = getMemo();
    els.memoState.classList.remove('ok');
    els.memoState.textContent = '自动保存 · 只在本机';
    els.memoMask.classList.add('show');
    setTimeout(function () { els.memoText.focus(); }, 60);
  }

  function closeMemo(){
    clearTimeout(memoTimer);
    setMemo(els.memoText.value);
    els.memoMask.classList.remove('show');
    if (typeof toast === 'function') toast('备忘录已保存到本机');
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
    if (typeof toast === 'function') toast('口令已保存');
  }

  function askPass(){
    if (pending) { pending(null); pending = null; }
    open({ mode: 'ask' });
    return new Promise(function (res) { pending = res; });
  }

  window.cdAskPass = askPass;

  async function refreshList(btn){
    if (typeof cloudPull !== 'function' || typeof renderBm !== 'function') {
      if (typeof toast === 'function') toast('云端未启用');
      return;
    }
    btn.classList.add('cd-spin');
    try{
      var n = await cloudPull();
      renderBm();
      if (typeof toast === 'function') toast('已刷新，' + n + ' 条共享收藏');
    } catch(e){
      if (typeof toast === 'function') toast('刷新失败，请检查网络后重试');
    } finally {
      btn.classList.remove('cd-spin');
    }
  }

  function softToast(msg){
    if (typeof toast !== 'function') return;
    setTimeout(function () { toast(msg); }, 2300);
  }

  window.addEventListener('DOMContentLoaded', function () {
    buildUI();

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
      var writable = (m === 'POST' || m === 'PATCH' || m === 'DELETE');

      var r = await rawFetch(input, withToken(init));
      if (!writable || (r.status !== 401 && r.status !== 403)) return r;

      if (isMuted()) return r;

      var v = await askPass();
      if (v === 'local') {
        softToast(m === 'DELETE' ? '未保存云端 · 刷新后这条还会回来' : '未保存云端 · 仅存在这台设备');
        return r;
      }
      if (v == null || !String(v).trim()) return r;
      return rawFetch(input, withToken(init));
    };
  });
})();
