/* Keeps the game's pictures on the device, so the second visit starts at once and works on a weak signal.
   Only files under art/ are handled. A picture is stored under its path; the "?v=" number it was asked with is
   remembered beside it. When the game asks with a newer number, the picture is checked with the server (a short
   "has it changed?" question, not a new download unless it really changed) and stored again. */
const CACHE = 'lipovy-brod-art-1';
/* The world map alone is over a thousand sharp squares: a player who wanders far would fill the device. At most MAX
   pictures are kept; when there are more, the ones stored longest ago go first (looked at every 40 new pictures). */
const MAX = 500;
let puts = 0;
async function trim(cache) { const keys = await cache.keys(); for (let i = 0; i < keys.length - MAX; i++) await cache.delete(keys[i]); }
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
      cache.put(key, keep.clone()).then(() => { if (++puts % 40 === 0) return trim(cache); }).catch(() => {});   // a full device must not break the game
      return keep;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })());
});
