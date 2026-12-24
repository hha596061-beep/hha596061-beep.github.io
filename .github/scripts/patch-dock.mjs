import fs from 'node:fs'
import { execSync } from 'node:child_process'

/* 本轮 v5：验证码输入放宽到 12 位（项目 OTP 为 8 位）。
   覆盖完把 DOWNLOADS 清空即回到 no-op。 */
const DOWNLOADS = [
  ['auth.js', 'https://aka.doubaocdn.com/s/zcMUaM06Br'],
  ['index.html', 'https://aka.doubaocdn.com/s/kPh5z0z99l']
]

const log = []
const say = (s) => { console.log(s); log.push(s) }
const git = (c) => execSync(c, { encoding: 'utf8' }).trim()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function pull(name, url) {
  for (let i = 1; i <= 6; i++) {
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
    await sleep(4000)
  }
  return false
}

let changed = 0
for (const [name, url] of DOWNLOADS) {
  if (await pull(name, url)) changed++
}
say('files changed: ' + changed)

try {
  const a = fs.readFileSync('auth.js', 'utf8')
  say('auth.js len=' + a.length
    + ' maxlen12=' + (a.indexOf('maxlength="12"') >= 0)
    + ' hard6=' + (a.indexOf('length !== 6') >= 0))
} catch (e) { say('auth.js missing') }

try {
  const h = fs.readFileSync('index.html', 'utf8')
  say('index.html len=' + h.length + ' authv=' + (h.indexOf('auth.js?v=2') >= 0))
} catch (e) { say('index.html missing') }

try { say('git status:\n' + git('git status --porcelain')) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
