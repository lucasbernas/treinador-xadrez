// Mude o número da versão sempre que alterar os arquivos do app, senão os aparelhos ficam com a versão antiga.
const CACHE = 'treinador-v10';
const SHELL = ['./', 'index.html', 'app.js', 'sync.js', 'ajustes.js', 'varredura.js', 'aberturas-dados.js', 'aberturas.js', 'explicar.js', 'motor.js', 'ese.js', 'historia.js', 'tela.js', 'revisao.js', 'relampago.js', 'ouvir.js', 'manifest.json', 'icon-192.png',
  'vendor/chess.js', 'vendor/pecas.js',
  'vendor/chart.umd.js',
  'data/resumo.json', 'data/problemas.json', 'data/partidas.json', 'data/linhas.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('treinador-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (e.request.url.includes('/audio/')){ e.respondWith(audio(e.request)); return; }
  if (e.request.url.includes('/vendor/stockfish')){ e.respondWith(motor(e.request)); return; }
  const dados = e.request.url.includes('/data/');
  e.respondWith(dados
    ? fetch(e.request).then(r => { if (r.ok){ const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request))
    : caches.match(e.request).then(r => r || fetch(e.request)));
});

// O Stockfish fica num cache próprio: não é baixado de novo a cada versão do app (o nome do arquivo já traz a versão dele).
async function motor(req){
  const k = await caches.open('motor-treinador'), r = await k.match(req.url);
  if (r) return r;
  const n = await fetch(req);
  if (n.ok) await k.put(req.url, n.clone());
  return n;
}

// Áudio guardado no aparelho. O player pede pedaços (Range) e alguns navegadores só tocam se receberem o pedaço certo.
async function audio(req){
  const r = await caches.match(req.url, {cacheName: 'audios-treinador'});
  if (!r) return fetch(req);
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!faixa) return r;
  const b = await r.blob(), n = b.size;
  const ini = faixa[1] ? +faixa[1] : Math.max(0, n - +faixa[2]), fim = faixa[1] && faixa[2] ? Math.min(+faixa[2], n - 1) : n - 1;
  if (ini > fim) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${n}`}});
  return new Response(b.slice(ini, fim + 1), {status: 206, headers: {
    'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': fim - ini + 1, 'Content-Range': `bytes ${ini}-${fim}/${n}`}});
}
