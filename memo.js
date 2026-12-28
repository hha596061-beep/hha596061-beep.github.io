/* memo.js — 备忘模块加载器；正文（标签筛选 / 到点提醒 / 存长图）外置在 CDN，改内容不用重发站点。 */
(function () {
  if (document.getElementById('cdMemoMod') || window.cdMemoRefresh) return;
  var s = document.createElement('script');
  s.id = 'cdMemoMod';
  s.src = 'https://aka.doubaocdn.com/s/0spM22QUla';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
