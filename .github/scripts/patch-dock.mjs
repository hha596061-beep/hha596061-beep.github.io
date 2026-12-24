import fs from 'node:fs'

const DOWNLOADS = []
const log = []
const say = (s) => { console.log(s); log.push(s) }

for (const [name, url] of DOWNLOADS) say(`${name} <- ${url}`)
say('no-op: ' + log.length)
fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
