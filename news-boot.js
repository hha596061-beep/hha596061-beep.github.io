/* 每日新闻启动器（v17）：只负责把新闻模块挂上，逻辑、数据、正文分片都放在 CDN，改内容不用重新发站点 */
(function () {
  window.__cdNewsCfg = {
    js:'https://aka.doubaocdn.com/s/PhWFuYEnOo',
    data:'https://aka.doubaocdn.com/s/SRRzEsOQ84',
    body:[
      'https://aka.doubaocdn.com/s/lmIJcHJBzS',
      'https://aka.doubaocdn.com/s/fWO2ex3VD3',
      'https://aka.doubaocdn.com/s/FXVVAUUNrT',
      'https://aka.doubaocdn.com/s/6EN3Wm19d0',
      'https://aka.doubaocdn.com/s/V01G4t7rKz',
      'https://aka.doubaocdn.com/s/JVI6imHU7B',
      'https://aka.doubaocdn.com/s/gZhDt4V6by',
      'https://aka.doubaocdn.com/s/yT3vzEDWUj',
      'https://aka.doubaocdn.com/s/VGLRz0Pscu',
      'https://aka.doubaocdn.com/s/VFPf2Zo9Ke'
    ]
  };
  if (window.cdNews || document.getElementById('cdNewsScript')) return;
  var s = document.createElement('script');
  s.id = 'cdNewsScript';
  s.src = window.__cdNewsCfg.js;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
