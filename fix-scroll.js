/* fix-scroll.js — 站点入口加载器（v7.6，2026-12-30）
   滚动修复、存长图、资料库、每日新闻四块都在 CDN 上，这个文件只负责把它们挂上。
   v5.9：主体 v56，手机端备忘输入框提示液简化。
   v6.0：再接 plus3.js，新功能与主题无关地外挂加载。
   v6.1：plus3 升 v2，补手机端「我的」页入口。
   v6.2：plus3 升 v3，我的页重绘后自动补回入口。
   v6.3：plus3 升 v4，Ctrl+K 抢在应用旧搜索前拦下，不再双弹。
   v6.4：plus3 升 v5，搜索入口改名「命令面板」，和自带全站搜索区分。
   v6.5：plus3 升 v6，工具坞新增的三项移到最上面。
   v6.6：plus3 升 v7，浅色下「云端/本机」角标加深，并一次性补 8 家常看站点。
   v6.7：再挂 fx-live.js，汇率板块改用腾讯财经实时报价。
   v6.8：fx-live 升 v2，副标同时显示刷新时刻与报价时刻。
   v6.9：fx-live 升 v3，副标的数据源说明改成实时口径。
   v7.0：fx-live 升 v4，换算框跟着实时价一起刷新。
   v7.1：fx-live 升 v5，副标精简一行。
   v7.3：plus3 升 v8，手机端标签栏改两行铺开。
   v7.4：plus3 升 v9，标签栏换行改成全宽度生效。
   v7.5：plus3 升 v11，窄窗口网址页抬头不再竖排、卡片描述不再被切。
   v7.6：plus3 升 v12，窄窗口抬头换行改用 JS 强制生效（原样式是 !important nowrap）。 */
(function () {
  if (window.__cdFixBoot || document.getElementById('cdFixScrollBoot')) return;
  window.__cdFixBoot = 1;
  var s = document.createElement('script');
  s.id = 'cdFixScrollBoot';
  s.src = 'https://aka.doubaocdn.com/s/uHfGCoWspD';
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
  /* v6.0 起再挂一层"顺手功能"模块：命令面板 / 回收站 / 待办 / 本机·云端筛选 / 剪贴板入库 */
  var s2 = document.createElement('script');
  s2.id = 'cdPlus3Boot';
  s2.src = './plus3.js?v=11';
  s2.async = false;
  (document.head || document.documentElement).appendChild(s2);
  /* v6.7 起挂实时汇率：把日更的 ECB 参考价换成刷新当刻的实时报价 */
  var s3 = document.createElement('script');
  s3.id = 'cdFxLiveBoot';
  s3.src = './fx-live.js?v=6';
  s3.async = false;
  (document.head || document.documentElement).appendChild(s3);
})();
