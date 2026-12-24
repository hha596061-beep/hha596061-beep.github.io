import fs from 'node:fs'

const log = []

/* 1) config.js：口令框不再声明为 password。
   安卓部分 ROM（小米/华为/荣耀等）会对 type=password 的输入框强制启用系统安全键盘，
   把用户设置的第三方输入法屏蔽掉。改成 text 后走普通输入法通道，第三方输入法正常可用。
   隐私靠 CSS 圆点遮蔽保证。 */
const CFG = 'config.js'
let c = fs.readFileSync(CFG, 'utf8')
const OLD = '<input id="cdPassInput" type="password" placeholder="请输入口令" spellcheck="false" autocomplete="off">'
const NEW = '<input id="cdPassInput" type="text" class="pw-mask" placeholder="请输入口令" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" inputmode="text" enterkeyhint="done">'
if (c.includes(OLD)) {
  c = c.replace(OLD, NEW)
  fs.writeFileSync(CFG, c)
  log.push('config.js: 口令框 password -> text + 圆点遮蔽')
} else if (c.includes('class="pw-mask"')) {
  log.push('config.js: 已是最新')
} else {
  log.push('WARN config.js: 未匹配到口令框')
}

/* 2) index.html：圆点遮蔽样式 + config.js 版本参数防旧缓存 */
const HTML = 'index.html'
let h = fs.readFileSync(HTML, 'utf8')
const CSS = 'input.pw-mask{-webkit-text-security:disc;text-security:disc;letter-spacing:.06em}'
if (!h.includes('input.pw-mask')) {
  const i = h.lastIndexOf('</style>')
  if (i > 0) {
    h = h.slice(0, i) + CSS + h.slice(i)
    log.push('index.html: 追加 pw-mask 遮蔽样式')
  } else {
    log.push('WARN index.html: 未找到 </style>')
  }
} else {
  log.push('index.html: 样式已存在')
}
if (h.includes('<script src="config.js"></script>')) {
  h = h.replace('<script src="config.js"></script>', '<script src="config.js?v=20261224"></script>')
  log.push('index.html: config.js 引用加版本参数')
}
fs.writeFileSync(HTML, h)

console.log(log.join('\n'))
