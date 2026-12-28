/* 每日新闻启动器（v15）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/EDiCoewACd',
    data:'https://aka.doubaocdn.com/s/m3fboECOjr',
    body:[
      'https://aka.doubaocdn.com/s/JVI3V4gU4N',
      'https://aka.doubaocdn.com/s/WpcCc2tiBc',
      'https://aka.doubaocdn.com/s/seUS8dvyG0',
      'https://aka.doubaocdn.com/s/4NUXCh2dos',
      'https://aka.doubaocdn.com/s/Y7sqwCtfMC',
      'https://aka.doubaocdn.com/s/Bs2JUmcivt',
      'https://aka.doubaocdn.com/s/jiCWUBYao8',
      'https://aka.doubaocdn.com/s/jiCWUBYao8',
      'https://aka.doubaocdn.com/s/jiCWUBYao8',
      'https://aka.doubaocdn.com/s/jiCWUBYao8'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
