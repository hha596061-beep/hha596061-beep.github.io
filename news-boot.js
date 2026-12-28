/* 每日新闻启动器（v22）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/1tY4Vp9gV1',
    data:'https://aka.doubaocdn.com/s/mR1QtizrIw',
    body:[
      'https://aka.doubaocdn.com/s/pxiUfASZFx',
      'https://aka.doubaocdn.com/s/Evk2tCLmvL',
      'https://aka.doubaocdn.com/s/iH9zzY4L9Q',
      'https://aka.doubaocdn.com/s/7rWdzCqki5',
      'https://aka.doubaocdn.com/s/QcfU27926I',
      'https://aka.doubaocdn.com/s/pBFgruEfpy',
      'https://aka.doubaocdn.com/s/SBZBIrJxbl',
      'https://aka.doubaocdn.com/s/9xdAJ0aQR0',
      'https://aka.doubaocdn.com/s/zY3v2Bk1Cz',
      'https://aka.doubaocdn.com/s/kgWFwdWo4r'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
