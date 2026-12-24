import fs from 'node:fs'
import { execSync } from 'node:child_process'

const DOWNLOADS = [
  ['config.js', 'https://aka.doubaocdn.com/s/5TV12arNwq'],
  ['index.html', 'https://aka.doubaocdn.com/s/rBUkc4YVPD']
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
  const c = fs.readFileSync('config.js', 'utf8')
  say('config noPass=' + (c.indexOf('口令') < 0) + ' stub=' + (c.indexOf('cdAskPass') >= 0))
  const h = fs.readFileSync('index.html', 'utf8')
  say('index loginToken=' + (h.indexOf('loginToken') >= 0) + ' vj=' + (h.indexOf('20261224j') >= 0))
} catch (e) { say('read fail ' + e.message) }

try { say('git status:\n' + git('git status --porcelain')) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
