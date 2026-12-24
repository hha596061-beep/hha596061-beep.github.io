import fs from 'node:fs'

/* 说明：本脚本曾用于把 CDN 上的新版前端文件覆盖进仓库（手机端多页面、手感与性能优化）。
   那几轮已完成并验证，为避免以后误把旧文件再盖回去，这里保留为 no-op：
   只读自检，不改任何文件、不写临时文件。 */

const checks = [
  ['config.js', ['min-height:56px', "'.mpage .card{backdrop-filter:none", 'bm-rc-empty', 'overscroll-behavior-y:contain', 'cdUpdMask']],
  ['memo.js', ['cdMemoHost']],
  ['index.html', ['plus.js?v=1', 'FX_CACHE_KEY', 'config.js?v=20261224c']],
  ['plus.js', ['doCheckUpdate']]
]

for (const [file, keys] of checks) {
  try {
    const s = fs.readFileSync(file, 'utf8')
    console.log(file + ' len=' + s.length + '\n  ' + keys.map((k) => k + '=' + (s.indexOf(k) >= 0)).join('\n  '))
  } catch (e) {
    console.log(file + ' MISSING')
  }
}

console.log('no-op: nothing written')
