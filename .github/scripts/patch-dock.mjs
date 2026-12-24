import fs from 'node:fs'
import { execSync } from 'node:child_process'

/* 一次性：用 CDN 上的新版覆盖仓库里的三份前端文件（手机端多页面 + 柔光玻璃 + 吸顶 + 最近打开）
   跑完这轮后把 DOWNLOADS 清空即可，脚本会变成 no-op。 */
const DOWNLOADS = [
  ['config.js', 'https://aka.doubaocdn.com/s/ZenA74kyXk'],
  ['memo.js', 'https://aka.doubaocdn.com/s/UlkN6qAko5'],
  ['index.html', 'https://aka.doubaocdn.com/s/ElvnoZ0LvL']
]

const log = []
function say(s) { console.log(s); log.push(s) }

async function pull(name, url) {
  const t0 = Date.now()
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 60000)
  try {
    const r = await fetch(url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'deskws-bot' } })
    say(`${name}: HTTP ${r.status} ct=${r.headers.get('content-type')} in ${Date.now() - t0}ms`)
    if (!r.ok) return false
    const buf = Buffer.from(await r.arrayBuffer())
    const old = fs.existsSync(name) ? fs.readFileSync(name) : Buffer.alloc(0)
    if (buf.length === old.length && buf.equals(old)) { say(`${name}: unchanged (${buf.length})`); return false }
    fs.writeFileSync(name, buf)
    say(`${name}: ${old.length} -> ${buf.length}`)
    return true
  } catch (e) {
    say(`${name}: FAIL ${e.name} ${e.message} in ${Date.now() - t0}ms`)
    return false
  } finally {
    clearTimeout(timer)
  }
}

let changed = 0
for (const [name, url] of DOWNLOADS) {
  if (await pull(name, url)) changed++
}
say(`files changed: ${changed}`)

/* 兜底：确认 index.html 引用的 config.js 版本号已经换成 c 后缀 */
try {
  let h = fs.readFileSync('index.html', 'utf8')
  if (h.indexOf('config.js?v=20261224c') < 0 && h.indexOf('config.js?v=20261224') >= 0) {
    h = h.replace(/config\.js\?v=20261224(?!c)/, 'config.js?v=20261224c')
    fs.writeFileSync('index.html', h)
    say('index.html version string bumped')
  }
} catch (e) { say('WARN index.html: ' + e.message) }

try {
  const p = fs.readFileSync('plus.js', 'utf8')
  say('plus.js has cdpUpdate: ' + (p.indexOf("'cdpUpdate'") >= 0))
} catch (e) {}

try { say('git: ' + execSync('git status --porcelain', { encoding: 'utf8' }).trim()) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
