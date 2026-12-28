/* 每日新闻启动器（v1）：只负责把新闻模块挂上，逻辑和数据都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js: 'https://aka.doubaocdn.com/s/XB9sHz1uur',
    data: 'https://aka.doubaocdn.com/s/arC0Nm0qb5'
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
