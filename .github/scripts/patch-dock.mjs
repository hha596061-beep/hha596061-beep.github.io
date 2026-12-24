import fs from 'node:fs'
import { execSync } from 'node:child_process'

/* 本轮：手机端手感与性能 —— 计算器按键加大、最近打开 0 条也给引导、汇率刷新秒出 + 超时兜底
   覆盖完把 DOWNLOADS 清空即回到 no-op。 */
const DOWNLOADS = [
  ['config.js', 'https://aka.doubaocdn.com/s/Qegyng4FqU'],
  ['index.html', 'https://aka.doubaocdn.com/s/1MP92EWivE']
]

const log = []
const say = (s) => { console.log(s); log.push(s) }
const git = (c) => execSync(c, { encoding: 'utf8' }).trim()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function pull(name, url) {
  for (let i = 1; i <= 3; i++) {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 60000)
    try {
      const r = await fetch(url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'deskws-bot' } })
      if (!r.ok) { say(`${name}: HTTP ${r.status}`) }
      else {
        const buf = Buffer.from(await r.arrayBuffer())
        const old = fs.existsSync(name) ? fs.readFileSync(name) : Buffer.alloc(0)
        if (buf.length === old.length && buf.equals(old)) { say(`${name}: unchanged (${buf.length})`); return false }
        fs.writeFileSync(name, buf)
        say(`${name}: ${old.length} -> ${buf.length}`)
        return true
      }
    } catch (e) {
      say(`${name}: try${i} ${e.name} ${e.message}`)
    } finally {
      clearTimeout(timer)
    }
    await sleep(3000)
  }
  return false
}

let changed = 0
for (const [name, url] of DOWNLOADS) {
  if (await pull(name, url)) changed++
}
say('files changed: ' + changed)

/* 幂等：index.html 必须在 config.js 之前加载 plus.js */
try {
  let h = fs.readFileSync('index.html', 'utf8')
  if (h.indexOf('plus.js') < 0) {
    h = h.replace(/(<script src="config\.js[^"]*"><\/script>)/, '<script src="plus.js?v=1"></script>\n$1')
    fs.writeFileSync('index.html', h)
    say('index.html: plus.js tag inserted')
  } else {
    say('index.html: plus.js referenced')
  }
} catch (e) { say('ERROR index.html: ' + e.message) }

/* 关键能力核对 */
try {
  const c = fs.readFileSync('config.js', 'utf8')
  say('config.js len=' + c.length
    + ' bigKey=' + (c.indexOf('min-height:56px') >= 0)
    + ' noBlurCard=' + (c.indexOf("'.mpage .card{backdrop-filter:none") >= 0)
    + ' recentEmpty=' + (c.indexOf('bm-rc-empty') >= 0)
    + ' overscroll=' + (c.indexOf('overscroll-behavior-y:contain') >= 0))
} catch (e) { say('config.js missing') }
try {
  const h = fs.readFileSync('index.html', 'utf8')
  say('index.html len=' + h.length
    + ' fxCache=' + (h.indexOf('FX_CACHE_KEY') >= 0)
    + ' parallel=' + (h.indexOf('finish({ rates: r') >= 0)
    + ' plusTag=' + (h.indexOf('plus.js?v=1') >= 0))
} catch (e) { say('index.html missing') }

try { say('git status:\n' + git('git status --porcelain')) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
