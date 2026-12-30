// Service worker: يجعل اللعبة تعمل بدون إنترنت، ويجلب أحدث نسخة عند توفر الإنترنت.
const CACHE = 'adventures-cache-v7-valley-graphics';
const CORE = ['./', './index.html', './three.min.js', './manifest.webmanifest',
  './js/village.html', './js/village.js', './js/dialogs.js', './js/core.js', './js/w_island.js', './js/w_desert.js', './js/w_snow.js', './js/w_build.js', './js/templates.js', './js/extras.js', './js/mp.js', './peerjs.min.js', './js/main.js',
  './voices/index.json', './video/poster1.jpg', './video/poster2.jpg', './video/poster3.jpg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('adventures-cache-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const home = new URL('./index.html', self.registration.scope);
  const root = new URL('./', self.registration.scope);
  const village = new URL('./js/village.html', self.registration.scope);
  // Keep each navigation distinct, including a standalone village. Never store it as index.html.
  const key = req.mode === 'navigate' ? (url.pathname === root.pathname || url.pathname === home.pathname ? home.href : url.pathname === village.pathname ? village.href : req) : req;
  if (url.pathname.endsWith('.mp4')) return;                       // الأفلام تُشغَّل من الإنترنت مباشرة
  const fresh = req.mode === 'navigate' || /\/$|\.html$|\.js$|\.json$/.test(url.pathname) && !url.pathname.endsWith('three.min.js');
  if (fresh) {
    // الصفحة وملفات اللعبة: من الإنترنت أولاً (حتى تصل التحديثات)، ومن الذاكرة عند انقطاع الإنترنت
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key, { ignoreSearch: true }).then(hit => hit || new Response('هذه الصفحة غير متاحة دون إنترنت', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}}))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => hit)));
});
