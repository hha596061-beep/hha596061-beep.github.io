/* fix-scroll.js — 站点入口加载器（v4.7，2026-12-29）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v4.7：主体 v42，浅色模式对齐微信（系统字体、去毛玻璃、字号放大到微信量级）。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/x0vBQYaXxX';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
