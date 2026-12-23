/* 生成 icons-data.js（站点官方图标，data URI 内联，离线可用）
   并把 plus.js 的真图标逻辑换成「内置官方图标 → 站点自身 favicon → 首字母兜底」。
   由 GitHub Actions 运行：.github/workflows/icons-data.yml
   说明：本文件不含正则与反斜杠转义，字符串操作一律用 indexOf / split / slice。 */
import fs from 'fs';

const Q = String.fromCharCode(39);
const SITES = [
  ['im.qq.com', 'https://www.qq.com/favicon.ico'],
  ['weixin.qq.com', 'https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico'],
  ['barnsiloshop.com', 'https://icon.horse/icon/barnsiloshop.com?size=64'],
  ['supabase.com', 'https://icon.horse/icon/supabase.com?size=64'],
  ['www.exchangerate-api.com', 'https://icon.horse/icon/www.exchangerate-api.com?size=48'],
  ['www.pbc.gov.cn', 'https://icon.horse/icon/www.pbc.gov.cn?size=32'],
  ['www.boc.cn', 'https://icon.horse/icon/www.boc.cn?size=32'],
  ['www.feishu.cn', 'https://icon.horse/icon/feishu.cn?size=64'],
  ['github.com', 'https://icon.horse/icon/github.com?size=64'],
  ['foodsaha.com', 'https://foodsaha.com/favicon.svg']
];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function grab(url) {
  const c = new AbortController();
  const tm = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { 'user-agent': UA, accept: '*/*' } });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return b.length > 90 ? b : null;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
function kind(b) {
  if (b.slice(0, 300).toString().includes('<svg')) return 'image/svg+xml';
  if (b.slice(1, 4).toString() === 'PNG') return 'image/png';
  if (b.slice(0, 4).toString() === 'GIF8') return 'image/gif';
  return null;
}

const map = {};
for (const item of SITES) {
  const host = item[0];
  let done = false;
  const alt = 'https://' + host.split('www.').join('') + '/favicon.ico';
  for (const u of [item[1], alt]) {
    const b = await grab(u);
    const m = b ? kind(b) : null;
    if (!b || !m) continue;
    map[host] = 'data:' + m + ';base64,' + b.toString('base64');
    console.log('OK', host, m, b.length, u);
    done = true;
    break;
  }
  if (!done) console.log('MISS', host);
}
const hosts = Object.keys(map);
if (hosts.length < 5) throw new Error('too few icons: ' + hosts.length);
const body = hosts.map((k) => '  ' + Q + k + Q + ': ' + Q + map[k] + Q).join(',\n');
const dataJs = '/* 内置站点官方图标（data URI 内联，离线可用；由 .github/scripts/gen-icons.mjs 生成） */\nwindow.CDP_ICONS = {\n' + body + '\n};\n';
fs.writeFileSync('icons-data.js', dataJs, 'utf8');
console.log('icons-data.js bytes', Buffer.byteLength(dataJs), 'hosts', hosts.length);

/* ---------- plus.js 补丁 ---------- */
const OLD_CSS = '    + ' + Q + '.fav .cdp-fi{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;background:#fff}' + Q;
const NEW_CSS = '    + ' + Q + '.fav .cdp-fi{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;border-radius:inherit;background:#f5f9ff;padding:2px;opacity:0;transition:opacity .16s}' + Q + '\n'
  + '    + ' + Q + '.fav .cdp-fi.ok{opacity:1}' + Q + '\n'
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
      if (!(fav.textContent || '').trim()) fav.textContent = (host || '\\u00b7').charAt(0).toUpperCase();
      var chain = iconChain(host);
      if (!chain.length) continue;
      var img = document.createElement('img');
      img.className = 'cdp-fi'; img.alt = '';
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.setAttribute('data-i', '0');
      (function (im, ch) {
        var guard = setTimeout(function () { if (im.parentNode) im.parentNode.removeChild(im); if (fav) fav.classList.remove('has-ico'); }, 4500);
        im.addEventListener('load', function () { clearTimeout(guard); im.classList.add('ok'); if (fav) fav.classList.add('has-ico'); });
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
const B_START = '  /* ---------- 真图标 ---------- */';
const B_END = '  function toggleIcons() {';

let s = fs.readFileSync('plus.js', 'utf8');
if (s.indexOf(OLD_CSS) < 0) throw new Error('css anchor missing');
s = s.replace(OLD_CSS, NEW_CSS);
const i = s.indexOf(B_START), j = s.indexOf(B_END);
if (i < 0 || j < 0 || j < i) throw new Error('block anchor missing');
s = s.slice(0, i) + NEW_BLOCK + s.slice(j);
s = s.replace('plus-1b', 'plus-1c');
if (s.indexOf('icons-data.js') < 0) throw new Error('patch failed');
if (s.indexOf('duckduckgo') >= 0) throw new Error('old icon source still present');
fs.writeFileSync('plus.js', s, 'utf8');
console.log('plus.js patched bytes', Buffer.byteLength(s));
