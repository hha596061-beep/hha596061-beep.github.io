/* fix-scroll.js — 站点入口加载器（v4.4，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   注意：这里不能占 window.__cdFixScroll 那个标志，它是主体自己的去重标记。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/e4Yb2LKKGK';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
