import fs from 'node:fs'

/* no-op：无待覆盖文件。需要覆盖时把 DOWNLOADS 填上 URL 再推本文件。 */
const DOWNLOADS = []

const log = []
const say = (s) => { console.log(s); log.push(s) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function pull(name, url) {
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch(url, { redirect: 'follow' })
      if (!r.ok) { say(`${name}: HTTP ${r.status}`); return false }
      const buf = Buffer.from(await r.arrayBuffer())
      fs.writeFileSync(name, buf)
      say(`${name}: ${buf.length}`)
      return true
    } catch (e) {
      say(`${name}: try${i} ${e.message}`)
    }
    await sleep(4000)
  }
  return false
}

for (const [name, url] of DOWNLOADS) await pull(name, url)
say('noop done')
