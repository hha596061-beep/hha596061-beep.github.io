/* 每日新闻启动器（v10）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/GriHOsrFjh',
    data:'https://aka.doubaocdn.com/s/eG6X2hadak',
    body:[
      'https://aka.doubaocdn.com/s/uHXSnPMksd',
      'https://aka.doubaocdn.com/s/kt8aWUlvNE',
      'https://aka.doubaocdn.com/s/qiPJAlGS6L',
      'https://aka.doubaocdn.com/s/dj1FztyQnu',
      'https://aka.doubaocdn.com/s/EOqUcpysad',
      'https://aka.doubaocdn.com/s/KSJfWJDcVV',
      'https://aka.doubaocdn.com/s/wzi8fdzUFW',
      'https://aka.doubaocdn.com/s/YI87CAoqef',
      'https://aka.doubaocdn.com/s/8f7uPjzhXY',
      'https://aka.doubaocdn.com/s/ulZ2eqTYMn'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
