/* sw.js — 个人工作站的离线缓存 · 1.3.4
   在线：网络优先（超时回缓存），每次打开都是最新版；
   离线：回缓存，页面照常能开。

   关键约束：脚本、样式这类代码资源请求失败时，绝不能返回空内容。
   空内容不会报错，只会让 JS 静默失效——表现为"页面能打开，但登录、
   同步、推送全都没反应"，而且刷新多少次都一样。所以这里逐级回退：
   网络 → 同地址缓存 → 忽略查询串的缓存 → 抛出真实网络错误。 */
const V = 'desk-v15';
const SHELL = ['./', './index.html', './manifest.json', './icon.svg', './plus3.js', './fx-live.js', './theme-light.css'];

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

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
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

/* 代码资源专用：失败逐级回退，永远不给空响应 */
async function codeFirst(req, ms) {
  const r = await netFirst(req, ms);
  if (r && r.status < 400) return r;
  const same = await caches.match(req);
  if (same) return same;
  const loose = await caches.match(req, { ignoreSearch: true });
  if (loose) return loose;
  return r || fetch(req);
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
  if (r) return r;
  const loose = await caches.match(req, { ignoreSearch: true });
  return loose || blank();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  /* 外站图标：收藏卡片的 favicon 走缓存优先，断网时也还能看见 */
  if (u.origin !== self.location.origin) {
    if (req.destination === 'image' || /favicon|\/ip3\/|\.(ico|png|svg|jpg|webp)(?:$|\?)/i.test(u.href)) {
      e.respondWith(cacheFirst(req));
    }
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const r = await netFirst(req, 6000);
      if (r && r.status < 400) return r;
      const c = await caches.match('./index.html', { ignoreSearch: true });
      return c || r || fetch(req);
    })());
    return;
  }

  if (u.pathname.slice(-14) === 'icons-data.js') {
    e.respondWith(cacheFirst(req));
    return;
  }

  const ext = (u.pathname.split('.').pop() || '').toLowerCase();
  if (['js', 'css', 'json', 'html', 'webmanifest'].indexOf(ext) >= 0) {
    e.respondWith(codeFirst(req, 4000));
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
      const loose = await caches.match(req, { ignoreSearch: true });
      return loose || blank();
    }
  })());
});
