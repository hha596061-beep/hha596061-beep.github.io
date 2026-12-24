import fs from 'node:fs'
import { execSync } from 'node:child_process'

/* 用 CDN 上的新版覆盖仓库里的三份前端文件
   手机端：4 页底部导航 / 柔光玻璃 / 搜索+标签吸顶 / 最近打开 / 我的页检查更新
   跑完这轮把 DOWNLOADS 清空即可变成 no-op。 */
const DOWNLOADS = [
  ['config.js', 'https://aka.doubaocdn.com/s/GrNueAU56D'],
  ['memo.js', 'https://aka.doubaocdn.com/s/woLjCTM0tD'],
  ['index.html', 'https://aka.doubaocdn.com/s/nSDHVuAJmV']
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

/* 幂等补齐：index.html 必须在 config.js 之前加载 plus.js（检查更新/图标增强/plus2 都靠它） */
try {
  let h = fs.readFileSync('index.html', 'utf8')
  if (h.indexOf('plus.js') < 0) {
    if (h.indexOf('<script src="config.js') >= 0) {
      h = h.replace(/(<script src="config\.js[^"]*"><\/script>)/, '<script src="plus.js?v=1"></script>\n$1')
      fs.writeFileSync('index.html', h)
      say('index.html: plus.js tag inserted')
    } else {
      say('WARN index.html: config.js tag not found')
    }
  } else {
    say('index.html: plus.js already referenced')
  }
  say('index.html len=' + fs.readFileSync('index.html').length + ' v=c=' + (h.indexOf('config.js?v=20261224c') >= 0))
} catch (e) { say('ERROR index.html: ' + e.message) }

/* 核对 config.js / memo.js / plus.js 关键能力都在 */
try {
  const c = fs.readFileSync('config.js', 'utf8')
  say('config.js len=' + c.length
    + ' mShell=' + (c.indexOf("'mShell'") >= 0)
    + ' mtabs=' + (c.indexOf('mtab-i') >= 0)
    + ' updCard=' + (c.indexOf('cdUpdMask') >= 0)
    + ' recent=' + (c.indexOf('recent.v1') >= 0))
} catch (e) { say('config.js missing') }
try { say('memo.js len=' + fs.readFileSync('memo.js').length + ' inline=' + (fs.readFileSync('memo.js', 'utf8').indexOf('cdMemoHost') >= 0)) } catch (e) {}
try { say('plus.js len=' + fs.readFileSync('plus.js').length + ' cdpUpdate=' + (fs.readFileSync('plus.js', 'utf8').indexOf("'cdpUpdate'") >= 0)) } catch (e) {}

try { say('git status:\n' + git('git status --porcelain')) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
