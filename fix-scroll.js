/* fix-scroll.js — 站点入口加载器（v4）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   改内容不用重新发站点；版本号靠 CDN 地址区分。 */
(function () {
  if (window.__cdFixScroll || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixScroll = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/4iCcEPOuOd';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
