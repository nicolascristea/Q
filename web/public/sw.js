// Q service worker. Its one job: receive things shared to Q from another app (Android share sheet),
// park them in a cache, and open the Add screen, which uploads them with the signed-in session.
const SHARE_CACHE = 'q-share';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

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
