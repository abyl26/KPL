// Приложение без интернета: свежее берём из сети, а если её нет, показываем сохранённое.
const NAME = 'kpl-1', HOME = self.registration.scope, MAX = 500;
const FONTS = new Set(['https://fonts.googleapis.com', 'https://fonts.gstatic.com']);

// При установке сохраняем главную страницу и всё, что в ней перечислено.
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(NAME), page = await fetch(HOME, { cache: 'reload' });
  if (!page.ok) throw new Error('page');
  const files = [...(await page.clone().text()).matchAll(/(?:href|src)="((?!https?:|#)[^"]+)"/g)].map(x => new URL(x[1], HOME).href);
  await cache.put(HOME, page);
  await Promise.all([...new Set(files)].map(async url => { const r = await fetch(url).catch(() => null); if (r?.ok) await cache.put(url, r); }));
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('kpl-') && name !== NAME) await caches.delete(name);
  await self.clients.claim();
})()));

async function save(cache, key, reply) {
  if (!reply.ok && reply.type !== 'opaque') return;
  await cache.put(key, reply.clone());
  // Старые картинки уходят, чтобы не занимать память телефона.
  const keys = await cache.keys();
  if (keys.length > MAX) for (const old of keys.filter(k => k.url.includes('/img/')).slice(0, keys.length - MAX)) await cache.delete(old);
}

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url), own = request.url.startsWith(HOME);
  // Счёт и всё из базы мимо памяти: устаревший гол хуже честного «нет связи».
  if (request.method !== 'GET' || !(own || FONTS.has(url.origin)) || url.pathname.endsWith('/admin.html')) return;
  const page = request.mode === 'navigate', key = page ? HOME : request.url;
  const picture = own ? url.pathname.includes('/img/') : true;
  e.respondWith((async () => {
    const cache = await caches.open(NAME), old = await cache.match(key);
    if (picture && old) {
      e.waitUntil(fetch(request).then(reply => save(cache, key, reply)).catch(() => {}));
      return old;
    }
    try {
      const reply = await fetch(request);
      const kept = save(cache, key, reply.clone()).catch(() => {});
      e.waitUntil(kept);
      await (old && !picture ? kept : null);
      return reply;
    } catch (error) {
      if (old) return old;
      throw error;
    }
  })());
});
