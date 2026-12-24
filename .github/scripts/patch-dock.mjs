import fs from 'node:fs'

/* 说明：本脚本曾经用来把 CDN 上的新版前端文件覆盖进仓库（2026-12-24 手机端多页面改造）。
   那一轮已经完成并验证，为了避免以后误把旧文件再盖回去，这里保留为 no-op：
   只做本地自检，不改任何文件、不写任何临时文件。 */

const log = []
const say = (s) => { console.log(s); log.push(s) }

const checks = [
  ['config.js', ['cdUpdMask', 'mtab-i', "'mShell'", 'recent.v1']],
  ['memo.js', ['cdMemoHost']],
  ['index.html', ['plus.js?v=1', 'config.js?v=20261224c']],
  ['plus.js', ['doCheckUpdate']]
]

for (const [file, keys] of checks) {
  try {
    const s = fs.readFileSync(file, 'utf8')
    say(file + ' len=' + s.length + ' ' + keys.map((k) => k.replace(/'/g, '') + '=' + (s.indexOf(k) >= 0)).join(' '))
  } catch (e) {
    say(file + ' MISSING')
  }
}

say('no-op: nothing written')
