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

fs.writeFileSync(FILE, s)
console.log('plus.js', before, '->', s.length)
