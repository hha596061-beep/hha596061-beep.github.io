/* fix-scroll.js — 站点入口加载器（v4.5，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v4.5：主体指向 v36，新闻数据改为仓库 /news/ 目录（GitHub Actions 每天自动生成）。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/y3lnZA4vcU';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
