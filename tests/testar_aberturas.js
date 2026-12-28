// Testa a fila das aberturas e se o progresso delas sincroniza sem contar como problema. Uso: node tests/testar_aberturas.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const ler = f => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8');
const c = vm.createContext({console});
vm.runInContext(ler('vendor/chess.js') + `\nlet prog = {}; const hoje = () => '2026-12-28';\n` + ler('aberturas-dados.js') + ler('aberturas.js')
  + '\nthis.t = {abTodas, abProxima, abVence, Chess, ABERTURAS, por: p => prog = p};', c);
const {abTodas, abProxima, Chess, ABERTURAS, por} = c.t, ls = abTodas();
for (const l of ls){
  const j = new Chess();
  for (const x of l.lances) assert.strictEqual(j.move(x.san)?.san, x.san, `${l.id}: ${x.san}`);  // o app compara a notação do chess.js
  assert.ok(l.plano && l.lances.some(x => x.txt), l.id);
  assert.strictEqual(l.lances.length % 2, l.abertura.cor === 'w' ? 1 : 0, l.id + ' termina com lance seu');
}
assert.strictEqual(new Set(ls.map(l => l.id)).size, ls.length);
assert.strictEqual(abProxima().id, ls[0].id);
por({[ls[0].id]: {caixa: 2, prox: '2026-12-30'}, [ls[2].id]: {caixa: 2, prox: '2026-12-28'}, [ls[3].id]: {caixa: 1, prox: '2026-12-27'}});
assert.strictEqual(abProxima().id, ls[3].id);  // vencida e mais fraca primeiro
assert.strictEqual(abProxima(ABERTURAS[1].id).abertura.id, ABERTURAS[1].id);
por(Object.fromEntries(ls.map(l => [l.id, {caixa: 3, prox: '2027-01-05'}])));
assert.strictEqual(abProxima(), null);
console.log(`ok: ${ls.length} linhas de abertura`);
