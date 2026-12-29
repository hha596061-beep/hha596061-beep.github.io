/* fix-scroll.js — 站点入口加载器（v5.8，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v5.8：主体 v55，手机端点新闻/备忘自动切到对应页。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/k3pXCsHj5c';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
