/* 每日新闻启动器（v28）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/mViKPPozOP',
    data:'https://aka.doubaocdn.com/s/FCZ59xTIYV',
    body:[
      'https://aka.doubaocdn.com/s/VkAAlfXdKU',
      'https://aka.doubaocdn.com/s/fwkoq5SGmh',
      'https://aka.doubaocdn.com/s/nNTUINegi4',
      'https://aka.doubaocdn.com/s/OVRVBp1QJw',
      'https://aka.doubaocdn.com/s/o5dTXkph8N',
      'https://aka.doubaocdn.com/s/6AiMzBVjU1',
      'https://aka.doubaocdn.com/s/Y5did4hTxS',
      'https://aka.doubaocdn.com/s/RfwC5Cmuzf',
      'https://aka.doubaocdn.com/s/F0rmeSQU1U',
      'https://aka.doubaocdn.com/s/W94FltZDyD'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
