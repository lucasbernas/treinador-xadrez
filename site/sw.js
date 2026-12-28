const CACHE = 'treinador-v1';
const SHELL = ['./', 'index.html', 'app.js', 'manifest.json', 'icon-192.png',
  'vendor/chess.js',
  'vendor/chart.umd.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const dados = e.request.url.includes('/data/');
  e.respondWith(dados
    ? fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request))
    : caches.match(e.request).then(r => r || fetch(e.request)));
});
