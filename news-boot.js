/* news-boot.js — 每日新闻启动器的薄加载器；配置与模块都在 CDN。 */
(function () {
  if (window.cdNews || document.getElementById('cdNewsScript') || document.getElementById('cdNewsCfg')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsCfg';
  s.src = 'https://aka.doubaocdn.com/s/lErihIZCWK';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
