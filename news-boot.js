/* 每日新闻启动器（v13）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/OTsYgtYKZb',
    data:'https://aka.doubaocdn.com/s/6BFwJUQpNF',
    body:[
      'https://aka.doubaocdn.com/s/6TVMDfyUPt',
      'https://aka.doubaocdn.com/s/z8x79y9XYm',
      'https://aka.doubaocdn.com/s/fE4BU3Yoot',
      'https://aka.doubaocdn.com/s/H9dVLNosAd',
      'https://aka.doubaocdn.com/s/Ioeb3CtjIr',
      'https://aka.doubaocdn.com/s/ss3cllYzPn',
      'https://aka.doubaocdn.com/s/upFSfW2FZy',
      'https://aka.doubaocdn.com/s/upFSfW2FZy',
      'https://aka.doubaocdn.com/s/upFSfW2FZy',
      'https://aka.doubaocdn.com/s/upFSfW2FZy'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
