/* 对方当地时间：跟着汇率里选中的币种显示对应国家的当地时间
   单一时区国家只显示国家名；多时区国家给一个城市下拉
   城市选择记在本机 currency-desk.tzcity.v1 */
(function () {
  var SAVE = 'currency-desk.tzcity.v1';

  /* code: [国家名, [[城市, IANA 时区], ...]] 第一个为默认城市 */
  var Z = {
    CNY: ['中国', [['北京', 'Asia/Shanghai']]],
    USD: ['美国', [['华盛顿', 'America/New_York'], ['芝加哥', 'America/Chicago'], ['丹佛', 'America/Denver'], ['洛杉矶', 'America/Los_Angeles'], ['安克雷奇', 'America/Anchorage'], ['檀香山', 'Pacific/Honolulu']]],
    EUR: ['欧元区', [['布鲁塞尔', 'Europe/Brussels'], ['柏林', 'Europe/Berlin'], ['巴黎', 'Europe/Paris'], ['马德里', 'Europe/Madrid'], ['罗马', 'Europe/Rome']]],
    GBP: ['英国', [['伦敦', 'Europe/London']]],
    CHF: ['瑞士', [['苏黎世', 'Europe/Zurich']]],
    SEK: ['瑞典', [['斯德哥尔摩', 'Europe/Stockholm']]],
    NOK: ['挪威', [['奥斯陆', 'Europe/Oslo']]],
    DKK: ['丹麦', [['哥本哈根', 'Europe/Copenhagen']]],
    ISK: ['冰岛', [['雷克雅未克', 'Atlantic/Reykjavik']]],
    PLN: ['波兰', [['华沙', 'Europe/Warsaw']]],
    CZK: ['捷克', [['布拉格', 'Europe/Prague']]],
    HUF: ['匈牙利', [['布达佩斯', 'Europe/Budapest']]],
    RON: ['罗马尼亚', [['布加勒斯特', 'Europe/Bucharest']]],
    BGN: ['保加利亚', [['索非亚', 'Europe/Sofia']]],
    HRK: ['克罗地亚', [['萨格勒布', 'Europe/Zagreb']]],
    UAH: ['乌克兰', [['基辅', 'Europe/Kyiv']]],
    RUB: ['俄罗斯', [['莫斯科', 'Europe/Moscow'], ['叶卡捷琳堡', 'Asia/Yekaterinburg'], ['新西伯利亚', 'Asia/Novosibirsk'], ['符拉迪沃斯托克', 'Asia/Vladivostok']]],
    TRY: ['土耳其', [['伊斯坦布尔', 'Europe/Istanbul']]],
    ILS: ['以色列', [['耶路撒冷', 'Asia/Jerusalem']]],
    AED: ['阿联酋', [['迪拜', 'Asia/Dubai']]],
    SAR: ['沙特阿拉伯', [['利雅得', 'Asia/Riyadh']]],
    QAR: ['卡塔尔', [['多哈', 'Asia/Qatar']]],
    KWD: ['科威特', [['科威特城', 'Asia/Kuwait']]],
    BHD: ['巴林', [['麦纳麦', 'Asia/Bahrain']]],
    OMR: ['阿曼', [['马斯喀特', 'Asia/Muscat']]],
    JOD: ['约旦', [['安曼', 'Asia/Amman']]],
    EGP: ['埃及', [['开罗', 'Africa/Cairo']]],
    ZAR: ['南非', [['约翰内斯堡', 'Africa/Johannesburg']]],
    NGN: ['尼日利亚', [['拉各斯', 'Africa/Lagos']]],
    KES: ['肯尼亚', [['内罗毕', 'Africa/Nairobi']]],
    GHS: ['加纳', [['阿克拉', 'Africa/Accra']]],
    TZS: ['坦桑尼亚', [['达累斯萨拉姆', 'Africa/Dar_es_Salaam']]],
    UGX: ['乌干达', [['坎帕拉', 'Africa/Kampala']]],
    MAD: ['摩洛哥', [['卡萨布兰卡', 'Africa/Casablanca']]],
    XAF: ['中非地区', [['雅温得', 'Africa/Douala']]],
    XOF: ['西非地区', [['阿比让', 'Africa/Abidjan']]],
    JPY: ['日本', [['东京', 'Asia/Tokyo']]],
    KRW: ['韩国', [['首尔', 'Asia/Seoul']]],
    HKD: ['中国香港', [['香港', 'Asia/Hong_Kong']]],
    MOP: ['中国澳门', [['澳门', 'Asia/Macau']]],
    TWD: ['中国台湾', [['台北', 'Asia/Taipei']]],
    SGD: ['新加坡', [['新加坡', 'Asia/Singapore']]],
    MYR: ['马来西亚', [['吉隆坡', 'Asia/Kuala_Lumpur']]],
    THB: ['泰国', [['曼谷', 'Asia/Bangkok']]],
    VND: ['越南', [['胡志明市', 'Asia/Ho_Chi_Minh']]],
    IDR: ['印度尼西亚', [['雅加达', 'Asia/Jakarta'], ['巴厘岛', 'Asia/Makassar'], ['查亚普拉', 'Asia/Jayapura']]],
    PHP: ['菲律宾', [['马尼拉', 'Asia/Manila']]],
    INR: ['印度', [['新德里', 'Asia/Kolkata']]],
    PKR: ['巴基斯坦', [['卡拉奇', 'Asia/Karachi']]],
    BDT: ['孟加拉国', [['达卡', 'Asia/Dhaka']]],
    NPR: ['尼泊尔', [['加德满都', 'Asia/Kathmandu']]],
    LKR: ['斯里兰卡', [['科伦坡', 'Asia/Colombo']]],
    MMK: ['缅甸', [['仰光', 'Asia/Yangon']]],
    KHR: ['柬埔寨', [['金边', 'Asia/Phnom_Penh']]],
    LAK: ['老挝', [['万象', 'Asia/Vientiane']]],
    BND: ['文莱', [['斯里巴加湾', 'Asia/Brunei']]],
    MNT: ['蒙古', [['乌兰巴托', 'Asia/Ulaanbaatar']]],
    KZT: ['哈萨克斯坦', [['阿拉木图', 'Asia/Almaty']]],
    AUD: ['澳大利亚', [['堪培拉', 'Australia/Sydney'], ['布里斯班', 'Australia/Brisbane'], ['阿德莱德', 'Australia/Adelaide'], ['达尔文', 'Australia/Darwin'], ['珀斯', 'Australia/Perth']]],
    NZD: ['新西兰', [['惠灵顿', 'Pacific/Auckland'], ['查塔姆群岛', 'Pacific/Chatham']]],
    FJD: ['斐济', [['苏瓦', 'Pacific/Fiji']]],
    CAD: ['加拿大', [['渥太华', 'America/Toronto'], ['温尼伯', 'America/Winnipeg'], ['卡尔加里', 'America/Edmonton'], ['温哥华', 'America/Vancouver'], ['哈利法克斯', 'America/Halifax']]],
    MXN: ['墨西哥', [['墨西哥城', 'America/Mexico_City'], ['蒂华纳', 'America/Tijuana'], ['坎昆', 'America/Cancun']]],
    BRL: ['巴西', [['巴西利亚', 'America/Sao_Paulo'], ['马瑙斯', 'America/Manaus'], ['里奥布兰科', 'America/Rio_Branco']]],
    ARS: ['阿根廷', [['布宜诺斯艾利斯', 'America/Argentina/Buenos_Aires']]],
    CLP: ['智利', [['圣地亚哥', 'America/Santiago']]],
    COP: ['哥伦比亚', [['波哥大', 'America/Bogota']]],
    PEN: ['秘鲁', [['利马', 'America/Lima']]]
  };

  var CSS = ''
    + '#cdTimes{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:7px;padding-top:7px;'
    +   'border-top:1px dashed rgba(255,255,255,.08);font-variant-numeric:tabular-nums;min-height:24px}'
    + '#cdTimes[hidden]{display:none}'
    + '.cdt-i{display:flex;align-items:center;gap:5px;min-width:0}'
    + '.cdt-y{font-size:11px;font-weight:600;color:#9aa7bd;letter-spacing:.02em}'
    + '.cdt-s{appearance:none;-webkit-appearance:none;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);'
    +   'color:#cfe0f7;font-family:inherit;font-size:10.5px;padding:1px 16px 1px 7px;border-radius:7px;cursor:pointer;outline:none;'
    +   'max-width:104px;background-image:linear-gradient(45deg,transparent 50%,#67748c 50%),linear-gradient(135deg,#67748c 50%,transparent 50%);'
    +   'background-position:calc(100% - 9px) 52%,calc(100% - 5px) 52%;background-size:4px 4px,4px 4px;background-repeat:no-repeat}'
    + '.cdt-s:hover{border-color:rgba(55,169,245,.55);color:#fff}'
    + '.cdt-s option{background:#0d1420;color:#eaf0fb}'
    + '.cdt-t{font-size:12.5px;font-weight:600;color:#dbe8fb;letter-spacing:.01em}'
    + '.cdt-w{font-size:10px;color:#67748c}'
    + '.cdt-d{font-style:normal;font-size:9.5px;color:#67748c;border:1px solid rgba(255,255,255,.09);'
    +   'border-radius:5px;padding:0 4px;line-height:14px}'
    + '.cdt-sep{width:1px;height:12px;background:rgba(255,255,255,.1);flex:none}';

  var box = null;
  var sig = '';

  function ls(k, v){
    try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) {}
    return '';
  }
  function picks(){
    try { var o = JSON.parse(ls(SAVE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function savePick(c, tz){
    var o = picks();
    o[c] = tz;
    ls(SAVE, JSON.stringify(o));
  }
  function tzOf(code){
    var m = Z[code];
    if (!m) return '';
    var p = picks()[code];
    for (var i = 0; i < m[1].length; i++) if (m[1][i][1] === p) return p;
    return m[1][0][1];
  }

  function fxCode(which){
    try {
      if (typeof fx === 'undefined' || !fx) return '';
      return fx[which] || '';
    } catch (e) { return ''; }
  }

  function hm(tz){
    try { return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); }
    catch (e) { return '--:--'; }
  }
  function wd(tz){
    try { return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, weekday: 'short' }).format(new Date()); }
    catch (e) { return ''; }
  }
  function full(tz){
    try {
      return new Intl.DateTimeFormat('zh-CN', { timeZone: tz, month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch (e) { return ''; }
  }
  function offMin(tz){
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date());
      var s = '';
      for (var i = 0; i < parts.length; i++) if (parts[i].type === 'timeZoneName') s = parts[i].value;
      var m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(s);
      if (!m) return 0;
      return (m[1] === '-' ? -1 : 1) * ((+m[2]) * 60 + (+(m[3] || 0)));
    } catch (e) { return 0; }
  }
  function diffTxt(tz){
    var d = (offMin(tz) - offMin('Asia/Shanghai')) / 60;
    if (!d) return '与北京时间同步';
    var n = Math.abs(d);
    var s = (n % 1 === 0) ? String(n) : n.toFixed(1);
    return '比北京时间' + (d > 0 ? '早 ' : '晚 ') + s + ' 小时';
  }

  function codes(){
    var out = [];
    [fxCode('from'), fxCode('to')].forEach(function (c) {
      if (c && c !== 'CNY' && Z[c] && out.indexOf(c) < 0) out.push(c);
    });
    return out;
  }

  function diffShort(tz){
    var d = (offMin(tz) - offMin('Asia/Shanghai')) / 60;
    if (!d) return '0';
    var n = Math.abs(d);
    var m = /\.5$/.test(n.toFixed(1)) ? n.toFixed(1) : String(Math.round(n));
    return (d > 0 ? '+' : '-') + m + 'h';
  }

  function render(){
    if (!box) return;
    var list = codes();
    if (!list.length){ box.hidden = true; box.innerHTML = ''; sig = ''; return; }
    box.hidden = false;
    var s = list.map(function (c) { return c + ':' + tzOf(c); }).join('|');
    if (s === sig) return;
    sig = s;
    box.innerHTML = list.map(function (c) {
      var m = Z[c], tz = tzOf(c);
      var sel = '';
      if (m[1].length > 1){
        sel = '<select class="cdt-s" data-c="' + c + '">' + m[1].map(function (x) {
          return '<option value="' + x[1] + '"' + (x[1] === tz ? ' selected' : '') + '>' + x[0] + '</option>';
        }).join('') + '</select>';
      }
      return '<span class="cdt-i"><span class="cdt-y">' + m[0] + '</span>' + sel
        + '<b class="cdt-t" data-tz="' + tz + '">' + hm(tz) + '</b>'
        + '<span class="cdt-w" data-tz="' + tz + '">' + wd(tz) + '</span>'
        + '<i class="cdt-d" data-tz="' + tz + '" title="' + full(tz) + ' · ' + diffTxt(tz) + '">' + '差' + diffShort(tz) + '</i></span>';
    }).join('<span class="cdt-sep"></span>');
  }

  function tick(){
    if (!box || box.hidden) return;
    var els = box.querySelectorAll('.cdt-t');
    for (var i = 0; i < els.length; i++) els[i].textContent = hm(els[i].dataset.tz);
  }

  function build(){
    var rows = document.querySelector('.fx .rows');
    if (!rows || document.getElementById('cdTimes')) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    box = document.createElement('div');
    box.id = 'cdTimes';
    box.hidden = true;
    if (rows.nextSibling) rows.parentNode.insertBefore(box, rows.nextSibling);
    else rows.parentNode.appendChild(box);

    box.addEventListener('change', function (e) {
      var sel = e.target && e.target.closest ? e.target.closest('.cdt-s') : null;
      if (!sel) return;
      savePick(sel.dataset.c, sel.value);
      sig = '';
      render();
      tick();
    });

    /* 币种一变就重绘：包一层 renderFx */
    try {
      if (typeof window.renderFx === 'function'){
        var orig = window.renderFx;
        window.renderFx = function () {
          var r = orig.apply(this, arguments);
          try { sig = ''; render(); } catch (e) {}
          return r;
        };
      }
    } catch (e) {}

    render();
    setInterval(function () { render(); tick(); }, 1000);
  }

  window.addEventListener('DOMContentLoaded', function () {
    build();
    setTimeout(build, 800);
  });
  if (document.readyState !== 'loading') { build(); setTimeout(build, 800); }
})();
