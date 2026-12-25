import fs from 'node:fs'

const DOWNLOADS = [
  ['index.html', 'https://aka.doubaocdn.com/s/iLcUiU3YzL'],
  ['config.js', 'https://aka.doubaocdn.com/s/zzxwFyQxvS'],
  ['auth.js', 'https://aka.doubaocdn.com/s/PuM8t19Z8e'],
  ['panel.js', 'https://aka.doubaocdn.com/s/SVUTV74uNP'],
  ['sw.js', 'https://aka.doubaocdn.com/s/uzlEjNEo5u'],
  ['version.json', 'https://aka.doubaocdn.com/s/6bLvcdCCZc']
]

const log = []
const say = (s) => { console.log(s); log.push(s) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchText(url) {
  let lastErr = null
  for (let i = 1; i <= 6; i++) {
    try {
      const res = await fetch(url, { cache: 'no-store', redirect: 'follow' })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const text = await res.text()
      if (!text || text.length < 20) throw new Error('empty body')
      return text
    } catch (e) {
      lastErr = e
      say('  retry ' + i + '/6: ' + e.message)
      await sleep(1500 * i)
    }
  }
  throw lastErr
}

let ok = 0
for (const [name, url] of DOWNLOADS) {
  try {
    const text = await fetchText(url)
    fs.writeFileSync(name, text)
    say(name + ' <- ' + url + ' (' + text.length + ' chars)')
    ok++
  } catch (e) {
    say(name + ' FAILED: ' + e.message)
  }
}

say('done ' + ok + '/' + DOWNLOADS.length)

if (ok === DOWNLOADS.length) {
  fs.writeFileSync('.github/scripts/patch-dock.mjs', 'import fs from \'node:fs\'\n\nconst DOWNLOADS = []\nconst log = []\nconst say = (s) => { console.log(s); log.push(s) }\n\nfor (const [name, url] of DOWNLOADS) say(name + \' <- \' + url)\nsay(\'no-op: \' + log.length)\n')
  say('reset')
}
