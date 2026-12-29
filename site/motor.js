/* Stockfish dentro do navegador (versão leve, 1,8 MB). Só carrega quando alguém pede uma análise. */
const MOTOR = 'vendor/stockfish-19-lite-single.js';
let motorW = null, motorFila = Promise.resolve();
const motorCache = new Map();

function motorLigar(){
  if (motorW) return motorW;
  motorW = new Promise(async (ok, erro) => {
    if (!navigator.onLine && !(await caches.match(MOTOR.replace('.js', '.wasm')))){ motorW = null; return erro(new Error('motor: sem internet')); }
    const w = new Worker(MOTOR), limite = setTimeout(() => falhou('demorou demais'), 45000);
    const falhou = m => { clearTimeout(limite); w.terminate(); motorW = null; erro(new Error('motor: ' + m)); };
    w.onerror = e => falhou(e.message || 'não carregou');
    w.onmessage = e => { if (e.data === 'uciok'){ clearTimeout(limite); w.onmessage = null; ok(w); } };
    w.postMessage('uci');
  });
  return motorW;
}

// {nota: {cp} ou {mate}, pv: [SAN]} do ponto de vista de quem joga
function motorLer(linhas, fen){
  let r = null;
  for (const l of linhas){
    const m = /^info .*?score (cp|mate) (-?\d+)(?! (?:upper|lower)bound).*? pv (.+)$/.exec(l);
    if (m && !/bound/.test(l)) r = {nota: {[m[1]]: +m[2]}, uci: m[3].trim().split(/\s+/)};
  }
  if (!r) return null;
  const j = new Chess(fen), pv = [];
  for (const u of r.uci){ const m = j.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q'}); if (!m) break; pv.push(m.san); }
  return {nota: r.nota, pv};
}

function motorAnalisar(fen){
  if (motorCache.has(fen)) return Promise.resolve(motorCache.get(fen));
  const p = motorFila.then(async () => {
    if (motorCache.has(fen)) return motorCache.get(fen);
    const w = await motorLigar();
    const linhas = await new Promise((ok, erro) => {
      const ls = [], limite = setTimeout(() => { w.terminate(); motorW = null; erro(new Error('motor: sem resposta')); }, 15000);
      w.onmessage = e => {
        ls.push(String(e.data));
        if (/^bestmove/.test(e.data)){ clearTimeout(limite); w.onmessage = null; ok(ls); }
      };
      w.postMessage('position fen ' + fen); w.postMessage('go depth 16 movetime 1500');
    });
    const r = motorLer(linhas, fen);
    if (!r) throw new Error('motor: resposta vazia');
    motorCache.set(fen, r);
    return r;
  });
  motorFila = p.catch(() => {});
  return p;
}

// Guarda o motor no aparelho, para o "E se?" funcionar sem internet.
let motorGuardado = false;
function motorGuardar(){
  if (motorGuardado || !navigator.serviceWorker?.controller) return;
  motorGuardado = true;
  [MOTOR, MOTOR.replace('.js', '.wasm')].forEach(u => fetch(u).catch(() => { motorGuardado = false; }));
}
