/* fix-scroll.js — 站点入口加载器（v4.9，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v4.9：主体 v46，字号整数化，浅深两套互不污染。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/RipFiVFWSy';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
