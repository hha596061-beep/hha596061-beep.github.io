/* 生成 icons-data.js（站点官方图标，data URI 内联，离线可用）
   并把 plus.js 的真图标逻辑换成「内置官方图标 → 站点自身 favicon → 首字母兜底」。
   由 GitHub Actions 运行：.github/workflows/icons-data.yml（每天自动跑一次）
   站点清单自动来自 Supabase bookmarks 表，因此以后新增网址无需手工维护。
   说明：本文件不含正则与反斜杠转义，字符串操作一律用 indexOf / split / slice。 */
import fs from 'fs';

const Q = String.fromCharCode(39);
const NL = String.fromCharCode(10);
const BS = String.fromCharCode(92);
const SB = 'https://ojjianlwndmuwxkpxxmb.supabase.co';
const SBKEY = 'sb_publishable_p8LCDf3nh3PM00aBBX83Cw_tN-sSgRo';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAXB = 90000;

/* 已知站点的人工最优图标源（其余站点走通用探测） */
const SITES = [
  ['im.qq.com', 'https://www.qq.com/favicon.ico'],
  ['weixin.qq.com', 'https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico'],
  ['barnsiloshop.com', 'https://icon.horse/icon/barnsiloshop.com?size=48'],
  ['supabase.com', 'https://icon.horse/icon/supabase.com?size=48'],
  ['exchangerate-api.com', 'https://icon.horse/icon/www.exchangerate-api.com?size=48'],
  ['pbc.gov.cn', 'https://icon.horse/icon/www.pbc.gov.cn?size=32'],
  ['boc.cn', 'https://icon.horse/icon/www.boc.cn?size=32'],
  ['feishu.cn', 'https://icon.horse/icon/feishu.cn?size=48'],
  ['github.com', 'https://icon.horse/icon/github.com?size=48'],
  ['foodsaha.com', 'https://foodsaha.com/favicon.svg']
];
const PRE = {};
for (const it of SITES) PRE[it[0]] = it[1];

/* 常用官网推荐集：页面首次加载时自动补齐到收藏里（已存在或用户删过的会跳过） */
const SEEDS = [
  ['百度', 'https://www.baidu.com/', '搜索入口', '工具'],
  ['Google', 'https://www.google.com/', '国际搜索', '工具'],
  ['ChatGPT', 'https://chatgpt.com/', 'AI 对话', '工具'],
  ['Claude', 'https://claude.ai/', 'AI 长文与代码', '工具'],
  ['高德地图', 'https://www.amap.com/', '路线与导航', '工具'],
  ['阿里云', 'https://www.aliyun.com/', '云服务控制台', '工具'],
  ['知乎', 'https://www.zhihu.com/', '问答与经验', '学习'],
  ['CSDN', 'https://www.csdn.net/', '技术文章', '学习'],
  ['掘金', 'https://juejin.cn/', '开发者社区', '学习'],
  ['Stack Overflow', 'https://stackoverflow.com/', '编程问答', '学习'],
  ['MDN', 'https://developer.mozilla.org/zh-CN/', '前端文档', '学习'],
  ['维基百科', 'https://zh.wikipedia.org/', '百科', '学习'],
  ['微博', 'https://weibo.com/', '热点与热搜', '资讯'],
  ['新浪新闻', 'https://news.sina.com.cn/', '国内新闻', '资讯'],
  ['X', 'https://x.com/', '实时动态', '资讯'],
  ['BBC', 'https://www.bbc.com/', '国际新闻', '资讯'],
  ['哔哩哔哩', 'https://www.bilibili.com/', '视频与教程', '娱乐'],
  ['YouTube', 'https://www.youtube.com/', '视频', '娱乐'],
  ['豆瓣', 'https://www.douban.com/', '影视评分', '娱乐'],
  ['淘宝', 'https://www.taobao.com/', '网购', '生活'],
  ['京东', 'https://www.jd.com/', '自营与物流', '生活'],
  ['小红书', 'https://www.xiaohongshu.com/', '种草与攻略', '生活'],
  ['12306', 'https://www.12306.cn/', '火车票', '生活'],
  ['Amazon', 'https://www.amazon.com/', '海外购物', '生活'],
  ['Yahoo Finance', 'https://finance.yahoo.com/', '美股与汇率行情', '金融'],
  ['TradingView', 'https://www.tradingview.com/', 'K 线与技术图表', '金融'],
  ['国家外汇管理局', 'https://www.safe.gov.cn/', '外汇政策与数据', '金融'],
  ['Notion', 'https://www.notion.so/', '笔记与项目', '工作'],
  ['LinkedIn', 'https://www.linkedin.com/', '职场人脉', '工作'],
  ['国家政务服务平台', 'https://gjzwfw.www.gov.cn/', '办事与证照', '生活'],
  ['中国天气网', 'https://www.weather.com.cn/', '天气预报', '生活'],
  ['支付宝', 'https://www.alipay.com/', '支付与生活服务', '生活'],
  ['美团', 'https://www.meituan.com/', '外卖与到店', '生活'],
  ['拼多多', 'https://www.pinduoduo.com/', '网购', '生活'],
  ['携程', 'https://www.ctrip.com/', '机票酒店', '生活'],
  ['顺丰速运', 'https://www.sf-express.com/', '快递查询', '生活'],
  ['腾讯文档', 'https://docs.qq.com/', '在线文档', '工具'],
  ['百度网盘', 'https://pan.baidu.com/', '文件存储', '工具'],
  ['腾讯云', 'https://cloud.tencent.com/', '云服务', '工具'],
  ['豆包', 'https://www.doubao.com/', 'AI 助手', '工具'],
  ['Kimi', 'https://kimi.moonshot.cn/', '长文阅读', '工具'],
  ['东方财富', 'https://www.eastmoney.com/', '行情与资讯', '金融'],
  ['中国货币网', 'https://www.chinamoney.com.cn/', '人民币汇率与拆借', '金融'],
  ['上海证券交易所', 'https://www.sse.com.cn/', '上交所公告', '金融'],
  ['新浪财经', 'https://finance.sina.com.cn/', '财经新闻', '金融'],
  ['澎湃新闻', 'https://www.thepaper.cn/', '时政深度', '资讯'],
  ['36氪', 'https://36kr.com/', '商业科技', '资讯'],
  ['少数派', 'https://sspai.com/', '效率工具', '资讯'],
  ['中国大学MOOC', 'https://www.icourse163.org/', '公开课', '学习'],
  ['菜鸟教程', 'https://www.runoob.com/', '编程入门', '学习'],
  ['钉钉', 'https://www.dingtalk.com/', '考勤与审批', '工作'],
  ['语雀', 'https://www.yuque.com/', '知识库', '工作']
];
const SEED_HOSTS = SEEDS.map((x) => normHost(x[1]));

function normHost(u) {
  let s = String(u == null ? '' : u).trim().toLowerCase();
  if (!s) return '';
  const p = s.indexOf('://');
  if (p >= 0) s = s.slice(p + 3);
  const sp = s.indexOf(' ');
  if (sp >= 0) s = s.slice(0, sp);
  s = s.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  if (s.indexOf('www.') === 0) s = s.slice(4);
  if (s.charAt(s.length - 1) === '.') s = s.slice(0, -1);
  return s;
}

async function cloudHosts() {
  try {
    const r = await fetch(SB + '/rest/v1/bookmarks?select=url', { headers: { apikey: SBKEY, authorization: 'Bearer ' + SBKEY, accept: 'application/json' } });
    if (!r.ok) { console.log('cloud http', r.status); return []; }
    const arr = await r.json();
    const out = arr.map((x) => normHost(x && x.url)).filter((h) => h && h.indexOf('.') > 0);
    return [...new Set(out)];
  } catch (e) { console.log('cloud ERR', String(e && e.message ? e.message : e)); return []; }
}

async function grab(url) {
  const c = new AbortController();
  const tm = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { 'user-agent': UA, accept: '*/*' } });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length < 90 || b.length > MAXB) return null;
    return b;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
function kind(b) {
  if (b.slice(0, 400).toString().includes('<svg')) return 'image/svg+xml';
  if (b.slice(1, 4).toString() === 'PNG') return 'image/png';
  if (b.slice(0, 4).toString() === 'GIF8') return 'image/gif';
  return null;
}

/* 保留上一版已抓到的图标，避免某次网络抖动导致数量骤减（过大的丢掉重抓，控制体积） */
const map = {};
if (fs.existsSync('icons-data.js')) {
  const old = fs.readFileSync('icons-data.js', 'utf8').split(NL);
  for (const line of old) {
    const seg = line.trim();
    if (seg.charAt(0) !== Q) continue;
    const p = seg.indexOf(Q + ': ' + Q);
    if (p < 2) continue;
    const k = seg.slice(1, p);
    let v = seg.slice(p + 4).trim();
    if (v.slice(-2) === Q + ',') v = v.slice(0, -2);
    else if (v.slice(-1) === Q) v = v.slice(0, -1);
    if (v.length > 17000) continue;
    if (k && v.indexOf('data:') === 0 && !map[k]) map[k] = v;
  }
  console.log('carry over', Object.keys(map).length);
}

const hosts = await cloudHosts();
console.log('cloud hosts', hosts.length, hosts.join(','));
const list = [...new Set([...hosts, ...Object.keys(PRE), ...Object.keys(map), ...SEED_HOSTS])];

for (const host of list) {
  if (map[host]) continue;
  const cands = [];
  if (PRE[host]) cands.push(PRE[host]);
  cands.push('https://icon.horse/icon/' + host + '?size=48');
  cands.push('https://' + host + '/favicon.ico');
  cands.push('https://' + host + '/apple-touch-icon.png');
  cands.push('https://' + host + '/favicon.png');
  cands.push('https://www.' + host + '/favicon.ico');
  let hit = '';
  for (const u of cands) {
    const b = await grab(u);
    const m = b ? kind(b) : null;
    if (!b || !m) continue;
    if (b.length > 12000) continue;
    map[host] = 'data:' + m + ';base64,' + b.toString('base64');
    console.log('OK', host, m, b.length, u);
    hit = u;
    break;
  }
  if (!hit) console.log('MISS', host);
}
/* 去重：同时存在 host 与 www.host 时只保留不带 www 的一份 */
for (const k of Object.keys(map)) {
  if (k.indexOf('www.') === 0 && map[k.slice(4)]) delete map[k];
}
const keys = Object.keys(map);
if (keys.length < 5) throw new Error('too few icons: ' + keys.length);
const body = keys.map((k) => '  ' + Q + k + Q + ': ' + Q + map[k] + Q).join(',' + NL);
const FXJS = `(function(){try{
  function el(i){ return document.getElementById(i); }
  function sync(){
    var L = document.querySelector('.col-left'), X = el('cdpFxx');
    if (!L || !X) return false;
    var on = X.classList.contains('open');
    if (on !== L.classList.contains('fx-open')) L.classList.toggle('fx-open', on);
    return true;
  }
  var ob = null;
  function hook(){
    var X = el('cdpFxx');
    if (!X) return false;
    if (ob) return true;
    try { ob = new MutationObserver(function(){ sync(); }); ob.observe(X, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    sync();
    return true;
  }
  var waits = [0, 250, 600, 1200, 2400, 4000];
  for (var i = 0; i < waits.length; i++) setTimeout(function(){ if (!hook()) sync(); }, waits[i]);
  document.addEventListener('click', function(){ setTimeout(sync, 40); setTimeout(sync, 240); setTimeout(sync, 600); }, true);
}catch(e){}})();`;
const FIX = '(function(){try{if(document.getElementById(' + Q + 'cdpDeadFix' + Q + '))return;var s=document.createElement(' + Q + 'style' + Q + ');s.id=' + Q + 'cdpDeadFix' + Q + ';s.textContent=' + Q + '.bk .cdp-dead-tag{left:auto!important;right:10px!important;top:10px!important;bottom:auto!important;line-height:1.4!important}#bmGrid .fav:not(.has-ico){color:#fff!important;text-shadow:0 1px 3px rgba(4,10,18,.35)}#bmGrid .bk.cdp-dead .fav{filter:none!important;opacity:1!important}@media (min-width:1081px){.col-left{overflow-y:auto!important;overscroll-behavior:contain;padding-right:2px}.col-left>.brand,.col-left>.fx{flex:none!important}.col-left>.calc{flex:1 1 auto!important;min-height:0!important}.col-left.fx-open>.calc{min-height:400px!important}}@media (min-width:1081px) and (max-height:980px){.col-left .card.fx .watch-grid{grid-auto-rows:32px!important}.col-left .card.fx .watch-grid .chip{padding-top:2px!important;padding-bottom:2px!important}.col-left .card.fx .rows{gap:6px!important}.col-left .card.fx .rows .row{padding-top:5px!important;padding-bottom:5px!important}.col-left .card.fx .headline{padding-top:2px!important;padding-bottom:2px!important}}' + Q + ';document.head.appendChild(s);}catch(e){}})();' + NL + FXJS + NL;
const DEADFIX = `/* 失效自检纠偏：https 页面无法探测 http 站点（混合内容拦截），这类误报一律不标记 */
(function () {
  var KD = 'currency-desk.dead.v1';
  function arr() { try { return JSON.parse(localStorage.getItem(KD) || '[]') || []; } catch (e) { return []; } }
  function bms() { try { return (typeof bookmarks !== 'undefined' && bookmarks) ? bookmarks : []; } catch (e) { return []; } }
  function ukey2(u) { try { return (typeof ukey === 'function') ? String(ukey(u)) : String(u); } catch (e) { return String(u); } }
  var busy = false;
  function paint(keep) {
    var m = {};
    for (var q = 0; q < keep.length; q++) m[keep[q]] = 1;
    var list = bms(), cards = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], id = c.getAttribute('data-id'), b = null;
      for (var j = 0; j < list.length; j++) if (String(list[j].id) === String(id)) { b = list[j]; break; }
      var bad = b ? !!m[ukey2(b.url)] : false;
      c.classList.toggle('cdp-dead', bad);
      var tg = c.querySelector('.cdp-dead-tag');
      if (bad && !tg) {
        var s = document.createElement('span');
        s.className = 'cdp-dead-tag';
        s.textContent = '打不开';
        c.appendChild(s);
      } else if (!bad && tg && tg.parentNode) tg.parentNode.removeChild(tg);
    }
  }
  function sanitize() {
    if (busy) return;
    var a = arr();
    if (!a.length) return;
    var list = bms(), keep = [], drop = [];
    for (var i = 0; i < a.length; i++) {
      var k = String(a[i]), hit = null;
      for (var j = 0; j < list.length; j++) if (ukey2(list[j].url) === k) { hit = list[j]; break; }
      if (hit && String(hit.url).toLowerCase().indexOf('http://') === 0) drop.push(k);
      else keep.push(k);
    }
    if (!drop.length) return;
    busy = true;
    try { localStorage.setItem(KD, JSON.stringify(keep)); } catch (e) {}
    paint(keep);
    setTimeout(function () { busy = false; }, 80);
  }
  var ds = [0, 700, 1600, 3200, 5200, 8000];
  for (var t = 0; t < ds.length; t++) setTimeout(sanitize, ds[t]);
  var g = document.getElementById('bmGrid');
  if (g) { try { new MutationObserver(function () { sanitize(); }).observe(g, { subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {} }
})();
`;
const SEEDJS = `/* 常用官网推荐集：自动补齐到收藏（已存在跳过；用户删过的写入 REMOVED 名单后不再补） */
var CDP_SEEDS = ` + JSON.stringify(SEEDS.map((x) => ({ t: x[0], u: x[1], n: x[2], g: x[3] }))) + `;
(function () {
  var VER = 'cdp.seeds.v1';
  function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ensureTags() {
    try {
      if (typeof TAGS === 'undefined' || !Array.isArray(TAGS) || typeof saveTags !== 'function') return;
      var colors = { '生活': '#5fd0c8', '娱乐': '#ffa06b' };
      var need = {}, has = {}, added = 0, k;
      for (var i = 0; i < CDP_SEEDS.length; i++) need[CDP_SEEDS[i].g] = 1;
      for (var j = 0; j < TAGS.length; j++) if (TAGS[j] && TAGS[j].k) has[TAGS[j].k] = 1;
      for (k in need) {
        if (has[k]) continue;
        TAGS.push({ k: k, c: colors[k] || 'hsl(200 68% 62%)' });
        has[k] = 1; added++;
      }
      if (added > 0) { saveTags(); try { renderTags(); } catch (e) {} }
    } catch (e) {}
  }
  function run() {
    try {
      if (typeof bookmarks === 'undefined' || !Array.isArray(bookmarks) || !bookmarks.length) return false;
      if (typeof saveBm !== 'function' || typeof renderBm !== 'function' || typeof ukey !== 'function') return false;
      if (!document.querySelector('#bmGrid .bk')) return false;
      if (ls(VER) !== '1') { ensureTags(); lss(VER, '1'); }
      var have = {}, skip = {};
      for (var i = 0; i < bookmarks.length; i++) { var b = bookmarks[i]; if (b && b.url) have[String(ukey(b.url))] = 1; }
      try { (JSON.parse(ls('currency-desk.removed-shared.v1') || '[]') || []).forEach(function (k) { skip[String(k)] = 1; }); } catch (e) {}
      var add = 0;
      for (var j = 0; j < CDP_SEEDS.length; j++) {
        var it = CDP_SEEDS[j], k = String(ukey(it.u));
        if (have[k] || skip[k]) continue;
        bookmarks.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), title: it.t, url: it.u, note: it.n, tag: it.g, created: Date.now() - (j + 1) * 1000 });
        have[k] = 1; add++;
      }
      if (add > 0) {
        saveBm();
        try { renderBm(); } catch (e) {}
        try { if (typeof renderTags === 'function') renderTags(); } catch (e) {}
      }
      return true;
    } catch (e) { return false; }
  }
  var ts = [200, 700, 1500, 3000, 5500];
  for (var t = 0; t < ts.length; t++) setTimeout(run, ts[t]);
  window.addEventListener('load', function () { setTimeout(run, 1500); setTimeout(run, 3500); });
})();`;
const dataJs = '/* 内置站点官方图标（data URI 内联，离线可用；由 .github/scripts/gen-icons.mjs 自动生成） */' + NL + FIX + SEEDJS + NL + DEADFIX + 'window.CDP_ICONS = {' + NL + body + NL + '};' + NL;
fs.writeFileSync('icons-data.js', dataJs, 'utf8');
console.log('icons-data.js bytes', Buffer.byteLength(dataJs), 'hosts', keys.length);

/* ---------- plus.js 补丁 ---------- */
const OLD_CSS = '    + ' + Q + '.fav .cdp-fi{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;background:#fff}' + Q;
const NEW_CSS = '    + ' + Q + '.fav .cdp-fi{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;border-radius:inherit;background:#f5f9ff;padding:2px;opacity:0;transition:opacity .16s}' + Q + NL
  + '    + ' + Q + '.fav .cdp-fi.ok{opacity:1}' + Q + NL
  + '    + ' + Q + '.fav.has-ico{color:transparent!important}' + Q;

const NEW_BLOCK = `  /* ---------- 真图标：内置官方图标 → 站点自身 favicon → 首字母兜底 ---------- */
  var ICO = null;
  function iconOn() { return lsg(K.icon, '1') === '1'; }
  function hostFix(h) {
    var s = String(h == null ? '' : h).trim().toLowerCase();
    if (!s) return '';
    var p = s.indexOf('://');
    if (p >= 0) s = s.slice(p + 3);
    var sp = s.indexOf(' ');
    if (sp >= 0) s = s.slice(0, sp);
    s = s.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
    if (s.indexOf('www.') === 0) s = s.slice(4);
    if (s.charAt(s.length - 1) === '.') s = s.slice(0, -1);
    return s;
  }
  function iconChain(host) {
    if (!host) return [];
    var b = ICO && (ICO[host] || ICO['www.' + host]);
    if (b) return [b];
    return ['https://' + host + '/favicon.ico', 'https://' + host + '/apple-touch-icon.png', 'https://' + host + '/favicon.png'];
  }
  function ensureIconsData(cb) {
    if (window.CDP_ICONS) { ICO = window.CDP_ICONS; return cb(); }
    if (document.getElementById('cdpIconsData')) { setTimeout(cb, 250); return; }
    var s = document.createElement('script');
    s.id = 'cdpIconsData';
    s.src = 'icons-data.js?v=1';
    s.async = true;
    var done = false;
    var fin = function () { if (done) return; done = true; ICO = window.CDP_ICONS || null; cb(); };
    s.onload = fin; s.onerror = fin;
    document.head.appendChild(s);
    setTimeout(fin, 2000);
  }
  function hasColor(im) {
    try {
      var w = 24, h = 24, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var cx = cv.getContext('2d');
      cx.clearRect(0, 0, w, h);
      cx.drawImage(im, 0, 0, w, h);
      var d = cx.getImageData(0, 0, w, h).data;
      var col = 0, tot = 0;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 40) continue;
        tot++;
        var r = d[i], g = d[i + 1], b = d[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mx > 10 && (mx - mn) / mx > 0.22) col++;
      }
      if (!tot) return false;
      return (col / tot) >= 0.08;
    } catch (e) { return true; }
  }
  function decorateIcons() {
    if (!iconOn()) return;
    if (!ICO && window.CDP_ICONS) ICO = window.CDP_ICONS;
    if (!ICO) { ensureIconsData(function () { try { decorateIcons(); } catch (e) {} }); return; }
    var cards = document.querySelectorAll('#bmGrid .bk');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.querySelector('.fav .cdp-fi')) continue;
      var fav = c.querySelector('.fav'), he = c.querySelector('.host');
      if (!fav || !he) continue;
      var host = hostFix(he.firstChild ? String(he.firstChild.textContent) : he.textContent);
      if (!(fav.textContent || '').trim()) fav.textContent = (host || '${BS}u00b7').charAt(0).toUpperCase();
      var chain = iconChain(host);
      if (!chain.length) continue;
      var img = document.createElement('img');
      img.className = 'cdp-fi'; img.alt = '';
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.setAttribute('data-i', '0');
      (function (im, ch) {
        var guard = setTimeout(function () { if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); }, 4500);
        im.addEventListener('load', function () {
          clearTimeout(guard);
          if (!hasColor(im)) { if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); return; }
          im.classList.add('ok');
          if (fav) fav.classList.add('has-ico');
        });
        im.addEventListener('error', function () {
          var n = Number(im.getAttribute('data-i')) + 1;
          if (n < ch.length) { im.setAttribute('data-i', String(n)); im.src = ch[n]; }
          else { clearTimeout(guard); if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); }
        });
        im.src = ch[0];
      })(img, chain);
      fav.appendChild(img);
    }
  }

`;
const B_START = '  /* ---------- 真图标';
const B_END = '  function toggleIcons() {';

let s = fs.readFileSync('plus.js', 'utf8');
if (s.indexOf(OLD_CSS) < 0) {
  if (s.indexOf('.fav .cdp-fi.ok{opacity:1}') >= 0) { console.log('css already patched, skip'); }
  else throw new Error('css anchor missing');
} else {
  s = s.replace(OLD_CSS, NEW_CSS);
}
const i = s.indexOf(B_START), j = s.indexOf(B_END);
if (i < 0 || j < 0 || j < i) throw new Error('block anchor missing');
s = s.slice(0, i) + NEW_BLOCK + s.slice(j);
if (s.indexOf('plus-1b') >= 0) s = s.split('plus-1b').join('plus-1c');
if (s.indexOf('plus-1c') >= 0) s = s.split('plus-1c').join('plus-1d');
if (s.indexOf('icons-data.js') < 0) throw new Error('patch failed');
if (s.indexOf('duckduckgo') >= 0) throw new Error('old icon source still present');
fs.writeFileSync('plus.js', s, 'utf8');
console.log('plus.js patched bytes', Buffer.byteLength(s));
