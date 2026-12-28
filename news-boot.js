/* 每日新闻启动器（v12）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/OTsYgtYKZb',
    data:'https://aka.doubaocdn.com/s/OfJKH78rWt',
    body:[
      'https://aka.doubaocdn.com/s/hQ0YPu8saD',
      'https://aka.doubaocdn.com/s/rWoUJEzLz8',
      'https://aka.doubaocdn.com/s/l7wqTLRJnB',
      'https://aka.doubaocdn.com/s/2Rccigr1YR',
      'https://aka.doubaocdn.com/s/PyAAl6ucFd',
      'https://aka.doubaocdn.com/s/47ZTmNeFVV',
      'https://aka.doubaocdn.com/s/FB3c5t1fOl',
      'https://aka.doubaocdn.com/s/FB3c5t1fOl',
      'https://aka.doubaocdn.com/s/FB3c5t1fOl',
      'https://aka.doubaocdn.com/s/FB3c5t1fOl'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
