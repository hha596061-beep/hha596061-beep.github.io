import fs from 'node:fs'

/* 一次性同步：从 CDN 拉取站点文件写回仓库，然后由 workflow 自动提交。
   拉取失败自动重试 6 次；全部成功就把本文件复位成 no-op。 */
const DOWNLOADS = [
  ['index.html', 'https://aka.doubaocdn.com/s/b3BhVA1bcW'],
  ['fix-scroll.js', 'https://aka.doubaocdn.com/s/6LCMlUVX7w'],
  ['sw.js', 'https://aka.doubaocdn.com/s/37WW8za4bb'],
  ['version.json', 'https://aka.doubaocdn.com/s/P9Oed8AktW']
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
fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')

if (ok === DOWNLOADS.length) {
  fs.writeFileSync('.github/scripts/patch-dock.mjs', 'import fs from \'node:fs\'\n\nconst DOWNLOADS = []\nconst log = []\nconst say = (s) => { console.log(s); log.push(s) }\n\nfor (const [name, url] of DOWNLOADS) say(name + \' <- \' + url)\nsay(\'no-op: \' + log.length)\nfs.writeFileSync(\'_patch_log.txt\', log.join(\'\\n\') + \'\\n\')\n')
  say('patch-dock.mjs reset to no-op')
}
