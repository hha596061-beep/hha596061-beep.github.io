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
    s = s.replace(
      anchor,
      [
        'function doCheckUpdate() {',
        '  var a = window.DeskWSApp;',
        "  if (a && typeof a.checkUpdate === 'function') { try { a.checkUpdate(); return; } catch (e) {} }",
        '  var d = window.deskws;',
        "  if (d && typeof d.checkUpdate === 'function') { try { d.checkUpdate(); return; } catch (e) {} }",
        "  tip('正在检查更新…');",
        "  fetch('version.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (v) {",
        "    tip('网页版打开即最新；App 最新版 v' + (v.version || '') + '，可在应用内更新');",
        "  }).catch(function () { tip('检查失败，请稍后再试'); });",
        '}',
        anchor
      ].join('\n')
    )
    console.log('doCheckUpdate injected')
  } else {
    console.log('WARN: anchor for doCheckUpdate not found')
  }
} else {
  console.log('doCheckUpdate already present')
}

/* 3) 浏览器里点「检查更新」→ 直接给出可下载的安装包（App 更新器坏掉时的兜底通道） */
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
