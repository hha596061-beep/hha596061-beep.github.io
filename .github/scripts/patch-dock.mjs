import fs from 'node:fs'
import { execSync } from 'node:child_process'

/* 一次性：用 CDN 上的新版覆盖仓库里的三份前端文件（手机端多页面 + 柔光玻璃 + 吸顶 + 最近打开）
   跑完这轮后把 DOWNLOADS 清空即可，脚本会变成 no-op。 */
const DOWNLOADS = [
  ['config.js', 'https://aka.doubaocdn.com/s/ZenA74kyXk'],
  ['memo.js', 'https://aka.doubaocdn.com/s/UlkN6qAko5'],
  ['index.html', 'https://aka.doubaocdn.com/s/ElvnoZ0LvL']
]

async function pull(name, url) {
  const r = await fetch(url, { redirect: 'follow' })
  if (!r.ok) throw new Error(`${name} download failed: ${r.status}`)
  const buf = Buffer.from(await r.arrayBuffer())
  const old = fs.existsSync(name) ? fs.readFileSync(name) : Buffer.alloc(0)
  if (buf.length === old.length && buf.equals(old)) {
    console.log(`${name} unchanged (${buf.length})`)
    return false
  }
  fs.writeFileSync(name, buf)
  console.log(`${name} ${old.length} -> ${buf.length}`)
  return true
}

let changed = 0
for (const [name, url] of DOWNLOADS) {
  try {
    if (await pull(name, url)) changed++
  } catch (e) {
    console.log('ERROR', name, e.message)
  }
}
console.log('files changed:', changed)

/* 兜底：确认 index.html 引用的 config.js 版本号已经换成 c 后缀 */
try {
  let h = fs.readFileSync('index.html', 'utf8')
  if (h.indexOf('config.js?v=20261224c') < 0 && h.indexOf('config.js?v=20261224') >= 0) {
    h = h.replace(/config\.js\?v=20261224(?!c)/, 'config.js?v=20261224c')
    fs.writeFileSync('index.html', h)
    console.log('index.html version string bumped')
  }
} catch (e) {
  console.log('WARN index.html check:', e.message)
}

/* 二次兜底：确保 plus.js 里「检查更新」入口还在（本轮不动 plus.js，只做核对） */
try {
  const p = fs.readFileSync('plus.js', 'utf8')
  console.log('plus.js has cdpUpdate:', p.indexOf("'cdpUpdate'") >= 0)
} catch (e) {}

console.log('done at', new Date().toISOString())
try { console.log(execSync('git status --porcelain', { encoding: 'utf8' })) } catch (e) {}
