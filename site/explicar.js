/* Transforma lances e análises do Stockfish em frases simples. Sem IA: só regras sobre o que a peça captura, ameaça ou defende. */
const VALOR = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 100};
const NOME = {p: 'o peão', n: 'o cavalo', b: 'o bispo', r: 'a torre', q: 'a dama', k: 'o rei'};
const UM = {p: 'um peão', n: 'um cavalo', b: 'um bispo', r: 'uma torre', q: 'a dama'};
const VARIOS = {p: 'peões', n: 'cavalos', b: 'bispos', r: 'torres', q: 'damas'};
const doDe = s => s.replace(/^o /, 'do ').replace(/^a /, 'da ');
const outroLado = c => c === 'w' ? 'b' : 'w';
const eMais = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;

// Mesma posição com a vez trocada: serve para ver o que um lado ameaça.
function comVez(fen, cor){ const p = fen.split(' '); p[1] = cor; p[3] = '-'; return new Chess(p.join(' ')); }

// Capturas que ganham material: a peça está solta ou vale mais que quem captura. casa -> {tipo, solta}
function capturasBoas(fen, cor, de){
  const j = comVez(fen, cor), r = new Map();
  for (const m of j.moves({verbose: true, ...(de ? {square: de} : {})})){
    if (!m.captured || m.captured === 'k') continue;
    j.move(m); const solta = !j.moves({verbose: true}).some(x => x.to === m.to); j.undo();
    if (solta || VALOR[m.captured] > VALOR[m.piece]) r.set(m.to, {tipo: m.captured, solta: solta || !!r.get(m.to)?.solta});
  }
  return r;
}

// O que o lance faz, da ideia mais importante para a menos: ["captura o peão de graça", "dá xeque"]
// ult é o lance anterior: capturar na mesma casa logo depois é retomar, não ganhar de graça.
function ideiasDoLance(fen, san, ult){
  const j = new Chess(fen), m = j.move(san); if (!m) return [];
  if (j.in_checkmate()) return ['dá xeque-mate'];
  const eu = m.color, ele = outroLado(eu), depois = j.fen(), r = [];
  if (m.captured){
    const volta = j.moves({verbose: true}).some(x => x.to === m.to), v = VALOR[m.captured] - VALOR[m.piece];
    r.push(ult?.captured && ult.to === m.to ? `retoma em ${m.to}` : !volta ? `captura ${NOME[m.captured]} de graça` : v > 0 ? `captura ${NOME[m.captured]} com ${UM[m.piece]}` : v === 0 && m.piece !== 'p' ? `troca ${m.piece === m.captured ? `${/[rq]/.test(m.piece) ? 'as' : 'os'} ${VARIOS[m.piece]}` : `${NOME[m.piece]} por ${UM[m.captured]}`}` : `captura ${NOME[m.captured]} em ${m.to}`);
  }
  if (j.in_check()) r.push('dá xeque');
  if (/[kq]/.test(m.flags)) r.push('faz o roque');
  if (m.promotion) r.push('vira dama');
  const alvos = [...capturasBoas(depois, eu, m.to)], antes = capturasBoas(fen, eu, m.from);
  const novos = alvos.filter(([sq]) => !antes.has(sq));
  if (novos.length > 1) r.push(`ataca ao mesmo tempo ${eMais(novos.slice(0, 2).map(([sq, x]) => `${NOME[x.tipo]} de ${sq}`))}`);
  else if (novos.length) r.push(`ameaça ${NOME[novos[0][1].tipo]} de ${novos[0][0]}`);
  const perigoAntes = capturasBoas(fen, ele), perigo = capturasBoas(depois, ele);
  if (perigoAntes.has(m.from) && !perigo.has(m.to) && !m.captured) r.push(`tira ${NOME[m.piece]} do ataque`);
  const salvas = [...perigoAntes].filter(([sq]) => sq !== m.from && sq !== m.to && !perigo.has(sq));
  if (salvas.length && !j.in_check()) r.push(`defende ${NOME[salvas[0][1].tipo]} de ${salvas[0][0]}`);
  if (!r.length){
    const base = eu === 'w' ? '1' : '8';
    if (/[nb]/.test(m.piece) && m.from[1] === base) r.push(`desenvolve ${NOME[m.piece]}`);
    else if (m.piece === 'p' && /^[de][45]$/.test(m.to)) r.push('disputa o centro');
    else if (m.piece === 'r' && !colunaTemPeao(j, m.to[0], eu)) r.push(`leva a torre para a coluna ${m.to[0]}, sem peão seu na frente`);
    else if (m.piece === 'p' && abreBispo(fen, depois, eu)) r.push('abre caminho para o bispo');
    else if (m.piece === 'p') r.push(`avança o peão para ${m.to}`);
    else r.push(`leva ${NOME[m.piece]} para ${m.to}`);
  }
  return r;
}
const abreBispo = (fen, depois, cor) => ['c', 'f'].some(f => { const sq = f + (cor === 'w' ? 1 : 8), n = x => comVez(x, cor).moves({square: sq}).length, p = new Chess(depois).get(sq); return p?.type === 'b' && p.color === cor && !n(fen) && n(depois) > 0; });
const colunaTemPeao = (j, col, cor) => [...'12345678'].some(n => { const p = j.get(col + n); return p?.type === 'p' && p.color === cor; });

// Peças que este lado deixa penduradas: "o cavalo de e5"
const penduradas = (fen, cor) => [...capturasBoas(fen, outroLado(cor))].sort((a, b) => VALOR[b[1].tipo] - VALOR[a[1].tipo]).map(([sq, x]) => `${NOME[x.tipo]} de ${sq}`);

// O que cada lado captura na sequência, parando num momento calmo. {ganha: [...], perde: [...], saldo} do ponto de vista de cor.
function balanco(fen, pv, cor){
  const j = new Chess(fen), caps = []; let corte = 0, n = 0;
  for (const san of pv.slice(0, 12)){
    const m = j.move(san); if (!m) break;
    n++;
    if (m.captured) caps.push({n, quem: m.color, tipo: m.captured}); else corte = n;
  }
  const minhas = caps.filter(c => c.n <= corte && c.quem === cor).map(c => c.tipo), dele = caps.filter(c => c.n <= corte && c.quem !== cor).map(c => c.tipo);
  for (const t of [...minhas]) if (dele.includes(t)){ minhas.splice(minhas.indexOf(t), 1); dele.splice(dele.indexOf(t), 1); }
  // Cavalo por bispo é troca igual.
  for (const t of [...minhas]){ const i = VALOR[t] === 3 ? dele.findIndex(x => VALOR[x] === 3) : -1; if (i >= 0){ minhas.splice(minhas.indexOf(t), 1); dele.splice(i, 1); } }
  const soma = l => l.reduce((s, t) => s + VALOR[t], 0);
  return {ganha: minhas, perde: dele, saldo: soma(minhas) - soma(dele)};
}
// Conta a partir da troca em andamento: volta até antes da primeira captura seguida que termina no último lance.
function balancoDesde(lances, pv, cor, inicio){  // inicio: FEN, quando não começa do lance 1
  const j = new Chess(inicio), ms = lances.map(s => j.move(s)); let i = lances.length - 1;
  while (i > 0 && ms[i - 1].captured) i--;
  const k = new Chess(inicio); lances.slice(0, i).forEach(s => k.move(s));
  return balanco(k.fen(), [...lances.slice(i), ...pv], cor);
}
function pecasTxt(l){
  const n = {}; l.forEach(t => n[t] = (n[t] || 0) + 1);
  return eMais(Object.entries(n).sort((a, b) => VALOR[b[0]] - VALOR[a[0]]).map(([t, x]) => x === 1 ? UM[t] : `${x} ${VARIOS[t]}`));
}
// Frase sobre o material, para "você" (cor). Vazia quando fica igual.
function materialTxt(b){
  if (!b.saldo) return '';
  const [a, c, verbo] = b.saldo > 0 ? [b.ganha, b.perde, 'ganha'] : [b.perde, b.ganha, 'perde'];
  return `você ${verbo} ${pecasTxt(a)}${c.length ? ` por ${pecasTxt(c)}` : ''}`;
}

// nota: {cp} ou {mate}, do seu ponto de vista
function quemEsta(n){
  if (n.mate) return n.mate > 0 ? `Você tem mate em ${n.mate}.` : `Ele tem mate em ${-n.mate}.`;
  const v = Math.abs(n.cp), q = n.cp > 0 ? 'Você' : 'Ele';
  return v < 60 ? 'A posição fica equilibrada.' : v < 150 ? `${q} fica um pouco melhor.` : v < 350 ? `${q} fica bem melhor.` : `${q} fica ganhando.`;
}
const valorNota = n => n.mate ? (n.mate > 0 ? 1500 : -1500) : Math.max(-1500, Math.min(1500, n.cp));
const inverter = n => n.mate ? {mate: -n.mate} : {cp: -n.cp};

// antes e depois do ponto de vista de quem jogou
function veredito(antes, depois){
  const d = valorNota(depois), perda = valorNota(antes) - d;
  if (depois.mate < 0) return {tipo: 'bad', txt: 'Leva mate'};
  if (perda < 80 && d <= -300) return {tipo: '', txt: 'Não piora muito, mas a posição já era ruim'};
  if (perda < 35) return {tipo: 'ok', txt: 'Ótimo lance'};
  if (perda < 80) return {tipo: 'ok', txt: 'Dá para jogar'};
  if (d >= 300) return {tipo: '', txt: 'Continua ganhando, mas havia melhor'};
  return perda < 150 ? {tipo: '', txt: 'Impreciso'} : perda < 300 ? {tipo: 'bad', txt: 'Erro'} : {tipo: 'bad', txt: 'Erro grave'};
}

// Lances de um lado na sequência prevista, em palavras: "fazer o roque (O-O)"
const INFINITIVO = [[/^abre /, 'abrir '], [/^retoma /, 'retomar '], [/^dá /, 'dar '], [/^captura /, 'capturar '], [/^troca /, 'trocar '], [/^faz o roque/, 'rocar'], [/^ataca /, 'atacar '], [/^ameaça /, 'ameaçar '], [/^tira /, 'tirar '], [/^defende /, 'defender '],
  [/^desenvolve /, 'desenvolver '], [/^disputa /, 'disputar '], [/^leva /, 'levar '], [/^avança /, 'avançar '], [/^vira /, 'virar ']];
function plano(fen, pv, cor, max = 3, ult){
  const j = new Chess(fen), r = [];
  for (const san of pv){
    if (r.length >= max) break;
    if (j.turn() === cor){
      let t = ideiasDoLance(j.fen(), san, ult)[0]; if (!t) break;
      for (const [de, para] of INFINITIVO) if (de.test(t)){ t = t.replace(de, para); break; }
      r.push({san, txt: t});
    }
    ult = j.move(san); if (!ult) break;
  }
  return r;
}
