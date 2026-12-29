/* 每日新闻榜配置（仓库内静态文件；数据由 GitHub Actions 每天生成到 /news/ 目录）
   · 逻辑模块仍在 CDN，数据与正文分片跟着仓库走，Actions 每天只改 JSON，不用动这个文件
   · 2026-12-29：模块更新为 DeCPLXSNRK（手机端按钮行支持换行，不再被裁切） */
(function () {
  var base = 'https://hha596061-beep.github.io/news/';
  var body = [];
  for (var i = 0; i < 10; i++) body.push(base + 'news-body-' + i + '.json');
  window.__cdNewsCfg = {
    js: 'https://aka.doubaocdn.com/s/DeCPLXSNRK',
    data: base + 'news.json',
    body: body
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
