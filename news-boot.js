/* 每日新闻启动器（v25）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/YNIUvgp8yV',
    data:'https://aka.doubaocdn.com/s/j8veFZVRSa',
    body:[
      'https://aka.doubaocdn.com/s/sp5yARTo4p',
      'https://aka.doubaocdn.com/s/SDN3w7dQk9',
      'https://aka.doubaocdn.com/s/n8us6ZD8cg',
      'https://aka.doubaocdn.com/s/aV1TsPlGri',
      'https://aka.doubaocdn.com/s/tk6ScUqAJW',
      'https://aka.doubaocdn.com/s/VTmvVFmqbS',
      'https://aka.doubaocdn.com/s/EcQAfTFV5y',
      'https://aka.doubaocdn.com/s/VcsGuUk1gq',
      'https://aka.doubaocdn.com/s/18uxgEsZnG',
      'https://aka.doubaocdn.com/s/ofmk7gO4Xb'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
