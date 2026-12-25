import { writeFile, mkdir } from 'node:fs/promises';

const DOWNLOADS = [
  { url: 'https://aka.doubaocdn.com/s/CoLGgV7KiG', path: 'index.html' },
  { url: 'https://aka.doubaocdn.com/s/XfIFSxT0E2', path: 'config.js' },
  { url: 'https://aka.doubaocdn.com/s/2jtVA2WFLD', path: 'sw.js' },
  { url: 'https://aka.doubaocdn.com/s/66sPrLpEvy', path: 'version.json' }
];

let bad = 0;
for (const f of DOWNLOADS) {
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) {
    try {
      const r = await fetch(f.url, { redirect: 'follow' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      await writeFile(f.path, buf);
      ok = true;
      console.log('wrote', f.path, buf.length);
    } catch (e) {
      console.log('retry', f.path, i, e && e.message);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  if (!ok) { bad++; console.log('FAILED', f.path); }
}

await mkdir('.github/scripts', { recursive: true });
await writeFile('.github/scripts/patch-dock.mjs', 'const DOWNLOADS = [];\nexport default DOWNLOADS;\n');
console.log('done, failures:', bad);
if (bad) process.exitCode = 1;
