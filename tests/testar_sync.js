// Testa site/sync.js com dois aparelhos e um GitHub falso. Uso: node tests/testar_sync.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '../site/sync.js'), 'utf8');
const ARQ = 'treinador-xadrez-progresso.json';
const srv = {gists: {}, n: 0, posts: 0, patches: 0, offline: false};

async function fetchFalso(url, o){
  if (srv.offline) throw new TypeError('Failed to fetch');
  const resp = (status, b) => ({ok: status < 300, status, json: async () => structuredClone(b)});
  if (o.headers.Authorization !== 'Bearer boa') return resp(401, {});
  const u = new URL(url), id = u.pathname.split('/')[2], corpo = o.body && JSON.parse(o.body);
  if (o.method === 'POST'){ srv.posts++; assert.strictEqual(corpo.public, false); const g = {id: 'g' + ++srv.n, files: corpo.files}; srv.gists[g.id] = g; return resp(201, g); }
  if (!id) return resp(200, Object.values(srv.gists).map(g => ({id: g.id, files: Object.fromEntries(Object.keys(g.files).map(k => [k, {}]))})));
  if (!srv.gists[id]) return resp(404, {});
  if (o.method === 'PATCH'){ srv.patches++; srv.gists[id].files = corpo.files; }
  return resp(200, srv.gists[id]);
}
function aparelho(prog = {}){
  const els = {}, ls = {};
  const el = () => ({textContent: '', value: '', cls: new Set(), classList: {toggle(){}}});
  const c = vm.createContext({fetch: fetchFalso, URL, console, setTimeout: () => 0, clearTimeout(){}, structuredClone,
    localStorage: {getItem: k => ls[k] ?? null, setItem: (k, v) => ls[k] = v, removeItem: k => delete ls[k]},
    $: id => els[id] ??= el(), salvos: 0, recebeu: 0});
  vm.runInContext(`let prog = ${JSON.stringify(prog)}; function salvarProg(){ salvos++; } function progressoRecebido(){ recebeu++; }\n` + fonte, c);
  return {ls, els, c, prog: () => JSON.parse(vm.runInContext('JSON.stringify(prog)', c)), sync: () => vm.runInContext('sincronizar()', c),
    por: (id, p) => vm.runInContext(`prog[${JSON.stringify(id)}] = ${JSON.stringify(p)}`, c)};
}
const R = (caixa, t, acertos = 1, erros = 0) => ({caixa, acertos, erros, inicio: '2026-12-28', prox: '2026-12-29', ...(t ? {t} : {})});
const remoto = () => JSON.parse(Object.values(srv.gists)[0].files[ARQ].content);

(async () => {
  const a = aparelho({x: R(1), so_a: R(2, 10)}), b = aparelho({x: R(3, 0, 5), so_b: R(1, 20)});
  await a.sync(); assert.strictEqual(srv.posts, 0, 'sem chave não envia nada');
  a.ls['treinador-github-token'] = b.ls['treinador-github-token'] = 'boa';
  await a.sync(); assert.strictEqual(srv.posts, 1);
  await b.sync(); assert.strictEqual(srv.posts, 1, 'segundo aparelho acha o mesmo Gist');
  await a.sync(); assert.deepStrictEqual(a.prog(), b.prog());
  assert.deepStrictEqual(Object.keys(a.prog()).sort(), ['so_a', 'so_b', 'x']);
  assert.strictEqual(a.prog().x.caixa, 3, 'progresso antigo: vale o que tem mais respostas');
  // mesmo problema nos dois, um deles sem internet: vale o mais recente
  srv.offline = true; a.por('x', R(4, 100)); await a.sync();
  assert.match(a.els['sy-status'].textContent, /Sem conexão/); assert.strictEqual(a.prog().x.caixa, 4);
  srv.offline = false; b.por('x', R(1, 200, 1, 1)); await b.sync(); await a.sync();
  assert.strictEqual(a.prog().x.t, 200); assert.strictEqual(remoto().x.t, 200);
  // nada mudou: não grava à toa
  const n = srv.patches; await a.sync(); await b.sync(); assert.strictEqual(srv.patches, n);
  // Gist apagado: recria sem perder nada
  srv.gists = {}; await a.sync(); assert.strictEqual(srv.posts, 2); assert.deepStrictEqual(remoto(), a.prog());
  // Gist corrompido: não sobrescreve nem perde o local
  const g = Object.values(srv.gists)[0]; g.files[ARQ].content = '{quebrado'; const antes = a.prog();
  await a.sync(); assert.strictEqual(g.files[ARQ].content, '{quebrado'); assert.deepStrictEqual(a.prog(), antes);
  // chave inválida: esquece a chave e mantém o progresso
  a.ls['treinador-github-token'] = 'ruim'; await a.sync();
  assert.ok(!('treinador-github-token' in a.ls)); assert.deepStrictEqual(a.prog(), antes);
  assert.ok(!JSON.stringify(srv.gists).includes('boa'), 'a chave nunca vai para o Gist');
  console.log('ok: sincronização entre dois aparelhos');
})().catch(e => { console.error(e); process.exit(1); });
