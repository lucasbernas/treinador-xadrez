// Testa varredura e sequência de dias, nos problemas reais. Uso: node tests/testar_varredura.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ler = f => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8');
const c = vm.createContext({localStorage: {getItem: () => null}, console});
vm.runInContext(ler('vendor/chess.js') + `
const diaLocal = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const hoje = () => '2026-12-28'; let prog = {};\n` + ler('explicar.js') + ler('varredura.js') + '\nthis.t = {valeAPena, porQueNaoVale, saldoNaCasa, forcados, sequencia, recorde, Chess, maisDias};', c);
const {valeAPena, porQueNaoVale, forcados, sequencia, recorde, Chess, maisDias} = c.t;
const s = fen => Array.from(forcados(new Chess(fen)), m => m.san).sort();
assert.deepStrictEqual(s('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'), ['dxe3']);  // en passant
assert.deepStrictEqual(s('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), []);
assert.strictEqual(forcados(new Chess('1r5k/2P5/8/8/8/8/8/K7 w - - 0 1')).length, 2);  // cxb8 e c8, uma vez cada
const ps = JSON.parse(ler('data/problemas.json')); let faltas = 0;
for (const p of ps){
  const l = forcados(new Chess(p.fen));
  if (p.categoria === 'captura_perdida' && !l.some(m => m.san === p.melhor)) faltas++;
}
assert.strictEqual(faltas, 0, 'em captura perdida, o melhor lance sempre está na varredura');
// Só valem os que não entregam material (posição real: dama em c6 contra o rei em b8)
const q = '1k1r3r/p2n2b1/1pQ2ppn/4p2p/4P3/2N2N1P/PPPB1P2/2K2B1R w - - 1 22', bons = (f, ac) => { const j = new Chess(f); return Array.from(forcados(j).filter(m => valeAPena(j, m, ac)), m => m.san).sort(); };
assert.deepStrictEqual(bons(q), ['Bxh6', 'Qd6+']);
{ const j = new Chess(q), t = s => porQueNaoVale(j, forcados(j).find(m => m.san === s));
  assert.strictEqual(t('Qc7+'), 'Qc7+: o rei captura a dama'); assert.strictEqual(t('Nxe5'), 'Nxe5: o peão captura o cavalo e você só leva um peão'); assert.strictEqual(j.fen(), q); }
assert.deepStrictEqual(bons(q, ['c6b6']), ['Bxh6', 'Qd6+', 'Qxb6+']);  // sacrifício que é solução
assert.deepStrictEqual(bons('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'), ['Rd8#']);
assert.deepStrictEqual(bons('4k3/8/2p5/3p4/4P3/8/8/4K3 w - - 0 1'), ['exd5']);  // peão defendido por peão: troca igual
let nBons = 0, nTodos = 0, semBom = 0;
for (const p of ps){
  const j = new Chess(p.fen), l = forcados(j), b = l.filter(m => valeAPena(j, m, p.aceitos)); nBons += b.length; nTodos += l.length; semBom += !b.length;
  for (const m of l) if (!b.includes(m)) assert.ok(!/undefined/.test(porQueNaoVale(j, m)));
  assert.strictEqual(j.fen(), p.fen);
}
console.log(`valem a pena ${nBons} de ${nTodos} capturas e xeques; ${semBom} posições sem nenhum`);
const S = (...d) => new Set(d);
assert.strictEqual(sequencia(S('2026-12-28', '2026-12-27', '2026-12-25')), 2);
assert.strictEqual(sequencia(S('2026-12-27', '2026-12-26')), 2);
assert.strictEqual(sequencia(S('2026-12-26')), 0);
assert.strictEqual(recorde(S('2026-12-31', '2027-01-01', '2027-01-02', '2027-02-10')), 3);
assert.strictEqual(maisDias('2027-03-01', -1), '2027-02-28');
console.log(`ok: varredura em ${ps.length} problemas e sequência de dias`);
