// Mude o número da versão sempre que alterar os arquivos do app, senão os aparelhos ficam com a versão antiga.
const CACHE = 'treinador-v6';
const SHELL = ['./', 'index.html', 'app.js', 'sync.js', 'ajustes.js', 'varredura.js', 'aberturas-dados.js', 'aberturas.js', 'tela.js', 'manifest.json', 'icon-192.png',
  'vendor/chess.js', 'vendor/pecas.js',
  'vendor/chart.umd.js',
  'data/resumo.json', 'data/problemas.json', 'data/partidas.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('treinador-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const dados = e.request.url.includes('/data/');
  e.respondWith(dados
    ? fetch(e.request).then(r => { if (r.ok){ const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request))
    : caches.match(e.request).then(r => r || fetch(e.request)));
});
