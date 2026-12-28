/* 每日新闻启动器（v24）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/FfvaZQfYA0',
    data:'https://aka.doubaocdn.com/s/8tULGB3QLa',
    body:[
      'https://aka.doubaocdn.com/s/Z8yVMoKGSL',
      'https://aka.doubaocdn.com/s/84Fd7Ztkvm',
      'https://aka.doubaocdn.com/s/mjgR2olMrz',
      'https://aka.doubaocdn.com/s/5ldrboVMMt',
      'https://aka.doubaocdn.com/s/z49Ag4xzkw',
      'https://aka.doubaocdn.com/s/g6isMvPhF9',
      'https://aka.doubaocdn.com/s/OAyWtqL0UB',
      'https://aka.doubaocdn.com/s/Df679X4eha',
      'https://aka.doubaocdn.com/s/qImjpFoas9',
      'https://aka.doubaocdn.com/s/S27mefGReN'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
