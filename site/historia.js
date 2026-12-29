/* "Ver como foi no jogo": depois da linha especial, conta em passos curtos a partida em que a surpresa apareceu. */
let jg = null;  // {x, n: qual jogo, passos, i, voltar}
const jgLinha = l => jogosEspeciais.get(l?.id);
// Chance de ganhar, de 0 a 1: um peão pesa muito no equilíbrio e quase nada com a partida decidida.
const chance = cp => 1 / (1 + Math.exp(-cp / 250));
const FIM_JOGO = [[/checkmate/, 'xeque-mate'], [/resign/, 'desistência'], [/on time/, 'tempo'], [/abandon/, 'abandono'], [/stalemate/, 'afogamento'], [/repetition/, 'repetição'], [/insufficient/, 'falta de peças para dar mate'], [/agree/, 'acordo']];

// Passos da história: {i: lances já jogados, tipo, titulo, txt, setas: [{san, cor}]}
function passosDoJogo(x, g, p){
  const {lances, notas, melhor} = g, eu = x.cor, meu = i => (i % 2 === 0) === (eu === 'w'), r = [], N = Math.min(lances.length, notas.length - 1);
  const j = new Chess(), fens = [j.fen()], ms = []; lances.forEach(s => { ms.push(j.move(s)); fens.push(j.fen()); });
  const perdeu = i => (meu(i) ? 1 : -1) * (chance(notas[i]) - chance(notas[i + 1]));  // quanto o lance i piorou para quem jogou
  const ideia = i => eMais(ideiasDoLance(fens[i], lances[i], ms[i - 1]).slice(0, 2));
  const ideiaMelhor = i => eMais(ideiasDoLance(fens[i], melhor[i], ms[i - 1]).slice(0, 2));
  const nota = i => quemEsta({cp: notas[i]});
  const errou = i => ({i, tipo: 'bad', titulo: `Lance ${Math.floor(i / 2) + 1}: seu erro`, setas: [{san: lances[i], cor: 'faltou'}, {san: melhor[i], cor: 'achou'}],
    txt: `Você jogou <b>${esc(lances[i])}</b> (seta vermelha). O melhor era <b>${esc(melhor[i])}</b>: ${esc(ideiaMelhor(i))}. ${depoisDe(i)}`});
  const depoisDe = i => notas[i + 1] <= -1400 ? 'Depois disso ele tinha mate.' : nota(i + 1).replace(/^Você fica/, 'Você ainda ficou').replace(' fica ', ' ficou ');
  const falhou = i => ({i, tipo: 'ok', titulo: `Lance ${Math.floor(i / 2) + 1}: erro dele`, setas: [{san: lances[i], cor: 'faltou'}, {san: melhor[i], cor: 'achou'}],
    txt: `Ele jogou <b>${esc(lances[i])}</b> (seta vermelha). O melhor para ele era <b>${esc(melhor[i])}</b>: ${esc(ideiaMelhor(i))}. ${notas[i + 1] >= 1400 ? 'Depois disso você tinha mate.' : nota(i + 1).replace(/^Ele fica/, 'Ele ainda ficou').replace(' fica ', ' ficou ')}`});

  r.push({i: x.novo + 1, tipo: '', titulo: 'A surpresa', txt: `Partida de ${dataCurta(p.data)}, você de ${p.cor} contra ${esc(p.adversario)}. Ele jogou <b>${esc(numero(lances, x.novo))}</b>, fora do repertório.`});
  // Do lance dele até a resposta ao seu primeiro erro
  let erro = -1, fim = Math.min(lances[x.troca.i] === x.troca.jogado ? Math.max(x.novo + 7, x.troca.i + 1) : x.novo + 7, N);
  for (let i = x.novo + 1; i < fim; i++) if (meu(i) && (perdeu(i) >= .1 || notas[i] - notas[i + 1] >= 150)){ erro = i; break; }  // perder a dama ganhando também é erro
  if (erro >= 0) fim = Math.min(erro + 2, N);
  for (let i = x.novo + 1; i < fim; i++){
    const q = perdeu(i);
    if (i === erro) r.push(errou(i));
    else if (meu(i)) r.push({i: i + 1, tipo: 'ok', titulo: `Lance ${Math.floor(i / 2) + 1}: você`, txt: `✓ <b>${esc(lances[i])}</b> ${esc(ideia(i))}. ${q < .04 ? 'Bom lance.' : 'Dá para jogar.'}`});
    else if (i === erro + 1 && erro >= 0) r.push(q >= .1 ? {...falhou(i), titulo: 'Ele não aproveitou'} : {i: i + 1, tipo: notas[i + 1] <= -60 ? 'bad' : '', titulo: notas[i + 1] <= -60 ? 'Ele aproveitou' : 'A resposta dele', txt: `Ele respondeu <b>${esc(lances[i])}</b>: ${esc(ideia(i))}. ${nota(i + 1)}`});
    else r.push(q >= .1 ? falhou(i) : {i: i + 1, tipo: '', titulo: `Lance ${Math.floor(i / 2) + 1}: ele`, txt: `Ele jogou <b>${esc(lances[i])}</b>: ${esc(ideia(i))}.`});
  }
  // Os momentos que mais pesaram depois disso
  const giros = []; for (let i = fim; i < N; i++) if (perdeu(i) >= .15 && melhor[i]) giros.push(i);
  const pesa = l => l.sort((a, b) => perdeu(b) - perdeu(a)), meus = pesa(giros.filter(meu)), dele = pesa(giros.filter(i => !meu(i)));
  [...meus.slice(0, 2), ...dele.slice(0, 1)].sort((a, b) => a - b).forEach(i => r.push(meu(i) ? errou(i) : falhou(i)));
  r.push({i: lances.length, tipo: {vitoria: 'ok', derrota: 'bad'}[p.resultado] || '', titulo: 'Como terminou', fim: true,
    txt: `${{vitoria: 'Você ganhou', derrota: 'Você perdeu'}[p.resultado] || 'Empate'}${(m => m ? ` por ${m[1]}` : '')(FIM_JOGO.find(([re]) => re.test(p.termino)))}, em ${Math.ceil(lances.length / 2)} lances.</p><p>${licaoDoJogo({p, lances, notas, erro, fim, N, meus, dele})}`});
  return r;
}

// A abertura decidiu ou o jogo se resolveu depois?
function licaoDoJogo({p, lances, notas, erro, fim, N, meus, dele}){
  const depois = notas.slice(fim, N + 1), saida = notas[fim] ?? 0, lance = i => `${Math.floor(i / 2) + 1} (${esc(lances[i])})`;
  const como = saida <= -150 ? 'pior' : saida < 60 && saida > -60 ? 'com o jogo equilibrado' : saida < 0 ? 'um pouco pior' : 'melhor';
  if (p.resultado === 'derrota'){
    if (p.perdeu_por_tempo && notas[N] > -150) return '<b>Lição:</b> a posição final não estava perdida. O que decidiu foi o relógio.';
    if (erro >= 0 && saida <= -150 && Math.max(...depois) < -60) return '<b>Lição:</b> foi esta surpresa que decidiu. Depois daquele erro você não conseguiu voltar ao jogo, então vale repetir esta linha.';
    return `<b>Lição:</b> a surpresa não decidiu este jogo: logo depois dela você estava ${como}.${meus.length ? ` O que mais pesou foi o lance ${lance(meus[0])}.` : ''}`;
  }
  if (p.resultado === 'vitoria'){
    if (erro < 0) return `<b>Lição:</b> você respondeu bem à surpresa e ficou ${como}.${meus.length ? ` Só cuidado com o lance ${lance(meus[0])}, que podia ter custado caro.` : ''}`;
    if (notas[erro + 1] >= 150) return '<b>Lição:</b> o erro não custou caro porque você já estava melhor, mas o lance certo encurtava o jogo.';
    return `<b>Lição:</b> você ganhou apesar do erro na abertura${dele.length ? `, com a ajuda do lance ${lance(dele[0])} dele` : ''}. Um adversário mais forte pode não perdoar.`;
  }
  return `<b>Lição:</b> logo depois da surpresa você estava ${como}.${meus.length ? ` O seu lance que mais pesou foi o ${lance(meus[0])}.` : ''}`;
}

/* ---------- Tela ---------- */
function jgAbrir(n = 0){
  const x = jgLinha(ab?.l), g = x?.jogos[n], p = g && D.partidas.find(q => q.id === g.id);
  if (!p || tocando) return;
  const voltar = jg?.voltar || {html: $('ab-fb').innerHTML, modo: $('ab-modo').textContent, titulo: $('ab-titulo').textContent};
  jg = {x, n, g, p, passos: passosDoJogo(x, g, p), i: 0, voltar};
  jgMostrar();
}
function jgMostrar(){
  const s = jg.passos[jg.i], ant = jg.passos[jg.i - 1];
  sel = null; resolvido = true;
  jogo = new Chess(); let m = null; jg.g.lances.slice(0, s.i).forEach(x => m = jogo.move(x));
  desenhar(m ? {[m.from]: 'from', [m.to]: 'from'} : {});
  if (s.setas) desenharSetas(s.setas.map(({san, cor}) => { const v = jogo.moves({verbose: true}).find(z => z.san === san); return v && {from: v.from, to: v.to, cor}; }).filter(Boolean));
  if (ant && s.i > ant.i) som(m?.captured ? 'captura' : 'lance');
  $('ab-acoes').classList.add('hidden'); $('jg-acoes').classList.remove('hidden');
  $('ab-modo').textContent = `Como foi no jogo · ${jg.i + 1} de ${jg.passos.length}`;
  $('ab-titulo').textContent = s.titulo;
  $('ab-barra').style.width = `${100 * (jg.i + 1) / jg.passos.length}%`;
  // Só o fim da lista de lances: a partida inteira não cabe no celular.
  const ini = Math.max(0, s.i - 10) & ~1;
  $('ab-lances').textContent = (ini ? '… ' : '') + jg.g.lances.slice(ini, s.i).map((x, i) => (i % 2 ? '' : `${(ini + i) / 2 + 1}.`) + x).join(' ');
  $('jg-ant').disabled = !jg.i; $('jg-prox').disabled = !!s.fim; $('jg-prox').classList.toggle('primary', !s.fim);
  $('jg-ese').disabled = jogo.game_over();
  const outros = jg.x.jogos.length > 1 ? `<button id="jg-outro" class="grow">Outro jogo (${jg.n + 1} de ${jg.x.jogos.length})</button>` : '';
  abFb(s.tipo, `<p>${s.txt}</p>`);
  $('ab-fb').insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:8px"><button id="jg-sair" class="grow${s.fim ? ' primary' : ''}">Voltar à linha</button>${outros}</div>${s.fim && jg.p.link ? `<p class="muted" style="margin-top:10px"><a href="${jg.p.link}" target="_blank" rel="noopener">Abrir a partida no Chess.com</a></p>` : ''}`);
  $('jg-sair').onclick = jgSair;
  if (outros) $('jg-outro').onclick = () => jgAbrir((jg.n + 1) % jg.x.jogos.length);
}
function jgLimpar(){ if (!jg) return; jg = null; $('jg-acoes').classList.add('hidden'); $('ab-acoes').classList.remove('hidden'); }
function jgSair(){
  const v = jg.voltar; jgLimpar();
  jogo = new Chess(); ab.l.lances.forEach(x => jogo.move(x.san));
  desenhar(); abTela();
  $('ab-modo').textContent = v.modo; $('ab-titulo').textContent = v.titulo; $('ab-fb').innerHTML = v.html; jgBotao();
}

// Depois da linha: botão da história nas especiais; nas do repertório, só o placar dos seus jogos.
function jgFim(){
  if (jgLinha(ab.l)?.jogos.length) $('ab-fb').insertAdjacentHTML('beforeend', '<button id="jg-ver" style="width:100%;margin-top:8px">Ver como foi no jogo</button>');
  else { const t = placarDaLinha(ab.l); if (t) $('ab-fb').insertAdjacentHTML('beforeend', `<p class="muted" style="margin-top:10px">${t}</p>`); }
  jgBotao();
}
function jgBotao(){ const b = $('jg-ver'); if (b) b.onclick = () => jgAbrir(); }

// Partidas que seguiram a linha até o lance que a separa das outras do repertório.
function placarDaLinha(l){
  const s = l.lances.map(x => x.san), outras = abTodas().filter(o => o.id !== l.id && o.abertura.cor === l.abertura.cor && !o.id.startsWith(AB_PREFIXO + 'jogos-'));
  const igual = o => { let i = 0; while (i < s.length && o.lances[i]?.san === s[i]) i++; return i; };
  const n = Math.min(s.length, Math.max(0, ...outras.map(igual)) + 1), cor = l.abertura.cor === 'w' ? 'brancas' : 'pretas';
  const ps = D.partidas.filter(p => p.cor === cor && p.inicio?.length >= n && s.slice(0, n).every((x, i) => p.inicio[i] === x));
  if (!ps.length) return '';
  const c = r => ps.filter(p => p.resultado === r).length, v = c('vitoria'), d = c('derrota'), e = ps.length - v - d;
  return `Nos seus jogos, apareceu em ${plural(ps.length, 'partida', 'partidas')} (até ${esc(numero(s, n - 1))}): ${plural(v, 'vitória', 'vitórias')}, ${plural(d, 'derrota', 'derrotas')}${e ? ` e ${plural(e, 'empate', 'empates')}` : ''}.`;
}

function iniciarHistoria(){
  $('jg-ant').onclick = () => { if (jg?.i){ jg.i--; jgMostrar(); } };
  $('jg-prox').onclick = () => { if (jg && jg.i < jg.passos.length - 1){ jg.i++; jgMostrar(); } };
  $('jg-ese').onclick = () => { if (!jg || se || tocando) return; $('jg-acoes').classList.add('hidden'); seAbrir(jg.g.lances.slice(0, jg.passos[jg.i].i)); };
}
