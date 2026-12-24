import fs from 'node:fs'

const URL = 'https://aka.doubaocdn.com/s/vpeCS0qPrt'

const r = await fetch(URL, { redirect: 'follow', headers: { 'user-agent': 'deskws-bot' } })
if (r.ok) {
  const buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync('config.js', buf)
  console.log('config.js written', buf.length)
} else {
  console.log('config.js HTTP', r.status)
}

// 幂等：index.html 必须在 config.js 之前加载 plus.js
let h = fs.readFileSync('index.html', 'utf8')
if (h.indexOf('plus.js') < 0) {
  h = h.replace(/(<script src="config\.js[^"]*"><\/script>)/, '<script src="plus.js?v=1"><\/script>\n$1')
  fs.writeFileSync('index.html', h)
  console.log('plus.js tag inserted')
} else {
  console.log('plus.js referenced')
}

const c = fs.readFileSync('config.js', 'utf8')
console.log('config.js len=' + c.length
  + ' noPull=' + (c.indexOf('html,body{overscroll-behavior-y:none}') >= 0)
  + ' contain=' + (c.indexOf('overscroll-behavior-y:contain') >= 0)
  + ' keys=' + (c.indexOf('min-height:56px') >= 0))

fs.writeFileSync('_patch_log.txt', 'len=' + c.length + ' at=' + new Date().toISOString() + '\n')
