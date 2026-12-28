/* panel.js — 右下角工具面板加载器（备份含主题/归档/稍后读、收藏存长图、同步与账号入口都在 CDN 正文里）。 */
(function () {
  if (document.getElementById('cdPanelMod') || document.getElementById('cdDockBtn')) return;
  var s = document.createElement('script');
  s.id = 'cdPanelMod';
  s.src = 'https://aka.doubaocdn.com/s/a0V1UxUoNH';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
