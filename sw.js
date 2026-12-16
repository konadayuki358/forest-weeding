const scope = new URL(self.registration.scope);
const prefix = 'forest-weeding:' + scope.pathname + ':';
const cacheName = prefix + 'v1';
const assets = ["./icon-192.png", "./icon-512.png", "./bench.webp", "./festival-music.mjs", "./firewood.webp", "./game.mjs", "./garden.webp", "./icon.svg", "./index.html", "./manifest.webmanifest", "./model.mjs", "./rare-art.mjs", "./register-sw.js", "./sound.mjs", "./stove.webp", "./style.css"].map(p => new URL(p, scope).href);
const index = new URL('./index.html', scope).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== scope.origin) return;
  if (e.request.mode === 'navigate' && (u.pathname === scope.pathname || u.pathname === new URL(index).pathname)) {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(index,{cacheName})) || Response.error()));
  } else if (assets.includes(u.href)) e.respondWith(caches.match(u.href,{cacheName}).then(r => r || fetch(e.request)));
});
