/* Keeps the game's pictures on the device, so the second visit starts at once and works on a weak signal.
   Only files under art/ are handled. A picture is stored under its path; the "?v=" number it was asked with is
   remembered beside it. When the game asks with a newer number, the picture is checked with the server (a short
   "has it changed?" question, not a new download unless it really changed) and stored again. */
const CACHE = 'lipovy-brod-art-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE && name.startsWith('lipovy-brod-art')) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.includes('/art/') || e.request.headers.has('range')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), v = url.searchParams.get('v') || '', key = url.origin + url.pathname;
    const hit = await cache.match(key);
    if (hit && (hit.headers.get('x-v') === v || !v)) return hit;
    try {
      const fresh = await fetch(key, { cache: 'no-cache' });
      if (!fresh.ok) return hit || fresh;
      const body = await fresh.blob(), headers = new Headers({ 'content-type': fresh.headers.get('content-type') || body.type, 'x-v': v || (hit && hit.headers.get('x-v')) || '' });
      const keep = new Response(body, { status: 200, headers });
      cache.put(key, keep.clone()).catch(() => {});   // a full device must not break the game
      return keep;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })());
});
