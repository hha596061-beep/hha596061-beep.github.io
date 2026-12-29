/* fix-scroll.js — 站点入口加载器（v4.6，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v4.6：主体 v37，带上微信式浅色主题（F5F5F5 底 / 白卡片 E7E7E7 描边 / 07C160 主色）。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/rUOsCKMcs6';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
