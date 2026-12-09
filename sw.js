// Offline support: serve the app from cache, refresh the cache in the background.
// Bump VERSION whenever files change so installed apps pick up the update.
const VERSION = 'nihongo-flash-v10';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/romaji.js', 'js/srs.js', 'js/conjugate.js', 'js/modes.js', 'js/app.js',
  'data/kana.js', 'data/kanji.js', 'data/words.js', 'data/categories.js', 'data/sentences.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
