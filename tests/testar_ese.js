// Testa as frases do "E se?", as linhas especiais dos seus jogos e o Stockfish do app. Uso: node tests/testar_ese.js [--ver]
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), {spawn} = require('child_process');
const site = path.join(__dirname, '../site'), ler = f => fs.readFileSync(path.join(site, f), 'utf8'), ver = process.argv.includes('--ver');
const c = vm.createContext({console, setTimeout, clearTimeout});
vm.runInContext(ler('vendor/chess.js') + `\nlet prog = {}, D = {}; const hoje = () => '2026-12-28'; const esc = s => s; const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);\n`
  + ['aberturas-dados.js', 'aberturas.js', 'revisao.js', 'explicar.js', 'motor.js', 'ese.js', 'historia.js'].map(ler).join('\n')
  + '\nthis.t = {Chess, ideiasDoLance, balanco, balancoDesde, materialTxt, veredito, quemEsta, plano, motorLer, seTexto, montarEspeciais, abTodas, abExtras, compararAbertura, abLances, passosDoJogo, placarDaLinha, por: d => D = d};', c);
const t = c.t, igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);
const fen = s => { const j = new t.Chess(); s.split(' ').filter(Boolean).forEach(x => assert.ok(j.move(x), x)); return j.fen(); };

// Ideias dos lances
igual(t.ideiasDoLance(fen('e4 e5 Bc4 Nc6 Qh5 Nf6'), 'Qxf7#'), ['dá xeque-mate']);
igual(t.ideiasDoLance(fen('e4 e5 Bc4 Nf6 d3 d5 exd5 Nxd5'), 'Nf3'), ['ameaça o peão de e5']);
igual(t.ideiasDoLance(fen('e4 e5 Nf3 Nc6 Bc4 Bc5'), 'O-O'), ['faz o roque']);
igual(t.ideiasDoLance(fen('e4 e5 Nf3'), 'Nc6'), ['defende o peão de e5']);
igual(t.ideiasDoLance(fen('e4 e5 Nf3 d5'), 'Nxe5'), ['captura o peão de graça']);
igual(t.ideiasDoLance(fen('e4 e5 Bc4 Nf6 d3 Bc5 Nc3 Ng4'), 'Qxg4')[0], 'captura o cavalo de graça');
// Material: troca igual não conta; captura no fim da sequência, sem resposta, também não
assert.strictEqual(t.materialTxt(t.balanco(fen('e4 e5 Nf3 Nc6 Bb5 a6'), ['Bxc6', 'dxc6', 'O-O', 'f6'], 'w')), '');
assert.strictEqual(t.materialTxt(t.balanco(fen('e4 e5 Nf3 d5'), ['Nxe5', 'Bd6', 'd4', 'O-O'], 'w')), 'você ganha um peão');
assert.strictEqual(t.materialTxt(t.balanco(fen('e4 e5 Nf3 d5'), ['Nxe5', 'Bd6', 'd4', 'O-O'], 'b')), 'você perde um peão');
assert.strictEqual(t.materialTxt(t.balancoDesde('e4 e5 Bc4 Nf6 d3 d5 exd5'.split(' '), ['Nxd5', 'Nf3', 'Nc6'], 'w')), '');  // só trocou peão
igual(t.ideiasDoLance(fen('e4 e5 Bc4 Nf6 d3 d5 exd5'), 'Nxd5', {to: 'd5', captured: 'p'})[0], 'retoma em d5');
assert.strictEqual(t.veredito({cp: 30}, {cp: 20}).txt, 'Ótimo lance');
assert.strictEqual(t.veredito({cp: 30}, {cp: -400}).txt, 'Erro grave');
assert.strictEqual(t.veredito({cp: 900}, {cp: 500}).txt, 'Continua ganhando, mas havia melhor');
assert.strictEqual(t.veredito({cp: -390}, {cp: -440}).txt, 'Não piora muito, mas a posição já era ruim');
{ // Num problema: parte da posição do jogo e reconhece a solução e o lance da partida
  const fen0 = '1k1r3r/p2n2b1/1pQ2ppn/4p2p/4P3/2N2N1P/PPPB1P2/2K2B1R w - - 1 22', pz = {aceitos: ['c3b5', 'c6d6'], melhor: 'Nb5', jogado: 'Ba6'};
  const ver = san => { const j = new t.Chess(fen0); j.move(san); const r = j.moves()[0]; return t.seTexto({antesFen: fen0, fim: j.fen(), san, meu: true, cor: 'w', antes: {nota: {cp: 900}, pv: ['Nb5']}, depois: {nota: {cp: -500}, pv: [r]}, lances: [san], fen0, pz}).p.join(' '); };
  assert.match(ver('Qd6+'), /ótimo lance.*É uma das soluções/); assert.match(ver('Ba6'), /Foi o que você jogou.*Melhor era <b>Nb5/);
}
assert.strictEqual(t.veredito({cp: 0}, {mate: -2}).txt, 'Leva mate');
assert.strictEqual(t.quemEsta({mate: -2}), 'Ele tem mate em 2.');

// Linhas especiais reais: legais, terminam com lance seu e não contradizem o repertório nem umas às outras
const lista = JSON.parse(ler('data/linhas.json')), antes = t.abTodas().length;
t.montarEspeciais(lista);
const esp = t.abTodas().slice(antes), resp = new Map();
assert.strictEqual(esp.length, lista.length); assert.strictEqual(new Set(t.abTodas().map(l => l.id)).size, antes + esp.length);
for (const l of t.abTodas()){
  const j = new t.Chess();
  for (const x of l.lances){
    if (l.id.startsWith('ab:jogos-') && j.turn() === l.abertura.cor){ const k = l.abertura.cor + j.fen().split(' ').slice(0, 3).join(' '); assert.ok(!resp.has(k) || resp.get(k).has(x.san), `${l.id}: ${x.san} contradiz ${[...(resp.get(k) || [])]}`); }
    if (j.turn() === l.abertura.cor){ const k = l.abertura.cor + j.fen().split(' ').slice(0, 3).join(' '); resp.set(k, (resp.get(k) || new Set()).add(x.san)); }
    assert.strictEqual(j.move(x.san)?.san, x.san, `${l.id}: ${x.san}`);
  }
  assert.strictEqual(l.lances.length % 2, l.abertura.cor === 'w' ? 1 : 0, l.id);
}
if (ver) for (const l of esp) console.log(`\n${l.nome}\n  ${l.lances.map(x => x.san + (x.txt ? ` {${x.txt}}` : '')).join(' ')}\n  ${l.plano}`);

// História de cada partida em que a surpresa apareceu
const partidas = JSON.parse(ler('data/partidas.json')); t.por({partidas}); let nJogos = 0, maior = 0;
for (const x of lista) for (const g of x.jogos){
  const p = partidas.find(q => q.id === g.id); if (!p) continue;  // partida mais nova que os dados locais
  const ps = t.passosDoJogo(x, g, p), j = new t.Chess(), fens = [j.fen()]; g.lances.forEach(s => { assert.ok(j.move(s), s); fens.push(j.fen()); });
  nJogos++; maior = Math.max(maior, ps.length);
  assert.ok(ps.length >= 3 && ps.length <= 14, `${g.id}: ${ps.length} passos`); assert.ok(ps.at(-1).fim);
  ps.forEach((s, i) => { assert.ok(!/undefined|NaN|null/.test(s.txt + s.titulo), s.txt); if (i) assert.ok(s.i >= ps[i - 1].i, 'em ordem'); });
  for (const s of ps) for (const z of s.setas || []) assert.ok(new t.Chess(fens[s.i]).moves().includes(z.san), z.san);
  if (ver) console.log(`\n== ${p.data} ${p.cor} ${p.resultado} | ${g.lances.length} lances\n` + ps.map(s => `  [${s.i}] ${s.titulo} (${s.tipo}): ${s.txt}`).join('\n'));
}
assert.ok(nJogos >= lista.length);
const placar = t.abTodas().slice(0, antes).map(l => t.placarDaLinha(l)).filter(Boolean); assert.ok(placar.length);
if (ver) console.log(placar.slice(0, 4).join('\n'));

// Motor de verdade, o mesmo arquivo do app
(async () => {
  const w = spawn(process.execPath, [path.join(site, 'vendor/stockfish-19-lite-single.js')], {stdio: 'pipe'});
  let ls = [], fim = null;
  let resto = ''; w.stdout.on('data', d => { const p = (resto + d).split(/\r?\n/); resto = p.pop(); for (const l of p){ ls.push(l); if (/^bestmove/.test(l)) fim?.(); } });
  const analisar = f => new Promise(ok => { ls = []; fim = () => ok(t.motorLer(ls, f)); w.stdin.write(`position fen ${f}\ngo depth 14\n`); });
  const casos = [['w', 'e4 e5 Bc4 Nf6 d3 d5', 'Bb3'], ['w', 'e4 e5 Bc4 Nf6 d3 d5', 'exd5'], ['w', 'e4 e5 Bc4 Nf6 d3 d5 exd5 Nxd5', 'Qh5'], ['w', 'e4 e5 Bc4', 'Qh4'], ['w', 'e4 e5 Bc4 Nf6 d3 Bc5 Nc3', 'Ng4'],
    ['b', 'e4 e5 Nf3 Nf6 Nxe5', 'Nxe4'], ['b', 'e4 e5 Nf3', 'Bc5'], ['w', 'e4 e5 Bc4 Nc6 Qh5', 'Nf6'], ['w', 'e4 e5 Nf3 Nc6 d4 exd4', 'Nxd4'], ['b', 'd4 d5 c4', 'dxc4']];
  for (const [cor, ini, san] of casos){
    const antesFen = fen(ini), f = fen(ini + ' ' + san), meu = antesFen.split(' ')[1] === cor;
    const r = t.seTexto({antesFen, fim: f, san, meu, cor, antes: await analisar(antesFen), depois: await analisar(f), lances: `${ini} ${san}`.split(' ')});
    assert.ok(r.p.length >= 3 && r.r && !/undefined|null|NaN/.test(r.p.join()), JSON.stringify(r));
    if (ini === casos[0][1]) assert.strictEqual(r.tipo === 'ok', san === 'exd5', r.p.join());
    if (san === 'Nf6' && ini.endsWith('Qh5')) assert.match(r.p.join(), /deixa você dar mate.*Qxf7#.*xeque-mate.*mate em 1/s);
    if (ver) console.log(`\n[${cor}] ${ini} | ${san}  (${r.tipo})\n  ${r.p.join('\n  ')}`);
  }
  w.kill();
  console.log(`ok: "E se?" (${casos.length} posições no motor) e ${esp.length} linhas dos seus jogos, ${nJogos} histórias (até ${maior} passos)`);
})().catch(e => { console.error(e); process.exit(1); });
