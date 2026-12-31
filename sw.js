// Offline support for the locked app. The app comes as one encrypted file; with the password it is unpacked on this device
// and served from the cache like any other app. Without it, only the password page and the legal pages are served.
// Progress and settings live in the page's own storage: nothing here touches them.
'use strict';
const C = {
  "VERSION": "nihongo-flash-v105",
  "EXTRA": "nihongo-extra-v2",
  "SALT": "l9sJNF8h/hRckKSNihf7MQ==",
  "ROUNDS": 600000,
  "BUNDLE": "app/aee587ed6dbad9b1.bin",
  "LANGS": {
    "fi": "app/fi-b023d47b4bf7c22a.bin",
    "es": "app/es-50ac8d496291e281.bin",
    "pt": "app/pt-b21bed959e68c20e.bin",
    "id": "app/id-8c59c91e552809a9.bin"
  },
  "PUBLIC": [
    "./",
    "index.html",
    "lock.css",
    "lock.js",
    "terms.html",
    "privacy.html",
    "licences.html",
    "manifest.webmanifest",
    "fonts/nunito-latin.woff2",
    "fonts/nunito-latin-ext.woff2",
    "fonts/OFL.txt",
    "icons/tanuki-192.png",
    "icons/tanuki-512.png",
    "icons/tanuki-maskable-512.png",
    "icons/tanuki-apple-180.png"
  ],
  "NOTE": "const UPDATES = [{\"v\":105,\"title\":\"The app is private now: it asks for the password once on each device\",\"items\":[]}];"
};
const { VERSION, EXTRA, SALT, ROUNDS, BUNDLE, LANGS, PUBLIC, NOTE } = C; // LANGS: { fi: its encrypted file }
const OPEN = 'unlocked-' + SALT; // put into the cache last: everything is unpacked
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8',
  webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const bytes = b64 => Uint8Array.from(atob(b64), x => x.charCodeAt(0));

// ---- the key made from the password, kept in a small database of its own. The password itself is not kept.
function db(mode, run) {
  return new Promise((yes, no) => {
    const o = indexedDB.open('tanumoji-lock', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('keys');
    o.onerror = () => no(o.error);
    o.onsuccess = () => {
      const t = o.result.transaction('keys', mode), r = run(t.objectStore('keys'));
      t.oncomplete = () => { o.result.close(); yes(r.result); };
      t.onerror = t.onabort = () => { o.result.close(); no(t.error); };
    };
  });
}
const savedKey = () => db('readonly', s => s.get(SALT)).catch(() => null);
const saveKey = k => db('readwrite', s => { s.clear(); return s.put(k, SALT); });
async function makeKey(password) {
  const text = String(password).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SALT), iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}

// ---- unpacking
const isOpen = async () => !!await (await caches.open(VERSION)).match(OPEN);
let running = null;
const unpack = key => running || (running = unpackNow(key).finally(() => { running = null; }));
// One encrypted file: [[name, content], …]
async function unseal(file, key, about) {
  const c = await caches.open(VERSION);
  const res = await c.match(file) || await fetch(file, { cache: 'reload' });
  if (!res.ok) throw new Error('download');
  const box = new Uint8Array(await res.arrayBuffer());
  // the file's name is its fingerprint: a damaged download isn't a wrong password
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', box))].map(x => x.toString(16).padStart(2, '0')).join('');
  if (!file.includes(sum.slice(0, 16))) { await c.delete(file); throw new Error('download'); }
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12), additionalData: new TextEncoder().encode(about) }, key, box.subarray(12)); }
  catch (e) { throw new Error('password'); }
  const all = new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(all.buffer).getUint32(0), list = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n)));
  let at = 4 + n;
  const files = list.map(([name, size]) => [name, all.slice(at, at += size)]);
  if (at !== all.length) throw new Error('download');
  return files;
}
const response = (name, body) => new Response(body, { headers: { 'Content-Type': TYPES[name.split('.').pop()] || 'application/octet-stream', 'Content-Length': String(body.length) } });
async function unpackNow(key) {
  const c = await caches.open(VERSION), files = await unseal(BUNDLE, key, VERSION);
  // It was the right password. Kept now, so an unpacking that is cut off goes on by itself the next time.
  await saveKey(key);
  await Promise.all(files.filter(f => f[0] !== 'index.html').map(([name, body]) => c.put(name, response(name, body))));
  // The app and the languages used here together, or not at all: nobody falls back to English because of an update.
  for (const code of await inUse()) await unpackLang(code, key);
  // The start page goes last: until everything else is there, the password page stays.
  const start = files.find(f => f[0] === 'index.html')[1];
  await c.put('index.html', response('index.html', start)); await c.put('./', response('index.html', start));
  await c.put(OPEN, new Response('yes'));
  await c.delete(BUNDLE);
}
// ---- languages, as in the app's own sw.js: each is a download of its own, and a device has the ones that are used on it. English is the app itself.
// Which ones were used here, and when: { fi: time, en: time }, in a cache that is kept between versions.
const USED = 'nihongo-langs';
const langFiles = code => [`data/lang/${code}.js`, `data/lang/${code}-ex.json`];
const used = async () => { const r = await (await caches.open(USED)).match('used'); return r ? r.json() : null; };
// What an update brings along: the language used last, and the others that were used in the month before that.
async function inUse() {
  const u = await used(), all = Object.keys(LANGS);
  if (u) { const last = Math.max(...Object.values(u)); return all.filter(c => u[c] > last - 30 * 864e5); }
  const here = []; // a device from before v101: the languages that are in its cache
  for (const c of all) if (await caches.match(langFiles(c)[0])) here.push(c);
  return here;
}
async function unpackLang(code, key) {
  const c = await caches.open(VERSION);
  if (await c.match(langFiles(code)[1])) return; // the second file goes in last
  for (const [name, body] of await unseal(LANGS[code], key, VERSION + ' ' + code)) await c.put(name, response(name, body));
}
async function bring(code) {
  if (LANGS[code]) { const key = await savedKey(); if (!key) throw new Error('password'); await unpackLang(code, key); }
  await (await caches.open(USED)).put('used', new Response(JSON.stringify(Object.assign(await used() || {}, { [code]: Date.now() }))));
}
// The Reader's dictionary and the big on-demand files (handwriting, audio) have their own caches, kept across app updates.
async function tidy() {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('nihongo-dict') && k !== EXTRA && k !== USED && k !== 'nihongo-extra-audio').map(k => caches.delete(k)));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(PUBLIC.concat(BUNDLE).map(f => new Request(f, { cache: 'reload' })));
    const key = await savedKey();
    if (key) await unpack(key);
    // Still locked here: the running version reads this to say what the update brings.
    else await c.put('data/updates.js', new Response(NOTE, { headers: { 'Content-Type': TYPES.js } }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  // While locked, the version before stays in its cache, so a page that is still open keeps working.
  e.waitUntil(isOpen().then(o => o && tidy()).then(() => self.clients.claim()));
});

async function serve(req) {
  const c = await caches.open(VERSION);
  if (req.mode === 'navigate' && !await c.match(OPEN)) { const key = await savedKey(); if (key) await unpack(key).then(tidy).catch(() => {}); } // it was closed halfway
  // No refresh in the background: the files on the server are the locked ones. New ones come with the next version.
  const here = async () => await c.match(req, { ignoreSearch: true }) || await caches.match(req, { ignoreSearch: true });
  let res = await here();
  // the first start in the device's language: it comes together with the app
  const l = !res && /\/data\/lang\/([\w-]+?)(?:-ex\.json|\.js)$/.exec(new URL(req.url).pathname);
  if (l && LANGS[l[1]]) { await bring(l[1]).catch(() => {}); res = await here(); }
  return res || fetch(req);
}
self.addEventListener('fetch', e => {
  // Only the app's own files; GitHub API calls (sync) always go straight to the network.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The dictionary is big and never changes between downloads: cache only, no background refresh.
  if (/\/data\/dict\//.test(e.request.url)) { e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request))); return; }
  // Handwriting recognition and stroke data: fetched the first time they're used, then kept for offline use.
  if (/\/lib\/|\/data\/strokes/.test(e.request.url)) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(EXTRA).then(x => x.put(e.request, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(serve(e.request));
});

// ---- the password page: { ask: 'state' } or { ask: 'open', password }. The app: { ask: 'lang', code }, this language is used now; the answer { ok: true }
// comes when it is on the device.
self.addEventListener('message', e => {
  const m = e.data || {}, answer = x => e.ports[0] && e.ports[0].postMessage(x);
  if (m.ask === 'state') e.waitUntil(isOpen().then(async o => answer({ open: o || !!await savedKey() })));
  if (m.ask === 'lang') { answer({ wait: true }); e.waitUntil(bring(m.code).then(() => answer({ ok: true }), () => answer({ error: 'other' }))); }
  if (m.ask === 'open') e.waitUntil((async () => {
    try {
      const key = await makeKey(m.password);
      await unpack(key); await tidy();
      answer({ ok: true });
    } catch (err) { answer({ error: err.message === 'password' ? 'password' : typeof DecompressionStream === 'undefined' ? 'old' : 'other' }); }
  })());
});
