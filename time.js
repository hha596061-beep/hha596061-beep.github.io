/* 对方当地时间：跟着汇率里选中的币种显示对应国家的当地时间
   单一时区国家只显示国家名；多时区国家给一个可搜索的城市选择器
   城市选择记在本机 currency-desk.tzcity.v1 */
(function () {
  var SAVE = 'currency-desk.tzcity.v1';

  /* code: [国家名, [[城市, IANA 时区], ...]] 第一个为默认城市 */
  var Z = {
    CNY: ['中国', [['北京', 'Asia/Shanghai']]],
    USD: ['美国', [
      ['华盛顿', 'America/New_York'], ['纽约', 'America/New_York'], ['波士顿', 'America/New_York'],
      ['费城', 'America/New_York'], ['亚特兰大', 'America/New_York'], ['迈阿密', 'America/New_York'],
      ['底特律', 'America/Detroit'], ['芝加哥', 'America/Chicago'], ['休斯敦', 'America/Chicago'],
      ['达拉斯', 'America/Chicago'], ['新奥尔良', 'America/Chicago'], ['丹佛', 'America/Denver'],
      ['盐湖城', 'America/Denver'], ['凤凰城', 'America/Phoenix'],
      ['拉斯维加斯', 'America/Los_Angeles'], ['洛杉矶', 'America/Los_Angeles'], ['旧金山', 'America/Los_Angeles'],
      ['西雅图', 'America/Los_Angeles'], ['圣迭戈', 'America/Los_Angeles'],
      ['安克雷奇', 'America/Anchorage'], ['檀香山', 'Pacific/Honolulu']]],
    EUR: ['欧元区', [
      ['布鲁塞尔', 'Europe/Brussels'], ['柏林', 'Europe/Berlin'], ['巴黎', 'Europe/Paris'],
      ['阿姆斯特丹', 'Europe/Amsterdam'], ['马德里', 'Europe/Madrid'], ['巴塞罗那', 'Europe/Madrid'],
      ['罗马', 'Europe/Rome'], ['米兰', 'Europe/Rome'], ['维也纳', 'Europe/Vienna'],
      ['里斯本', 'Europe/Lisbon'], ['都柏林', 'Europe/Dublin'], ['赫尔辛基', 'Europe/Helsinki'],
      ['雅典', 'Europe/Athens'], ['卢森堡', 'Europe/Luxembourg']]],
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
    RUB: ['俄罗斯', [
      ['莫斯科', 'Europe/Moscow'], ['圣彼得堡', 'Europe/Moscow'], ['加里宁格勒', 'Europe/Kaliningrad'],
      ['萨马拉', 'Europe/Samara'], ['叶卡捷琳堡', 'Asia/Yekaterinburg'], ['鄂木斯克', 'Asia/Omsk'],
      ['新西伯利亚', 'Asia/Novosibirsk'], ['克拉斯诺亚尔斯克', 'Asia/Krasnoyarsk'],
      ['伊尔库茨克', 'Asia/Irkutsk'], ['雅库茨克', 'Asia/Yakutsk'],
      ['符拉迪沃斯托克', 'Asia/Vladivostok'], ['马加丹', 'Asia/Magadan'],
      ['堪察加彼得罗巴甫洛夫斯克', 'Asia/Kamchatka']]],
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
    ZAR: ['南非', [['约翰内斯堡', 'Africa/Johannesburg'], ['开普敦', 'Africa/Johannesburg']]],
    NGN: ['尼日利亚', [['拉各斯', 'Africa/Lagos'], ['阿布贾', 'Africa/Lagos']]],
    KES: ['肯尼亚', [['内罗毕', 'Africa/Nairobi']]],
    GHS: ['加纳', [['阿克拉', 'Africa/Accra']]],
    TZS: ['坦桑尼亚', [['达累斯萨拉姆', 'Africa/Dar_es_Salaam']]],
    UGX: ['乌干达', [['坎帕拉', 'Africa/Kampala']]],
    MAD: ['摩洛哥', [['卡萨布兰卡', 'Africa/Casablanca'], ['拉巴特', 'Africa/Casablanca']]],
    XAF: ['中非地区', [['雅温得', 'Africa/Douala']]],
    XOF: ['西非地区', [['阿比让', 'Africa/Abidjan'], ['达喀尔', 'Africa/Dakar']]],
    JPY: ['日本', [['东京', 'Asia/Tokyo']]],
    KRW: ['韩国', [['首尔', 'Asia/Seoul']]],
    HKD: ['中国香港', [['香港', 'Asia/Hong_Kong']]],
    MOP: ['中国澳门', [['澳门', 'Asia/Macau']]],
    TWD: ['中国台湾', [['台北', 'Asia/Taipei']]],
    SGD: ['新加坡', [['新加坡', 'Asia/Singapore']]],
    MYR: ['马来西亚', [['吉隆坡', 'Asia/Kuala_Lumpur'], ['槟城', 'Asia/Kuala_Lumpur']]],
    THB: ['泰国', [['曼谷', 'Asia/Bangkok'], ['清迈', 'Asia/Bangkok']]],
    VND: ['越南', [['胡志明市', 'Asia/Ho_Chi_Minh'], ['河内', 'Asia/Ho_Chi_Minh']]],
    IDR: ['印度尼西亚', [
      ['雅加达', 'Asia/Jakarta'], ['万隆', 'Asia/Jakarta'], ['泗水', 'Asia/Jakarta'],
      ['巴厘岛', 'Asia/Makassar'], ['望加锡', 'Asia/Makassar'], ['查亚普拉', 'Asia/Jayapura']]],
    PHP: ['菲律宾', [['马尼拉', 'Asia/Manila'], ['宿务', 'Asia/Manila']]],
    INR: ['印度', [['新德里', 'Asia/Kolkata'], ['孟买', 'Asia/Kolkata']]],
    PKR: ['巴基斯坦', [['卡拉奇', 'Asia/Karachi'], ['伊斯兰堡', 'Asia/Karachi']]],
    BDT: ['孟加拉国', [['达卡', 'Asia/Dhaka']]],
    NPR: ['尼泊尔', [['加德满都', 'Asia/Kathmandu']]],
    LKR: ['斯里兰卡', [['科伦坡', 'Asia/Colombo']]],
    MMK: ['缅甸', [['仰光', 'Asia/Yangon']]],
    KHR: ['柬埔寨', [['金边', 'Asia/Phnom_Penh']]],
    LAK: ['老挝', [['万象', 'Asia/Vientiane']]],
    BND: ['文莱', [['斯里巴加湾', 'Asia/Brunei']]],
    MNT: ['蒙古', [['乌兰巴托', 'Asia/Ulaanbaatar']]],
    KZT: ['哈萨克斯坦', [['阿拉木图', 'Asia/Almaty'], ['阿斯塔纳', 'Asia/Almaty']]],
    AUD: ['澳大利亚', [
      ['堪培拉', 'Australia/Sydney'], ['悉尼', 'Australia/Sydney'], ['墨尔本', 'Australia/Melbourne'],
      ['布里斯班', 'Australia/Brisbane'], ['黄金海岸', 'Australia/Brisbane'],
      ['阿德莱德', 'Australia/Adelaide'], ['珀斯', 'Australia/Perth'], ['达尔文', 'Australia/Darwin'],
      ['霍巴特', 'Australia/Hobart']]],
    NZD: ['新西兰', [['惠灵顿', 'Pacific/Auckland'], ['奥克兰', 'Pacific/Auckland']]],
    FJD: ['斐济', [['苏瓦', 'Pacific/Fiji']]],
    CAD: ['加拿大', [
      ['渥太华', 'America/Toronto'], ['多伦多', 'America/Toronto'], ['蒙特利尔', 'America/Toronto'],
      ['魁北克城', 'America/Toronto'], ['哈利法克斯', 'America/Halifax'], ['圣约翰斯', 'America/St_Johns'],
      ['温尼伯', 'America/Winnipeg'], ['里贾纳', 'America/Regina'],
      ['卡尔加里', 'America/Edmonton'], ['埃德蒙顿', 'America/Edmonton'],
      ['温哥华', 'America/Vancouver'], ['维多利亚', 'America/Vancouver'],
      ['白马市', 'America/Whitehorse'], ['黄刀镇', 'America/Yellowknife'],
      ['伊卡卢伊特', 'America/Iqaluit']]],
    MXN: ['墨西哥', [
      ['墨西哥城', 'America/Mexico_City'], ['瓜达拉哈拉', 'America/Mexico_City'],
      ['蒙特雷', 'America/Monterrey'], ['蒂华纳', 'America/Tijuana'],
      ['坎昆', 'America/Cancun'], ['华雷斯', 'America/Ojinaga']]],
    BRL: ['巴西', [
      ['巴西利亚', 'America/Sao_Paulo'], ['圣保罗', 'America/Sao_Paulo'],
      ['里约热内卢', 'America/Sao_Paulo'], ['阿雷格里港', 'America/Sao_Paulo'],
      ['累西腓', 'America/Recife'], ['福塔莱萨', 'America/Fortaleza'],
      ['马瑙斯', 'America/Manaus'], ['库亚巴', 'America/Cuiaba'],
      ['里奥布兰科', 'America/Rio_Branco']]],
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
    + '.cdt-pick{display:inline-flex;align-items:center;gap:4px;background:rgba(255,255,255,.05);'
    +   'border:1px solid rgba(255,255,255,.1);color:#cfe0f7;font-family:inherit;font-size:10.5px;'
    +   'padding:1px 6px 1px 7px;border-radius:7px;cursor:pointer;line-height:16px;transition:.15s;max-width:120px}'
    + '.cdt-pick:hover{border-color:rgba(55,169,245,.55);color:#fff;background:rgba(55,169,245,.12)}'
    + '.cdt-pick>b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.cdt-pick svg{opacity:.6;flex:none}'
    + '.cdt-t{font-size:12.5px;font-weight:600;color:#dbe8fb;letter-spacing:.01em}'
    + '.cdt-w{font-size:10px;color:#67748c}'
    + '.cdt-d{font-style:normal;font-size:9.5px;color:#67748c;border:1px solid rgba(255,255,255,.09);'
    +   'border-radius:5px;padding:0 4px;line-height:14px}'
    + '.cdt-sep{width:1px;height:12px;background:rgba(255,255,255,.1);flex:none}'
    + '#cdCityPop{position:fixed;z-index:9999;background:rgba(11,17,27,.985);'
    +   'border:1px solid rgba(255,255,255,.14);border-radius:11px;'
    +   'box-shadow:0 18px 44px -12px rgba(0,0,0,.92);padding:6px;display:flex;flex-direction:column;gap:5px;'
    +   'backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}'
    + '#cdCityPop[hidden]{display:none}'
    + '#cdCityQ{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);'
    +   'border-radius:7px;color:#eaf0fb;font-family:inherit;font-size:11.5px;padding:5px 8px;outline:none;flex:none}'
    + '#cdCityQ:focus{border-color:rgba(55,169,245,.6);background:rgba(55,169,245,.1)}'
    + '#cdCityQ::placeholder{color:#5b677d}'
    + '#cdCityList{max-height:236px;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;'
    +   'min-width:96px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.24) transparent}'
    + '#cdCityList::-webkit-scrollbar{width:9px}'
    + '#cdCityList::-webkit-scrollbar-track{background:transparent}'
    + '#cdCityList::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:99px;'
    +   'border:2px solid transparent;background-clip:padding-box}'
    + '#cdCityList::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.36);background-clip:padding-box}'
    + '.cdt-o{display:flex;align-items:center;justify-content:space-between;gap:10px;background:none;border:0;'
    +   'color:#cfe0f7;font-family:inherit;font-size:11.5px;text-align:left;padding:5px 7px;border-radius:6px;'
    +   'cursor:pointer;white-space:nowrap;flex:none}'
    + '.cdt-o:hover,.cdt-o.on{background:rgba(55,169,245,.2);color:#fff}'
    + '.cdt-o.cur{color:#8ef0c4}'
    + '.cdt-o span{overflow:hidden;text-overflow:ellipsis;min-width:0}'
    + '.cdt-o i{font-style:normal;font-size:9.5px;color:#67748c;font-variant-numeric:tabular-nums}'
    + '.cdt-o.cur i{color:#5fbf95}'
    + '.cdt-empty{font-size:11px;color:#67748c;text-align:center;padding:8px 6px;flex:none}'
    + '@media (max-width:700px){'
    +   '#cdTimes{gap:9px;row-gap:7px;margin-top:10px;padding-top:10px;min-height:34px}'
    +   '.cdt-i{gap:6px}'
    +   '.cdt-y{font-size:12px}'
    +   '.cdt-pick{font-size:11.5px;padding:3px 9px 3px 10px;line-height:19px;border-radius:8px;max-width:118px;min-height:28px}'
    +   '.cdt-t{font-size:17px;letter-spacing:.02em}'
    +   '.cdt-w{font-size:11px}'
    +   '.cdt-d{font-size:10px;line-height:16px;padding:0 5px;border-radius:6px}'
    +   '.cdt-sep{height:16px}'
    +   '.fx .watch{padding-top:12px}'
    +   '.fx .watch-h{font-size:11.5px;margin-bottom:8px}'
    +   '.fx .watch-h em{font-size:11px;letter-spacing:.08em}'
    +   '.fx .chip b{font-size:11.5px}'
    +   '.fx .chip span{font-size:15px}'
    + '}';

  var box = null;
  var sig = '';
  var pop = null, qInput = null, listBox = null;
  var cur = null;
  var active = -1;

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
  function cityOf(code){
    var m = Z[code], tz = tzOf(code);
    for (var i = 0; i < m[1].length; i++) if (m[1][i][1] === tz) return m[1][i][0];
    return m[1][0][0];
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
  function diffShort(tz){
    var d = (offMin(tz) - offMin('Asia/Shanghai')) / 60;
    if (!d) return '0';
    var n = Math.abs(d);
    var m = /\.5$/.test(n.toFixed(1)) ? n.toFixed(1) : String(Math.round(n));
    return (d > 0 ? '+' : '-') + m + 'h';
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

  function render(){
    if (!box) return;
    var list = codes();
    if (!list.length){ box.hidden = true; box.innerHTML = ''; sig = ''; closePop(); return; }
    box.hidden = false;
    var s = list.map(function (c) { return c + ':' + tzOf(c); }).join('|');
    if (s === sig) return;
    sig = s;
    closePop();
    box.innerHTML = list.map(function (c) {
      var m = Z[c], tz = tzOf(c);
      var pick = '';
      if (m[1].length > 1){
        pick = '<button class="cdt-pick" data-c="' + c + '" title="切换城市（可搜索）"><b>' + cityOf(c) + '</b>'
          + '<svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
          + '</button>';
      }
      return '<span class="cdt-i"><span class="cdt-y">' + m[0] + '</span>' + pick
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

  function ensurePop(){
    if (pop) return;
    pop = document.createElement('div');
    pop.id = 'cdCityPop';
    pop.hidden = true;
    pop.innerHTML = '<input id="cdCityQ" type="text" placeholder="搜索城市" spellcheck="false" autocomplete="off">'
      + '<div id="cdCityList"></div>';
    document.body.appendChild(pop);
    qInput = pop.querySelector('#cdCityQ');
    listBox = pop.querySelector('#cdCityList');

    qInput.addEventListener('input', function () { fill(qInput.value); });
    qInput.addEventListener('keydown', function (e) {
      var opts = listBox.querySelectorAll('.cdt-o');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        e.preventDefault();
        if (!opts.length) return;
        active = e.key === 'ArrowDown' ? (active + 1) % opts.length : (active - 1 + opts.length) % opts.length;
        mark(opts);
      } else if (e.key === 'Enter'){
        e.preventDefault();
        if (active >= 0 && opts[active]) pick(opts[active].dataset.tz);
        else if (opts.length === 1) pick(opts[0].dataset.tz);
      } else if (e.key === 'Escape'){
        e.preventDefault();
        closePop();
      }
    });
    listBox.addEventListener('mousedown', function (e) {
      var o = e.target && e.target.closest ? e.target.closest('.cdt-o') : null;
      if (!o) return;
      e.preventDefault();
      pick(o.dataset.tz);
    });
    document.addEventListener('mousedown', function (e) {
      if (!pop || pop.hidden) return;
      if (pop.contains(e.target)) return;
      if (e.target && e.target.closest && e.target.closest('.cdt-pick')) return;
      closePop();
    });
    window.addEventListener('resize', closePop);
    /* 只有弹层外面的滚动才关闭；弹层里列表自己滚动（滚轮/拖滚动条）不关 */
    window.addEventListener('scroll', function (e) {
      if (!pop || pop.hidden) return;
      var t = e.target;
      if (t && t.nodeType === 1 && pop.contains(t)) return;
      closePop();
    }, true);
    /* 弹层内滚轮继续滚，不让页面跟着动 */
    pop.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
  }

  function mark(opts){
    for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('on', i === active);
    if (active >= 0 && opts[active] && opts[active].scrollIntoView) opts[active].scrollIntoView({ block: 'nearest' });
  }

  function fill(q){
    var list = Z[cur.c][1], curTz = tzOf(cur.c);
    var key = String(q || '').trim();
    var hit = list.filter(function (x) { return !key || x[0].indexOf(key) >= 0; });
    active = -1;
    if (!hit.length){
      listBox.innerHTML = '<div class="cdt-empty">没有匹配的城市</div>';
      return;
    }
    listBox.innerHTML = hit.map(function (x) {
      return '<button class="cdt-o' + (x[1] === curTz ? ' cur' : '') + '" data-tz="' + x[1] + '">'
        + '<span>' + x[0] + '</span><i>' + diffShort(x[1]) + '</i></button>';
    }).join('');
  }

  function pick(tz){
    var c = cur && cur.c;
    if (!c || !tz) return;
    savePick(c, tz);
    closePop();
    sig = '';
    render();
    tick();
  }

  function closePop(){
    if (!pop) return;
    pop.hidden = true;
    active = -1;
  }

  function openPop(btn){
    ensurePop();
    var c = btn.dataset.c;
    if (!Z[c]) return;
    if (!pop.hidden && cur && cur.c === c){ closePop(); return; }
    cur = { c: c, btn: btn };
    qInput.value = '';
    fill('');
    pop.style.width = 'auto';
    pop.style.minWidth = '0';
    pop.hidden = false;
    var w = Math.max(168, Math.min(248, pop.offsetWidth));
    pop.style.width = w + 'px';
    var r = btn.getBoundingClientRect();
    var ph = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - w - 8));
    var top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    qInput.focus();
    var c0 = listBox.querySelector('.cur');
    if (c0 && c0.scrollIntoView) c0.scrollIntoView({ block: 'nearest' });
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

    box.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.cdt-pick') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      openPop(btn);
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
