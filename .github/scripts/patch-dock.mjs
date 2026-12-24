import fs from 'node:fs'

const FILE = 'plus.js'
let s = fs.readFileSync(FILE, 'utf8')
const before = s.length

/* 1) 「添加到桌面」按钮 → 「检查更新」 */
const btnRe = /var inst = act\('cdpInstall'[\s\S]*?body\.appendChild\(inst\);/
if (btnRe.test(s)) {
  s = s.replace(
    btnRe,
    [
      "var upd = act('cdpUpdate', '⟳', 'ok', '检查更新', '有新版就在应用里直接更新');",
      "upd.onclick = function () { doCheckUpdate(); };",
      "body.appendChild(upd);"
    ].join('\n')
  )
  console.log('button replaced')
} else if (/cdpUpdate/.test(s)) {
  console.log('button already replaced')
} else {
  console.log('WARN: install button pattern not found')
}

/* 2) 注入 doCheckUpdate */
if (s.indexOf('function doCheckUpdate') < 0) {
  const anchor = 'function doInstall() {'
  if (s.indexOf(anchor) >= 0) {
    s = s.replace(anchor, ['function doCheckUpdate() {', '  var a = window.DeskWSApp;', "  if (a && typeof a.checkUpdate === 'function') { try { a.checkUpdate(); return; } catch (e) {} }", '  var d = window.deskws;', "  if (d && typeof d.checkUpdate === 'function') { try { d.checkUpdate(); return; } catch (e) {} }", "  tip('正在检查更新…');", "  fetch('version.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (v) {", "    tip('网页版打开即最新；App 最新版 v' + (v.version || '') + '，可在应用内更新');", "  }).catch(function () { tip('检查失败，请稍后再试'); });", '}', anchor].join('\n'))
    console.log('doCheckUpdate injected')
  } else {
    console.log('WARN: anchor for doCheckUpdate not found')
  }
} else {
  console.log('doCheckUpdate already present')
}

/* 3) 浏览器里点「检查更新」→ 直接给出可下载的安装包 */
const OLD_TIP = "    tip('网页版打开即最新；App 最新版 v' + (v.version || '') + '，可在应用内更新');"
const NEW_TIP =
  "    var _m = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''), _t = _m ? (v.android || null) : (v.desktop || null); " +
  "if (_t && _t.url) { if (confirm('最新 App 版本 v' + (_t.version || '') + '，点「确定」开始下载安装包')) { window.location.href = _t.url; } } " +
  "else { tip('网页版打开即最新'); }"
if (s.indexOf(OLD_TIP) >= 0) {
  s = s.replace(OLD_TIP, NEW_TIP)
  console.log('download fallback added')
} else if (s.indexOf('_t.url') >= 0) {
  console.log('download fallback already present')
} else {
  console.log('WARN: tip line not found')
}

fs.writeFileSync(FILE, s)
console.log('plus.js', before, '->', s.length)

/* 4) config.js：口令框不再声明为 password（安卓部分 ROM 会强制系统安全键盘、屏蔽第三方输入法） */
const CFG = 'config.js'
let cjs = fs.readFileSync(CFG, 'utf8')
const OLD_PW =
  '<input id="cdPassInput" type="password" placeholder="请输入口令" spellcheck="false" autocomplete="off">'
const NEW_PW =
  '<input id="cdPassInput" type="text" class="pw-mask" placeholder="请输入口令" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" inputmode="text" enterkeyhint="done">'
if (cjs.includes(OLD_PW)) {
  cjs = cjs.replace(OLD_PW, NEW_PW)
  fs.writeFileSync(CFG, cjs)
  console.log('config.js: 口令框 password -> text')
} else if (cjs.includes('pw-mask')) {
  console.log('config.js: already patched')
} else {
  console.log('WARN config.js: 未匹配到口令框')
}

/* 5) index.html：圆点遮蔽样式 + config.js 引用加版本（避免浏览器拿旧缓存，重开一次就是新版） */
const HTML = 'index.html'
let htm = fs.readFileSync(HTML, 'utf8')
const CSS5 = 'input.pw-mask{-webkit-text-security:disc;text-security:disc;letter-spacing:.06em}'
if (!htm.includes('input.pw-mask')) {
  const k = htm.lastIndexOf('</style>')
  if (k > 0) {
    htm = htm.slice(0, k) + CSS5 + htm.slice(k)
    console.log('index.html: 追加 pw-mask 遮蔽样式')
  } else {
    console.log('WARN index.html: 未找到 </style>')
  }
} else {
  console.log('index.html: 样式已存在')
}
if (htm.includes('<script src="config.js"></script>')) {
  htm = htm.replace('<script src="config.js"></script>', '<script src="config.js?v=20261224"></script>')
  console.log('index.html: config.js 引用加版本参数')
}
fs.writeFileSync(HTML, htm)
