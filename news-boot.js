/* 每日新闻启动器（v7）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/ypmm2mJf5O',
    data:'https://aka.doubaocdn.com/s/Iw1MK2VL6x',
    body:[
      'https://aka.doubaocdn.com/s/DOhY7F034z',
      'https://aka.doubaocdn.com/s/J0FLKVJkbV',
      'https://aka.doubaocdn.com/s/4rdrxgneBN',
      'https://aka.doubaocdn.com/s/NCnUBlhywU',
      'https://aka.doubaocdn.com/s/Ws4Hb0sK3C',
      'https://aka.doubaocdn.com/s/ICeWiYZVCM',
      'https://aka.doubaocdn.com/s/kXFQXIQdLb',
      'https://aka.doubaocdn.com/s/c85iZaxV40',
      'https://aka.doubaocdn.com/s/TE4MPNfOiG',
      'https://aka.doubaocdn.com/s/ci4H4Q9tXH'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
