/* Revisão da última partida e comparação das partidas com o repertório de aberturas. */

/* ---------- Revisão ---------- */
let revisao = null;  // {titulo, ids, certos: [], feitos: [], direto: sem varredura antes}
const LICOES = {
  captura_perdida: 'Antes de cada lance, olhe todas as suas capturas e xeques, inclusive de peão.',
  ameaca_perdida: 'Antes de soltar a peça, pergunte: o que ele captura ou ataca depois disso?',
  mate_perdido: 'Com o rei dele exposto, comece sempre pelos xeques.',
  mate_sofrido: 'Abra uma casa de fuga para o rei e olhe os xeques dele antes de atacar.',
  posicional: 'Sem tática na posição, melhore a sua pior peça e guarde o rei.'
};
// Os 2 a 4 erros que mais pesaram, na ordem em que aconteceram.
function momentos(p){
  return p.erros.map((e, i) => ({...e, id: `${p.id}-${i}`})).filter(e => problemaPorId(e.id))
    .sort((a, b) => b.perda - a.perda).slice(0, 4).sort((a, b) => a.lance - b.lance);
}
const problemaPorId = id => D.problemas.find(p => p.id === id);
const partidaDe = id => D.partidas.find(p => p.id === id.slice(0, id.lastIndexOf('-')));
const dataCurta = d => d.slice(5, 10).split('-').reverse().join('/');
const quem = p => `${{vitoria: 'Vitória', derrota: 'Derrota'}[p.resultado] || 'Empate'} contra ${p.adversario}, ${dataCurta(p.data)}`;
// A mais nova, entre as 5 últimas, que ainda não foi toda revista.
const paraRever = () => D.partidas.slice(0, 5).find(p => { const m = momentos(p); return m.length && m.some(e => !prog[e.id]); });

function mostrarConvite(){
  const p = paraRever(), c = $('convite');
  c.classList.toggle('hidden', !p || !!revisao || !!relamp);
  if (!p) return;
  const n = momentos(p).length, ab = avisoAbertura(p);
  c.innerHTML = `<div class="row"><div class="grow"><b>${p === D.partidas[0] ? 'Sua última partida' : 'Partida para rever'}</b><p class="muted">${esc(quem(p))}</p></div>
    <button class="primary" id="b-rever" aria-label="Rever ${plural(n, 'momento decisivo', 'momentos decisivos')}">Rever ${plural(n, 'momento', 'momentos')}</button></div>${ab ? `<p class="ab-aviso">${ab.html}</p>` : ''}`;
  $('b-rever').onclick = () => reverPartida(p.id);
  ligarLinhas(c);
}
async function reverPartida(id){
  const p = D.partidas.find(x => x.id === id);
  await aba('treinar');
  comecarRevisao(p.resultado === 'vitoria' ? `Vitória contra ${p.adversario}` : `Partida contra ${p.adversario}`, momentos(p).map(e => e.id));
}
function comecarRevisao(titulo, ids, direto = false){
  if (tocando) return;
  if (relamp) relSair(false);
  revisao = {titulo, ids, certos: [], feitos: [], direto};
  modoTela(); scrollTo(0, 0); proximo();
}
function sairRevisao(){ if (tocando) return; revisao = null; modoTela(); proximo(); }
const filaRevisao = () => revisao.ids.filter(id => !revisao.feitos.includes(id)).map(problemaPorId).filter(Boolean);

function fimRevisao(){
  const {ids, certos, titulo} = revisao, cats = {};
  ids.filter(id => !certos.includes(id)).forEach(id => { const c = problemaPorId(id).categoria; cats[c] = (cats[c] || 0) + 1; });
  const pior = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0];
  $('pz-titulo').textContent = `Você achou ${certos.length} de ${ids.length}.`;
  $('pz-cat').textContent = titulo;
  $('b-mais').classList.add('hidden');
  $('pz-fb').innerHTML = `<p>${pior ? `<b>Para a próxima:</b> ${LICOES[pior]}` : 'Todos certos. Leve esse olhar para a próxima partida.'}</p><p class="muted" style="margin:6px 0 12px">Estas posições entraram na sua revisão espaçada.</p><button class="primary" id="b-fimrev" style="width:100%">Voltar aos problemas</button>`;
  $('b-fimrev').onclick = sairRevisao;
}

// Esconde e mostra partes da tela de treino conforme o que está acontecendo.
function modoTela(){
  document.body.dataset.modo = relamp ? 'relampago' : revisao ? 'revisao' : '';
  $('rev-topo').classList.toggle('hidden', !revisao);
  if (revisao) $('rev-nome').textContent = revisao.titulo;
  mostrarConvite(); mostrarModo();
}

/* ---------- Repertório nas partidas ---------- */
const posicaoDe = j => j.fen().split(' ').slice(0, 3).join(' ');
let livro = null;  // posição -> {lance: [linhas]}, separado por cor
function montarLivro(){
  livro = {w: new Map(), b: new Map()};
  for (const l of abTodas()){
    const j = new Chess(), m = livro[l.abertura.cor];
    for (const x of l.lances){
      if (j.turn() === l.abertura.cor){
        const k = posicaoDe(j); if (!m.has(k)) m.set(k, {});
        (m.get(k)[x.san] ??= []).push(l.id);
      }
      j.move(x.san);
    }
  }
}
const livroDe = cor => { if (!livro) montarLivro(); return livro[cor]; };
// Primeiro lance fora do repertório. {lance, jogado, certo, linhas} ou {ate} quando seguiu até onde o repertório vai.
function compararAbertura(p){
  if (!p.inicio?.length) return null;
  if (!livro) montarLivro();
  const cor = p.cor === 'brancas' ? 'w' : 'b', j = new Chess(); let ate = 0;
  for (const san of p.inicio){
    if (j.turn() === cor){
      const op = livro[cor].get(posicaoDe(j)), n = Math.floor(j.history().length / 2) + 1;
      if (op && !op[san]){ const certos = Object.keys(op); return {lance: n, jogado: san, certo: certos.join(' ou '), linhas: certos.flatMap(c => op[c])}; }
      if (op) ate = n;
    }
    if (!j.move(san)) break;
  }
  return {ate};
}
const linhaMelhor = c => c.linhas.find(id => prog[id]) || c.linhas[0];
function avisoAbertura(p){
  const c = compararAbertura(p);
  if (!c || (!c.lance && c.ate < 2)) return null;
  if (!c.lance) return {html: `Abertura: seguiu o repertório até o lance ${c.ate}.`};
  return {desvio: true, html: `Abertura: no lance ${c.lance} você jogou <b>${esc(c.jogado)}</b>. No repertório é <b>${esc(c.certo)}</b>. <button class="elo" data-linha="${linhaMelhor(c)}">Treinar a linha</button>`};
}
function ligarLinhas(el){ el.querySelectorAll('.elo[data-linha]').forEach(b => b.onclick = async () => { await aba('aberturas'); abAbrir(b.dataset.linha); }); }

// Linha já aprendida e esquecida numa partida depois disso volta para hoje, uma vez por partida.
function cobrarAberturas(){
  let mudou = false;
  for (const p of [...D.partidas].reverse()){
    const c = compararAbertura(p); if (!c?.lance) continue;
    const id = c.linhas.find(x => prog[x]), l = prog[id];
    if (!l || p.data <= l.inicio || (l.dv || []).includes(p.id)) continue;
    Object.assign(l, {caixa: 1, prox: hoje(), t: Date.now(), dv: [...(l.dv || []), p.id].slice(-12)});
    mudou = true;
  }
  if (mudou){ salvarProg(); agendarSync(); }
}
// Desvios mais comuns nas últimas 40 partidas.
function desviosComuns(){
  const m = new Map(); let seguiu = 0, total = 0;
  for (const p of D.partidas.slice(0, 40)){
    const c = compararAbertura(p); if (!c || (!c.lance && c.ate < 2)) continue;
    total++;
    if (!c.lance || c.linhas.every(x => x.startsWith(AB_PREFIXO + 'jogos-'))){ seguiu++; continue; }  // linha especial nasceu depois do jogo
    const k = p.cor + c.lance + c.certo, x = m.get(k) || {...c, cor: p.cor, vezes: 0, jogados: new Set()};
    x.vezes++; x.jogados.add(c.jogado); m.set(k, x);
  }
  return {seguiu, total, lista: [...m.values()].sort((a, b) => b.vezes - a.vezes).slice(0, 3)};
}
function htmlDesvios(){
  const d = desviosComuns(); if (!d.total) return '';
  return `<div class="card"><h2>Nas suas partidas</h2><p class="muted">Você seguiu o repertório em ${d.seguiu} das últimas ${d.total}.${d.lista.length ? ' Onde mais sai:' : ''}</p>
    ${d.lista.map(c => `<div class="desvio"><span class="grow">De ${c.cor}, lance ${c.lance}: jogou ${esc([...c.jogados].slice(0, 3).join(', '))}. No repertório é <b>${esc(c.certo)}</b>. <span class="muted">(${c.vezes}x)</span></span><button class="elo" data-linha="${linhaMelhor(c)}">Treinar</button></div>`).join('')}</div>`;
}
