import { writeFile, mkdir } from 'node:fs/promises';

const DOWNLOADS = [
  { url: 'https://aka.doubaocdn.com/s/FPsWFnVozu', path: 'index.html' },
  { url: 'https://aka.doubaocdn.com/s/Gn9nCiEVlb', path: 'config.js' },
  { url: 'https://aka.doubaocdn.com/s/DhDQoQE1kg', path: 'panel.js' },
  { url: 'https://aka.doubaocdn.com/s/m3JIu9QVF0', path: 'plus2.js' },
  { url: 'https://aka.doubaocdn.com/s/TsWKZVn1KI', path: 'plus.js' }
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
