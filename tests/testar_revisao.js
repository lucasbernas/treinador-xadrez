// Testa a comparação com o repertório, os momentos da revisão e o recorde. Uso: node tests/testar_revisao.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ler = f => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8');
const c = vm.createContext({console, setTimeout(){}, clearTimeout(){}, localStorage: {getItem: () => null, setItem(){}}});
vm.runInContext(ler('vendor/chess.js') + `\nlet prog = {}, D = {}; const hoje = () => '2026-12-28'; let salvos = 0; const salvarProg = () => salvos++; const esc = s => s;\n`
  + ler('sync.js') + ler('aberturas-dados.js') + ler('aberturas.js') + ler('revisao.js')
  + `\nthis.t = {compararAbertura, cobrarAberturas, momentos, desviosComuns, mesclar, abTodas, por: (p, d) => { if (p) prog = p; if (d) D = d; }, prog: () => prog, salvos: () => salvos};`, c);
const t = c.t, par = (cor, s, extra) => ({cor, inicio: s.split(' '), id: 'g1', data: '2026-12-28', ...extra});
let r = t.compararAbertura(par('brancas', 'e4 e5 Bc4 Nf6 d3 d5 Bb3 dxe4'));
assert.strictEqual(r.lance, 4); assert.strictEqual(r.jogado, 'Bb3'); assert.strictEqual(r.certo, 'exd5');
r = t.compararAbertura(par('pretas', 'e4 e5 d4 c6'));
assert.deepStrictEqual([r.lance, r.certo], [2, 'exd4']);
assert.strictEqual(t.compararAbertura(par('brancas', 'e4 e5 Nf3 Nc6 d4')).ate, 3);  // Escocesa também vale
assert.strictEqual(t.compararAbertura(par('brancas', 'e4 e5 Bc4 h6 a3')).ate, 2);   // ele saiu do livro: sem aviso
// toda linha do repertório bate com ela mesma
for (const l of t.abTodas()) assert.ok(!t.compararAbertura({cor: l.abertura.cor === 'w' ? 'brancas' : 'pretas', inicio: l.lances.map(x => x.san)}).lance, l.id);
// linha aprendida e esquecida depois volta para hoje, uma vez só
const id = 'ab:bispo:d5-be7', g = par('brancas', 'e4 e5 Bc4 Nf6 d3 d5 Bb3');
t.por({[id]: {caixa: 4, prox: '2027-01-20', inicio: '2026-12-20', t: 1}}, {partidas: [g], problemas: []});
t.cobrarAberturas(); assert.strictEqual(t.prog()[id].prox, '2026-12-28'); assert.strictEqual(t.prog()[id].caixa, 1);
t.cobrarAberturas(); assert.strictEqual(t.salvos(), 1);
t.por({[id]: {caixa: 4, prox: '2027-01-20', inicio: '2026-12-28', t: 1}}); t.cobrarAberturas(); assert.strictEqual(t.salvos(), 1);  // partida de antes de aprender
// recorde sobrevive à sincronização
const R = 'x:relampago', a = {[R]: {caixa: 0, prox: '9999-12-31', t: 5, recorde: 20}};
t.mesclar(a, {[R]: {caixa: 0, prox: '9999-12-31', t: 9, recorde: 12}}); assert.strictEqual(a[R].recorde, 20); assert.strictEqual(a[R].t, 9);
// dados reais
const D = {partidas: JSON.parse(ler('data/partidas.json')), problemas: JSON.parse(ler('data/problemas.json'))}; t.por(null, D);
let n = 0; for (const p of D.partidas.slice(0, 40)){ const m = t.momentos(p); assert.ok(m.length <= 4); n += m.length; }
const d = t.desviosComuns();
console.log(`ok: revisão (${n} momentos em 40 partidas); repertório seguido em ${d.seguiu} de ${d.total}`);
for (const x of d.lista) console.log(' ', x.cor, x.lance, [...x.jogados].join('/'), '->', x.certo, x.vezes + 'x');
