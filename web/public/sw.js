// Q service worker. Two jobs: receive things shared to Q from another app (Android share sheet),
// park them in a cache and open the Add screen, which uploads them with the signed-in session;
// and keep the app itself, so Q opens with no signal and shows the last list it had (see lib/offline.ts).
const SHARE_CACHE = 'q-share';
const SHELL_CACHE = 'q-shell';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// The page: network first, so a new version always wins when there's a signal; the kept copy when there isn't.
// Built files have their hash in the name, so they never change: kept copy first, the newest 60 only.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put('/', copy)); }
      return res;
    }).catch(async () => (await caches.match('/', { cacheName: SHELL_CACHE })) ?? Response.error()));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.open(SHELL_CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        await c.put(req, res.clone());
        const keys = await c.keys();
        for (const k of keys.slice(0, Math.max(0, keys.length - 61))) if (new URL(k.url).pathname !== '/') await c.delete(k);
      }
      return res;
    }));
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || url.origin !== self.location.origin || url.pathname !== '/share') return;
  event.respondWith((async () => {
    const form = await event.request.formData();
    const cache = await caches.open(SHARE_CACHE);
    for (const key of await cache.keys()) await cache.delete(key);
    const files = form.getAll('file').filter((f) => f instanceof File && f.size > 0);
    await Promise.all(files.map((f, i) =>
      cache.put(`/shared/${i}`, new Response(f, { headers: { 'content-type': f.type, 'x-name': encodeURIComponent(f.name || `shared-${i}`) } }))));
    const meta = { title: form.get('title') || '', text: form.get('text') || '', url: form.get('url') || '', count: files.length };
    await cache.put('/shared/meta', new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }));
    return Response.redirect('/?share=1', 303);
  })());
});
