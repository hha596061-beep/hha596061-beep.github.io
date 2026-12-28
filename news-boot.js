/* 每日新闻启动器（v5）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/5Bz0uj0TOr',
    data:'https://aka.doubaocdn.com/s/DlbkNSZlVF',
    body:[
      'https://aka.doubaocdn.com/s/o4yDORI4sL',
      'https://aka.doubaocdn.com/s/fORJw26DPL',
      'https://aka.doubaocdn.com/s/vyDHie6CDx',
      'https://aka.doubaocdn.com/s/PqV4WUlfkq',
      'https://aka.doubaocdn.com/s/dFx5HHmfIm',
      'https://aka.doubaocdn.com/s/i6oI791zmJ',
      'https://aka.doubaocdn.com/s/YwOeGjnyBW',
      'https://aka.doubaocdn.com/s/6WjYIGAgNK',
      'https://aka.doubaocdn.com/s/CShykUNmZ7',
      'https://aka.doubaocdn.com/s/fAqNpnVPK4'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
