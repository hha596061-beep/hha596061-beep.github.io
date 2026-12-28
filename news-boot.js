/* 每日新闻启动器（v20）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/D0X4NWrc1v',
    data:'https://aka.doubaocdn.com/s/461uVAPUdo',
    body:[
      'https://aka.doubaocdn.com/s/bEztULZoCF',
      'https://aka.doubaocdn.com/s/x94WTGjVTO',
      'https://aka.doubaocdn.com/s/BWtuA0yaRV',
      'https://aka.doubaocdn.com/s/FyAdakSBYF',
      'https://aka.doubaocdn.com/s/SoPkgRvTLt',
      'https://aka.doubaocdn.com/s/rPPWoplX0T',
      'https://aka.doubaocdn.com/s/nAzEUPV2p1',
      'https://aka.doubaocdn.com/s/G7cnKs2o9f',
      'https://aka.doubaocdn.com/s/gcXoaLQJOp',
      'https://aka.doubaocdn.com/s/gzNMg9H5pB'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
