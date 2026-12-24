import fs from 'node:fs'
import { execSync } from 'node:child_process'

const log = []
const say = (s) => { console.log(s); log.push(s) }
const git = (c) => execSync(c, { encoding: 'utf8' }).trim()

/* 1) 从 git 历史取回「我覆盖之前」的 index.html，并只把 config.js 版本串改成 c */
try {
  say('--- restore index.html from history ---')
  const rows = git("git log --format='%H|%s' -- index.html").split('\n').filter(Boolean)
  say('history: ' + rows.length)
  const target = rows.find((r) => r.indexOf('多页面') < 0)
  if (!target) {
    say('WARN: no pre-overwrite commit found')
  } else {
    const sha = target.split('|')[0]
    say('picking ' + sha.slice(0, 8) + ' :: ' + target.split('|').slice(1).join('|'))
    let h = execSync('git show ' + sha + ':index.html', { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
    say('old index.html len=' + h.length + ' has plus.js=' + (h.indexOf('plus.js') >= 0) + ' plus2=' + (h.indexOf('plus2.js') >= 0) + ' icons=' + (h.indexOf('icons-data.js') >= 0))
    h = h.replace(/config\.js\?v=[0-9a-z]+/, 'config.js?v=20261224c')
    fs.writeFileSync('index.html', h)
    say('index.html rewritten, new len=' + h.length + ', v=c=' + (h.indexOf('config.js?v=20261224c') >= 0))
  }
} catch (e) {
  say('ERROR index.html: ' + e.message)
}

/* 2) 核对 config.js / memo.js 是否已是新版（它们已由上一轮覆盖成功） */
;[
  ['config.js', 55703],
  ['memo.js', 12918]
].forEach(([f, want]) => {
  try {
    const n = fs.readFileSync(f).length
    say(f + ' len=' + n + (n === want ? ' OK' : ' EXPECTED ' + want))
  } catch (e) { say(f + ' missing') }
})

/* 3) 核对 plus.js 里的「检查更新」入口 */
try {
  const p = fs.readFileSync('plus.js', 'utf8')
  say('plus.js cdpUpdate=' + (p.indexOf("'cdpUpdate'") >= 0) + ' doCheckUpdate=' + (p.indexOf('function doCheckUpdate') >= 0))
} catch (e) { say('plus.js missing') }

try { say('git status:\n' + git('git status --porcelain')) } catch (e) {}

fs.writeFileSync('_patch_log.txt', log.join('\n') + '\n')
