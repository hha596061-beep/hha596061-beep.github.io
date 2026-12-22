window.CLOUD = {
  url: 'https://ojjianlwndmuwxkpxxmb.supabase.co',
  key: 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo',
  table: 'bookmarks'
};

/* 写入保护：只有带着管理口令的请求才能增 / 改 / 删；口令只存在你自己的浏览器里 */
(function () {
  var PASS_KEY = 'currency-desk.pass.v1';
  var getPass = function () { try { return localStorage.getItem(PASS_KEY) || ''; } catch (e) { return ''; } };
  var setPass = function (v) { try { localStorage.setItem(PASS_KEY, v); } catch (e) {} };

  window.addEventListener('DOMContentLoaded', function () {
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

    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.indexOf(base) !== 0) return rawFetch(input, init);
      var m = ((init && init.method) || 'GET').toUpperCase();
      return rawFetch(input, withToken(init)).then(function (r) {
        if ((r.status !== 401 && r.status !== 403) || (m !== 'POST' && m !== 'PATCH' && m !== 'DELETE')) return r;
        var v = null;
        try { v = prompt('改共享收藏需要管理口令（只有你自己知道）。粘贴一次，这台设备以后就记住了：', getPass()); } catch (e) { return r; }
        if (v == null || !v.trim()) return r;
        setPass(v.trim());
        return rawFetch(input, withToken(init));
      });
    };
  });
})();
