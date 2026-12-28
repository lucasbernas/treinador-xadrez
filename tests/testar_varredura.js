// Testa varredura e sequência de dias, nos problemas reais. Uso: node tests/testar_varredura.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ler = f => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8');
const c = vm.createContext({localStorage: {getItem: () => null}, console});
vm.runInContext(ler('vendor/chess.js') + `
const diaLocal = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const hoje = () => '2026-12-28'; let prog = {};\n` + ler('varredura.js') + '\nthis.t = {forcados, sequencia, recorde, Chess, maisDias};', c);
const {forcados, sequencia, recorde, Chess, maisDias} = c.t;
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
const S = (...d) => new Set(d);
assert.strictEqual(sequencia(S('2026-12-28', '2026-12-27', '2026-12-25')), 2);
assert.strictEqual(sequencia(S('2026-12-27', '2026-12-26')), 2);
assert.strictEqual(sequencia(S('2026-12-26')), 0);
assert.strictEqual(recorde(S('2026-12-31', '2027-01-01', '2027-01-02', '2027-02-10')), 3);
assert.strictEqual(maisDias('2027-03-01', -1), '2027-02-28');
console.log(`ok: varredura em ${ps.length} problemas e sequência de dias`);
