/* "E se?": pausa a linha da abertura ou o problema resolvido, deixa mexer qualquer peça e explica o que muda. */
let se = null;  // {base, passos, lado, voltar, cor, fen0 e pz: só nos problemas}
let seVez = 0;  // descarta análise de uma posição que já mudou
const SE_COR = {w: 'brancas', b: 'pretas'};
const frase = s => s ? s[0].toUpperCase() + s.slice(1) + '.' : '';
const numero = (lances, i) => `${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}${lances[i]}`;

function seAbrir(outra){  // outra: posição de uma partida, em vez da linha
  if (!ab || tocando || se) return;
  const base = Array.isArray(outra) ? outra : ab.l.lances.slice(0, ab.i).map(x => x.san);
  se = {base, cor: ab.l.abertura.cor, passos: [], voltar: {html: $('ab-fb').innerHTML, modo: $('ab-modo').textContent, titulo: $('ab-titulo').textContent}};
  sePor('ab-fb'); seTela(true);
  sePosicao(base.length % 2 === (ab.l.abertura.cor === 'w' ? 0 : 1) ? 'eu' : 'ele');
}
// Nos problemas, só depois de resolvido: antes entregaria a resposta.
function seAbrirProblema(){
  if (!atual?.fen || !resolvido || tocando || se) return;
  se = {base: [], inicio: [], passos: [], lado: 'eu', pz: atual, fen0: atual.fen, cor: atual.fen.split(' ')[1],
    voltar: {jogo, tab: $('tab').innerHTML, html: $('pz-fb').innerHTML, modo: $('pz-cat').innerHTML, titulo: $('pz-titulo').textContent}};
  sePor('pz-fb'); $('se-sair').textContent = 'Voltar ao problema';
  document.querySelector('#card-pz .acoes').classList.add('hidden'); $('se-acoes').classList.remove('hidden');
  seMostrar();
}
// Os botões do "E se?" são emprestados para a tela que está em uso.
function sePor(fb){ $(fb).before($('se-lado'), $('se-acoes')); }
const seFb = (tipo, html) => $(se.pz ? 'pz-fb' : 'ab-fb').innerHTML = `<div class="fb ${tipo}">${html}</div>`;
const listaLances = (ls, fen) => { const [, vez, , , , n] = (fen || 'x w x x x 1').split(' '), d = vez === 'w' ? 0 : 1; return ls.map((s, i) => ((i + d) % 2 ? i ? '' : `${n}...` : `${+n + (i + d) / 2}.`) + s).join(' '); };
function seTela(liga){
  $('se-sair').textContent = jg ? 'Voltar ao jogo' : 'Voltar à linha';
  $('ab-acoes').classList.toggle('hidden', liga); $('se-acoes').classList.toggle('hidden', !liga); $('se-lado').classList.toggle('hidden', !liga);
}
function seLimpar(){
  if (!se) return;
  if (se.pz){ document.querySelector('#card-pz .acoes').classList.remove('hidden'); $('se-acoes').classList.add('hidden'); $('se-lado').classList.add('hidden'); }
  else seTela(false);
  se = null; seVez++;
}

// Quem mexe primeiro: "ele" desfaz o último lance dele para você trocar por outro.
function sePosicao(lado){
  const minha = se.base.length % 2 === (ab.l.abertura.cor === 'w' ? 0 : 1);
  const lances = (lado === 'eu') === minha ? se.base : se.base.slice(0, -1);
  Object.assign(se, {lado, passos: [], inicio: lances});
  seMostrar();
}
function seMostrar(){
  seVez++; sel = null; resolvido = false;
  jogo = new Chess(se.fen0); [...se.inicio, ...se.passos].forEach(s => jogo.move(s));
  desenhar();
  const lances = listaLances([...se.inicio, ...se.passos], se.fen0), titulo = jogo.game_over() ? 'Acabou aqui.' : jogo.turn() === se.cor ? 'Mexa uma peça sua.' : 'Mexa uma peça dele.';
  $('se-desfaz').disabled = !se.passos.length;
  if (se.pz){
    $('pz-cat').textContent = `E se? ${lances}`; $('pz-titulo').textContent = titulo;
    if (se.passos.length) seAnalisar(); else seFb('', '<p>Teste o lance que você tinha pensado e veja o que acontece.</p>');
    return;
  }
  $('ab-modo').textContent = 'E se?';
  $('ab-titulo').textContent = titulo; $('ab-lances').textContent = lances;
  document.querySelectorAll('#se-lado button').forEach(b => { const on = b.dataset.lado === se.lado; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  document.querySelector('#se-lado [data-lado=ele]').disabled = !se.base.length;
  $('se-lado').classList.toggle('hidden', !!se.passos.length);
  if (se.passos.length) seAnalisar();
  else seFb('', `<p>Teste ${se.lado === 'eu' ? 'qualquer lance seu' : 'outro lance dele no lugar do que ele jogou'} e veja o que acontece.</p>${ab.memoria && !ab.fim && se.lado === 'eu' ? '<p>Você está treinando de memória: testar um lance seu aqui vale como dica.</p>' : ''}`);
}

async function seTentar(mv, solto){
  if (!se.pz && ab.memoria && !ab.fim && se.lado === 'eu' && !se.passos.length && !ab.errosLance){ ab.erros++; ab.errosLance = 1; }
  sel = null; marcar(); tocando = true;
  await animarLance(mv, {[mv.from]: 'from', [mv.to]: 'from'}, 220, solto);
  tocando = false;
  if (!se) return;
  se.passos.push(mv.san); seMostrar();
}

async function seAnalisar(){
  const vez = ++seVez, cor = se.cor, san = se.passos[se.passos.length - 1], fim = jogo.fen();
  const j = new Chess(se.fen0); [...se.inicio, ...se.passos.slice(0, -1)].forEach(s => j.move(s));
  const antesFen = j.fen(), meu = j.turn() === cor, vale = () => se && vez === seVez;
  const acabou = jogo.game_over();
  seFb('', `<p>${motorW ? 'Pensando…' : 'Ligando o Stockfish…'}</p>`);
  try {
    const antes = await motorAnalisar(antesFen); if (!vale()) return;
    const depois = acabou ? null : await motorAnalisar(fim); if (!vale()) return;
    seExplicar({antesFen, fim, san, meu, cor, antes, depois, lances: [...se.inicio, ...se.passos], fen0: se.fen0, pz: se.passos.length === 1 && se.pz});
  } catch(e){
    console.warn(e);
    if (vale()){ seFb('bad', '<p>Não consegui ligar o Stockfish. Na primeira vez ele precisa de internet.</p><button id="se-denovo" style="margin-top:8px">Tentar de novo</button>'); $('se-denovo').onclick = seAnalisar; }
  }
}

function seTexto({antesFen, fim, san, meu, cor, antes, depois, lances, fen0, pz}){
  const h = new Chess(fen0), ms = lances.map(s => h.move(s)), ult = ms[ms.length - 2], ideias = ideiasDoLance(antesFen, san, ult), quem = meu ? 'Você' : 'Ele', p = [];
  if (!depois){
    const mate = ideias[0] === 'dá xeque-mate';
    return {tipo: mate && !meu ? 'bad' : 'ok', p: [`<b>${esc(san)}</b> ${mate ? `${quem} dá xeque-mate.` : 'A partida empata aqui.'}`]};
  }
  const u = ms[ms.length - 1], solucao = !!pz && pz.aceitos.some(a => a.slice(0, 4) === u.from + u.to);
  const melhor = pz ? pz.melhor : antes.pv[0], v = san === melhor || solucao ? {tipo: 'ok', txt: 'Ótimo lance'} : veredito(antes.nota, inverter(depois.nota));
  const op = livroDe(cor).get(posicaoDe(new Chess(antesFen))), doLivro = !!op?.[san];
  p.push(`<b>${esc(san)}${meu ? '' : ' (dele)'}: ${!meu && depois.nota.mate > 0 ? 'deixa você dar mate' : v.txt.toLowerCase()}.</b> ${quem} ${esc(eMais(ideias.slice(0, 2)))}.${doLivro ? ' É o lance do repertório.' : ''}${solucao ? ' É uma das soluções.' : pz && san === pz.jogado ? ' Foi o que você jogou na partida.' : ''}`);
  // Lance ruim: mostra o que havia de melhor. Para ele, basta saber o castigo.
  if (meu && v.txt !== 'Ótimo lance' && !doLivro && melhor){
    const certo = op ? Object.keys(op)[0] : melhor;
    p.push(`${op ? 'No repertório é' : 'Melhor era'} <b>${esc(certo)}</b>: ${esc(eMais(ideiasDoLance(antesFen, certo, ult).slice(0, 2)))}.`);
  }
  const r = depois.pv[0];
  if (r) p.push(`${meu ? 'A melhor resposta dele é' : 'Sua melhor resposta é'} <b>${esc(r)}</b>: ${esc(eMais(ideiasDoLance(fim, r, ms[ms.length - 1]).slice(0, 2)))}.`);
  const nota = meu ? inverter(depois.nota) : depois.nota, b = balancoDesde(lances, depois.pv, cor, fen0), concorda = Math.sign(b.saldo) * valorNota(nota) >= 60;
  // Um peão a menos com a posição igual costuma voltar logo: dizer "perde" só confunde.
  const mat = concorda ? materialTxt(b) : Math.abs(b.saldo) > 1 ? materialTxt(b) + ', mas com compensação' : '';
  p.push(`${mat ? `Na sequência, ${esc(mat)}. ` : ''}${quemEsta(nota)}`);
  const pl = planoDepois(fim, depois.pv, cor, meu, ms[ms.length - 1]);
  if (pl.length && !(meu && /grave|mate/.test(v.txt))) p.push(`<b>Seu plano:</b> ${pl.map(x => `${esc(x.txt)} (${esc(x.san.join(' e '))})`).join(', depois ')}.`);
  // A cor da caixa é sempre do seu ponto de vista: erro dele é bom para você.
  return {tipo: meu ? v.tipo : v.tipo === 'bad' ? 'ok' : '', p, r};
}
// Quando a vez é sua, o primeiro lance já foi dito como "melhor resposta"; o plano segue dali.
function planoDepois(fen, pv, cor, meu, ult){
  const l = plano(fen, pv, cor, meu ? 3 : 4, ult), r = [];
  for (const x of meu ? l : l.slice(1)){ const a = r[r.length - 1]; if (a?.txt === x.txt) a.san.push(x.san); else r.push({txt: x.txt, san: [x.san]}); }
  return r;
}

function seExplicar(d){
  const {tipo, p, r} = seTexto(d);
  const caixa = $(se.pz ? 'pz-fb' : 'ab-fb');
  seFb(tipo, p.map(x => `<p>${x}</p>`).join(''));
  caixa.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:8px">${r ? `<button id="se-segue" class="grow primary">Jogar ${esc(r)}</button>` : ''}<button id="se-copia" class="grow">Copiar pergunta</button></div>`);
  if (r){
    const m = jogo.moves({verbose: true}).find(x => x.san === r);
    if (m) desenharSetas([{from: m.from, to: m.to, cor: d.meu ? 'faltou' : 'achou'}]);
    $('se-segue').onclick = () => { if (!tocando && se && m) seTentar(m); };
  }
  $('se-copia').onclick = () => seCopiar(d, p);
  caixa.scrollIntoView({block: 'nearest', behavior: semMov ? 'auto' : 'smooth'});
}

async function seCopiar(d, p){
  const lances = [...se.inicio, ...se.passos], limpa = document.createElement('div'); limpa.innerHTML = p.join('\n');
  const txt = `Estou treinando xadrez (rating perto de 550) e jogo de ${SE_COR[d.cor]}. ${se.pz ? `Posição de uma partida minha (FEN): ${se.fen0}` : `Abertura: ${ab.l.abertura.nome}.`}
Lances: ${listaLances(lances, se.fen0)}
Posição agora (FEN): ${d.fim}
Análise do Stockfish: ${limpa.textContent}
${d.depois ? `Sequência prevista: ${d.depois.pv.join(' ')}\n` : ''}
Explique em linguagem simples a ideia desta posição e o meu plano. Minha dúvida: `;
  let ok = true; try { await navigator.clipboard.writeText(txt); } catch(e){ ok = false; }
  const b = $('se-copia'); if (b) b.textContent = ok ? 'Copiado: cole no Claude' : 'Não deu para copiar';
}

function seSair(){
  if (!se || tocando) return;
  const v = se.voltar, pz = se.pz;
  seLimpar();
  if (pz){
    sel = null; resolvido = true; jogo = v.jogo; $('tab').innerHTML = v.tab;
    $('pz-cat').innerHTML = v.modo; $('pz-titulo').textContent = v.titulo; $('pz-fb').innerHTML = v.html; ligarBotoesFb(); botoes();
    return;
  }
  if (jg) return jgMostrar();
  sel = null; resolvido = ab.fim; jogo = new Chess(); ab.l.lances.slice(0, ab.i).forEach(x => jogo.move(x.san));
  desenhar(); abTela();
  $('ab-modo').textContent = v.modo; $('ab-titulo').textContent = v.titulo; $('ab-fb').innerHTML = v.html;
  if (!ab.memoria && !ab.fim) abSeta();
}

function iniciarESe(){
  $('ab-ese').onclick = () => seAbrir(); $('se-sair').onclick = seSair;
  $('se-desfaz').onclick = () => { if (tocando || !se?.passos.length) return; se.passos.pop(); seMostrar(); };
  document.querySelectorAll('#se-lado button').forEach(b => b.onclick = () => { if (!tocando && se) sePosicao(b.dataset.lado); });
}

/* ---------- Linhas especiais: surpresas dos adversários, geradas em treinador/desvios.py ---------- */
const jogosEspeciais = new Map();  // id da linha -> dados com as partidas
function montarEspeciais(lista){
  jogosEspeciais.clear(); lista.forEach(x => jogosEspeciais.set(`${AB_PREFIXO}jogos-${x.cor}:${x.id}`, x));
  const grupos = ['w', 'b'].map(cor => ({
    id: `jogos-${cor}`, nome: `Surpresas dos seus jogos (${SE_COR[cor]})`, quando: 'Lances que você ainda não soube responder', cor,
    ideia: 'O adversário saiu do repertório e você errou logo depois. Cada linha traz o lance dele e a resposta certa, segundo o Stockfish. Entram novas conforme você joga.',
    linhas: lista.filter(x => x.cor === cor).map(linhaEspecial)
  }));
  abExtras.splice(0, abExtras.length, ...grupos.filter(g => g.linhas.length));
}
function linhaEspecial(x){
  const {lances, novo, troca, cor} = x, j = new Chess(), partes = []; let ult = null;
  lances.forEach((san, i) => {
    const fen = j.fen(), id = ideiasDoLance(fen, san, ult); ult = j.move(san);
    let t = '';
    if (i === novo) t = 'Surpresa: não está no repertório.' + (/^(ameaça|ataca|dá xeque|captura)/.test(id[0]) ? ' ' + frase(id[0]) : '');
    else if (i === troca.i){
      const m = materialTxt(balancoDesde([...lances.slice(0, i), troca.jogado], troca.castigo, cor));
      t = `${frase(eMais(id.slice(0, 2)))} Na partida você jogou ${troca.jogado}${m.startsWith('você perde') ? ` e, com isso, ${m.replace("você ", "")}` : ''}.`;
    }
    else if (i > novo) t = frase(eMais(id.slice(0, 2)));
    partes.push(san + (t ? ` {${t}}` : ''));
  });
  const m = materialTxt(balancoDesde(lances.slice(0, novo + 1), lances.slice(novo + 1), cor));
  const nome = novo ? `Depois de ${novo > 1 ? numero(lances, novo - 2) + ' ' : ''}${novo > 1 && novo % 2 === 0 ? lances[novo - 1] : numero(lances, novo - 1)}, ele joga ${numero(lances, novo)}` : `Ele começa com ${numero(lances, 0)}`;
  return [x.id, nome + (x.vezes > 1 ? ` (${x.vezes} vezes)` : ''), partes.join(' '),
    `Se ele repetir ${numero(lances, novo)}, lembre: ${numero(lances, troca.i)}, não ${troca.jogado}.${m.startsWith('você ganha') ? ` Nesta linha ${m}.` : ''}`];
}
