// Keeps a copy of the app on the phone so it opens without internet.
// Whenever any file changes, raise this number by one and upload this file too.
const VERSION = 1;

const MINE = 'cams-nails-', SHELL = MINE + 'v' + VERSION, FONTS = MINE + 'fonts';
const FILES = ['./', 'index.html', 'styles.css', 'config.js', 'manifest.webmanifest', 'js/app.js', 'js/art.js', 'js/store.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

// Only clears this app's old copies: other apps can share the same web address.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(MINE) && n !== SHELL && n !== FONTS).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('.ics')) return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) {
    e.respondWith(caches.open(FONTS).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r })));
  } else if (u.origin === location.origin) {
    e.respondWith(caches.open(SHELL).then(async c => await c.match(e.request, { ignoreSearch: true }) || fetch(e.request)));
  }
});
