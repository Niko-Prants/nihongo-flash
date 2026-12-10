// Offline support: serve the app from cache, refresh the cache in the background.
// Bump VERSION whenever files change so installed apps pick up the update.
const VERSION = 'nihongo-flash-v15';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/romaji.js', 'js/srs.js', 'js/conjugate.js', 'js/modes.js', 'js/sync.js', 'js/deinflect.js', 'js/reader.js', 'js/app.js',
  'data/kana.js', 'data/kanji.js', 'data/words.js', 'data/categories.js', 'data/sentences.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so an update never mixes new files with an old index.html.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    // The Reader's dictionary has its own cache, kept across app updates.
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('nihongo-dict')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  // Only the app's own files; GitHub API calls (sync) always go straight to the network.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The dictionary is big and never changes between downloads: cache only, no background refresh.
  if (/\/data\/dict\//.test(e.request.url)) { e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
