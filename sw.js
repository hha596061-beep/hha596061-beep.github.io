/* sw.js — 个人工作站的离线缓存
   在线：网络优先（2.5~3 秒超时回缓存），所以每次打开都是最新版；
   离线：回缓存，页面照常能开。
   例外：图标包 icons-data.js 体积大、几乎不变，走缓存优先 + 后台更新，避免每次打开重下。
   只接管同源 GET，Supabase 等跟域请求一律放行。 */
const V = 'desk-v7';
const SHELL = ['./', './index.html', './config.js', './fix-scroll.js?v=3', './panel.js', './plus.js', './plus2.js', './memo.js', './time.js', './manifest.json', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k === V ? null : caches.delete(k))));
    await self.clients.claim();
  })());
});

function blank() {
  return new Response('', { status: 504, statusText: 'offline' });
}

async function netFirst(req, ms) {
  const cache = await caches.open(V);
  const cached = await cache.match(req);
  const net = fetch(req).then((r) => {
    if (r && r.ok) cache.put(req, r.clone()).catch(() => {});
    return r;
  }).catch(() => null);

  if (!cached) return await net;

  const timer = new Promise((res) => setTimeout(() => res(null), ms));
  const win = await Promise.race([net, timer]);
  if (win) return win;
  net.then(() => {}).catch(() => {});
  return cached;
}

/* 缓存优先：立即给缓存，同时后台拉新版写回，下次生效 */
async function cacheFirst(req) {
  const cache = await caches.open(V);
  const cached = await cache.match(req);
  const net = fetch(req).then((r) => {
    if (r && r.ok) cache.put(req, r.clone()).catch(() => {});
    return r;
  }).catch(() => null);

  if (cached) {
    net.then(() => {}).catch(() => {});
    return cached;
  }
  const r = await net;
  return r || blank();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const r = await netFirst(req, 3000);
      if (r) return r;
      const c = await caches.match('./index.html');
      return c || blank();
    })());
    return;
  }

  if (u.pathname.slice(-14) === 'icons-data.js') {
    e.respondWith(cacheFirst(req));
    return;
  }

  const ext = (u.pathname.split('.').pop() || '').toLowerCase();
  if (['js', 'css', 'json', 'html', 'webmanifest'].indexOf(ext) >= 0) {
    e.respondWith((async () => (await netFirst(req, 2500)) || blank())());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.match(req);
    if (c) return c;
    try {
      const r = await fetch(req);
      if (r && r.ok) {
        const k = await caches.open(V);
        k.put(req, r.clone()).catch(() => {});
      }
      return r;
    } catch (err) {
      return blank();
    }
  })());
});
