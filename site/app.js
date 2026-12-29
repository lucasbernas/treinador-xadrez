const DICAS = {
  captura_perdida: 'Tem algo para capturar ou um xeque forte. Olhe todas as capturas, inclusive de peão.',
  mate_perdido: 'Existe um mate forçado. Comece pelos xeques.',
  ameaca_perdida: 'O adversário tem uma ameaça. O que ele quer capturar?',
  mate_sofrido: 'Cuidado: um lance errado leva mate. Veja as casas de fuga do seu rei.',
  posicional: 'Não há tática imediata. Procure o lance mais seguro e ativo.'
};
const CORES = {captura_perdida:'#E24B4A', ameaca_perdida:'#EF9F27', mate_perdido:'#7F77DD', mate_sofrido:'#993556', posicional:'#888780'};
const INTERVALOS = [0, 1, 3, 7, 14, 30];
const CHAVE = 'treinador-progresso-v1';
const NOVOS_POR_DIA = 10;
const CHAVE_EXTRA = 'treinador-extra-v1';

let D = {resumo:null, problemas:[], partidas:[]};
let prog = {};
let filtro = 'todos';
let atual = null, jogo = null, sel = null, tentativas = 0, resolvido = false, virado = false;

const $ = id => document.getElementById(id);
const diaLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje = () => diaLocal(new Date());
const somaDias = n => { const d = new Date(); d.setDate(d.getDate()+n); return diaLocal(d); };

function carregarProg(){ try { prog = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch(e){ prog = {}; } }
function salvarProg(){ try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch(e){} }

async function init(){
  carregarProg();
  const ld = n => fetch('data/'+n+'.json', {cache:'no-cache'}).then(r => r.json());
  [D.resumo, D.problemas, D.partidas] = await Promise.all([ld('resumo'), ld('problemas'), ld('partidas')]);
  D.problemas = recentesPrimeiro(D.problemas);
  D.audio = await ld('audio').catch(() => []);  // sem áudio, o resto do app funciona igual
  montarEspeciais(await ld('linhas').catch(() => []));
  $('sub').textContent = `${D.resumo.usuario} · ${D.resumo.total_partidas} partidas · ${D.resumo.atualizado.replace(/^\d+-(\d+)-(\d+)/, '$2/$1')}`;
  montarFiltros(); proximo(); montarEvolucao(); montarPartidas();
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => aba(b.dataset.tab));
  $('b-prox').onclick = () => { if (atual && !resolvido && !tocando) pulados.add(atual.id); proximo(); };
  $('b-ver').onclick = () => varrendo ? terminarVarredura() : verSolucao(); $('b-mais').onclick = treinarMais;
  iniciarArrasto(); iniciarAjustes(); iniciarVarredura(); iniciarAberturas();
  $('b-dica').onclick = () => fb('', varrendo ? 'Vá peça por peça, do rei aos peões. Para cada captura ou xeque, veja quem retoma. Peão também captura, na diagonal.' : DICAS[atual?.categoria] || '');
  $('b-exp').onclick = exportar; $('b-imp').onclick = () => $('f-imp').click(); $('f-imp').onchange = importar;
  $('b-sairrev').onclick = sairRevisao;
  montarOuvir(); cobrarAberturas(); modoTela(); iniciarTela(); iniciarSync();
  if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(()=>{}); setTimeout(motorGuardar, 5000); }
}

// O arquivo vem da partida mais antiga para a mais nova; aqui inverte, mantendo a ordem dos lances em cada partida.
function recentesPrimeiro(ps){
  const grupos = new Map();
  ps.forEach(p => { const g = p.id.slice(0, p.id.lastIndexOf('-')); grupos.has(g) ? grupos.get(g).push(p) : grupos.set(g, [p]); });
  return [...grupos.values()].reverse().flat();
}

async function aba(t){
  if (tocando && (abLigada || relamp || se || t === 'aberturas')) await abEsperar();
  if (se?.pz && t !== 'treinar') seSair();
  if (relamp && t !== 'treinar') relSair();
  document.querySelectorAll('nav button').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-current', b.dataset.tab === t ? 'page' : 'false'); });
  scrollTo(0, 0);
  ['treinar','aberturas','evolucao','partidas','ouvir'].forEach(s => $(s).classList.toggle('hidden', s !== t));
  if (t === 'aberturas') abEntrar(); else abSair();
  if (t === 'evolucao') graficos.forEach(g => g.resize());  // foram desenhados com a aba escondida
}

/* ---------- Treino com repetição espaçada ---------- */
function montarFiltros(){
  const cats = [['todos','Todos']].concat(Object.entries(D.resumo.categorias).filter(([c]) => D.problemas.some(p => p.categoria === c)));
  const rolagem = $('filtros').scrollLeft;
  $('filtros').innerHTML = '';
  cats.forEach(([c, nome]) => {
    const b = document.createElement('button'); b.textContent = nome; b.className = c === filtro ? 'on' : '';
    b.onclick = () => { filtro = c; montarFiltros(); proximo(); };
    $('filtros').appendChild(b);
  });
  $('filtros').scrollLeft = rolagem;
}

// Problemas novos além da cota do dia, pedidos em "Treinar mais".
const pulados = new Set();
function extraHoje(){
  try { const x = JSON.parse(localStorage.getItem(CHAVE_EXTRA)); return x && x.dia === hoje() ? x.n : 0; } catch(e){ return 0; }
}
const novosDoFiltro = () => D.problemas.filter(p => !prog[p.id] && (filtro === 'todos' || p.categoria === filtro)).length;
// O progresso das aberturas fica junto (para sincronizar), mas não entra na conta dos problemas.
const progProblemas = () => Object.entries(prog).filter(([id]) => !id.startsWith(AB_PREFIXO) && id !== REL_ID).map(([, p]) => p);
function treinarMais(){
  const vistos = progProblemas().filter(x => x.inicio === hoje()).length;
  const n = Math.max(vistos - NOVOS_POR_DIA, 0) + NOVOS_POR_DIA;
  try { localStorage.setItem(CHAVE_EXTRA, JSON.stringify({dia: hoje(), n})); } catch(e){}
  proximo();
}

function fila(){
  if (revisao) return filaRevisao();
  const h = hoje();
  const doFiltro = D.problemas.filter(p => filtro === 'todos' || p.categoria === filtro);
  const revisar = doFiltro.filter(p => prog[p.id] && prog[p.id].prox <= h)
    .sort((a,b) => prog[a.id].caixa - prog[b.id].caixa);
  const vistosHoje = progProblemas().filter(x => x.inicio === h).length;
  const novos = doFiltro.filter(p => !prog[p.id]).slice(0, Math.max(0, NOVOS_POR_DIA + extraHoje() - vistosHoje));
  const f = revisar.concat(novos);
  return f.filter(p => !pulados.has(p.id)).concat(f.filter(p => pulados.has(p.id)));
}

function mostrarDia(){
  if (relamp){ mostrarSequencia(); return; }
  if (revisao){
    const n = revisao.feitos.length, tot = revisao.ids.length;
    $('pz-fila').textContent = `Momento ${Math.min(n + (resolvido ? 0 : 1), tot)} de ${tot}`;
    $('pz-feitos').textContent = plural(revisao.certos.length, 'certo', 'certos');
    $('pz-barra').style.width = `${100 * n / tot}%`; mostrarSequencia(); return;
  }
  const falta = fila().length, feitos = progProblemas().filter(x => x.t && diaLocal(new Date(x.t)) === hoje()).length;
  $('pz-fila').textContent = falta ? `${falta} para hoje` : 'Em dia';
  $('pz-feitos').textContent = feitos === 1 ? '1 feito' : `${feitos} feitos`;
  mostrarSequencia();
  $('pz-barra').style.width = `${feitos + falta ? 100 * feitos / (feitos + falta) : 0}%`;
}
function botoes(){
  $('b-dica').disabled = $('b-ver').disabled = !atual || resolvido;
  $('b-prox').textContent = atual && !resolvido ? 'Pular' : 'Próximo';
  $('b-prox').classList.toggle('primary', resolvido);
  $('b-ver').textContent = varrendo ? 'Terminei' : 'Solução';
  $('b-ver').classList.toggle('primary', varrendo);
}

function proximo(){
  if (tocando || abLigada || relamp) return;
  seLimpar(); resolvido = false;
  const f = fila();
  mostrarDia();
  $('card-pz').classList.toggle('vazio', !f.length);
  mostrarConvite();
  if (!f.length){
    atual = null; sel = null; resolvido = false; $('tab').innerHTML = ''; $('pz-cat').textContent = '';
    if (revisao) return fimRevisao();
    const n = novosDoFiltro();
    $('pz-titulo').textContent = 'Tudo em dia por hoje!';
    $('pz-fb').innerHTML = `<p class="muted">${n ? `Se quiser continuar, ainda há ${n} problemas novos aqui.` : 'Você já viu todos os problemas desta categoria. Eles voltam nos dias de revisão.'}</p>`;
    $('b-mais').classList.toggle('hidden', !n); return;
  }
  abrirProblema(f[0]);
}

function abrirProblema(p){
  seLimpar();
  atual = p; jogo = new Chess(atual.fen); sel = null; tentativas = 0; resolvido = false;
  virado = jogo.turn() === 'b';
  $('pz-cat').innerHTML = `<span style="color:${CORES[atual.categoria]}">●</span> ${esc(D.resumo.categorias[atual.categoria])}`;
  $('pz-titulo').textContent = `Você joga de ${virado ? 'pretas' : 'brancas'}. Ache o melhor lance.`;
  if (revisao){ const g = partidaDe(p.id), e = g?.erros[+p.id.slice(p.id.lastIndexOf('-') + 1)]; if (e) $('pz-titulo').textContent = `Lance ${e.lance}, você de ${virado ? 'pretas' : 'brancas'}. O que era melhor?`; }
  if (revisao?.direto) $('pz-titulo').textContent = `${virado ? 'Pretas' : 'Brancas'}: ache a captura ou o xeque certo.`;
  comecarVarredura();
  $('pz-fb').innerHTML = '';
  desenhar(); botoes();
}

function desenhar(marcas = {}){
  const t = $('tab'); t.innerHTML = '';
  const files = 'abcdefgh';
  for (let i = 0; i < 64; i++){
    const r = virado ? Math.floor(i/8) + 1 : 8 - Math.floor(i/8);
    const f = virado ? 7 - (i % 8) : i % 8;
    const sq = files[f] + r;
    const d = document.createElement('div');
    d.className = 'sq ' + ((f + r) % 2 === 1 ? 'l' : 'd');
    d.dataset.sq = sq;
    if (marcas[sq]) d.classList.add(marcas[sq]);
    const p = jogo.get(sq);
    if (p) d.innerHTML = `<span class="pc">${peca(p.color + p.type)}</span>`;
    if (p && !resolvido && p.color === jogo.turn()) d.classList.add('minha');
    if (i % 8 === 0) d.innerHTML += `<span class="ro">${r}</span>`;
    if (i >= 56) d.innerHTML += `<span class="co">${files[f]}</span>`;
    t.appendChild(d);
  }
  marcar();
}

// Mostra a peça escolhida e para onde ela vai, sem redesenhar o tabuleiro.
function marcar(){
  const legais = sel ? jogo.moves({square: sel, verbose: true}).map(m => m.to) : [];
  $('tab').querySelectorAll('.sq').forEach(d => {
    const sq = d.dataset.sq, vai = legais.includes(sq);
    d.classList.toggle('sel', sq === sel);
    d.classList.toggle('dot', vai && !d.querySelector('.pc'));
    d.classList.toggle('alvo', vai && !!d.querySelector('.pc'));
  });
}

/* ---------- Tocar ou arrastar ---------- */
function iniciarArrasto(){
  const t = $('tab');
  let g = null;  // gesto em andamento
  const casaEm = ev => {
    const r = t.getBoundingClientRect(), x = Math.floor((ev.clientX - r.left) / r.width * 8), y = Math.floor((ev.clientY - r.top) / r.height * 8);
    return x < 0 || y < 0 || x > 7 || y > 7 ? null : 'abcdefgh'[virado ? 7 - x : x] + (virado ? y + 1 : 8 - y);
  };
  const fim = () => {
    if (!g) return;
    if (g.fly){ g.fly.remove(); if (g.pc) g.pc.style.visibility = ''; }
    t.querySelector('.sobre')?.classList.remove('sobre');
    g = null;
  };
  t.addEventListener('pointerdown', ev => {
    if (g || !ev.isPrimary || ev.button || !atual || resolvido || tocando) return;
    const sq = casaEm(ev), p = sq && jogo.get(sq);
    if (!sq) return;
    g = {id: ev.pointerId, sq, x: ev.clientX, y: ev.clientY, minha: !!p && p.color === jogo.turn(), jaSel: sel === sq};
    if (g.minha){
      ev.preventDefault();
      try { t.setPointerCapture(ev.pointerId); } catch(e){}
      sel = sq; marcar();
    }
  });
  t.addEventListener('pointermove', ev => {
    if (!g || ev.pointerId !== g.id || !g.minha) return;
    if (!g.fly){
      if (Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < 5) return;
      g.pc = casaEl(g.sq)?.querySelector('.pc'); if (!g.pc) return;
      g.fly = g.pc.cloneNode(true);
      g.fly.className = 'pc mao' + (ev.pointerType === 'touch' ? ' dedo' : '');
      const l = t.clientWidth / 8; g.fly.style.width = g.fly.style.height = l + 'px';
      document.body.appendChild(g.fly); g.pc.style.visibility = 'hidden';
    }
    g.fly.style.left = ev.clientX + 'px'; g.fly.style.top = ev.clientY + 'px';
    const alvo = casaEl(casaEm(ev)), antes = t.querySelector('.sobre');
    if (antes !== alvo){ antes?.classList.remove('sobre'); alvo?.classList.add('sobre'); }
  });
  t.addEventListener('pointerup', ev => {
    if (!g || ev.pointerId !== g.id) return;
    const {sq, minha, jaSel} = g, arrastou = !!g.fly, para = casaEm(ev);
    fim();
    if (arrastou){
      const mv = para && jogo.moves({square: sq, verbose: true}).find(m => m.to === para);
      if (mv) tentar(sq, para, mv, true);  // senão a peça volta para a casa e continua escolhida
    } else if (para === sq){
      if (minha){ if (jaSel) sel = null; marcar(); }
      else {
        const mv = sel && jogo.moves({square: sel, verbose: true}).find(m => m.to === sq);
        if (mv) tentar(sel, sq, mv); else { sel = null; marcar(); }
      }
    }
  });
  t.addEventListener('pointercancel', fim);
}

/* ---------- Animação ---------- */
const semMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = ms => new Promise(r => setTimeout(r, ms));
const casaEl = sq => $('tab').querySelector(`[data-sq="${sq}"]`);

function deslizar(de, para, ms){
  const a = casaEl(de), b = casaEl(para), pc = a && a.querySelector('.pc');
  if (!pc || semMov) return Promise.resolve();
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), rt = $('tab').getBoundingClientRect();
  const fly = pc.cloneNode(true);
  fly.className = 'pc fly';
  Object.assign(fly.style, {left:(ra.left-rt.left)+'px', top:(ra.top-rt.top)+'px', width:ra.width+'px', height:ra.height+'px'});
  $('tab').appendChild(fly);
  pc.style.visibility = 'hidden';
  const alvo = b.querySelector('.pc');
  return new Promise(res => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fly.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.3,1)`;
      fly.style.transform = `translate(${rb.left-ra.left}px, ${rb.top-ra.top}px)`;
      if (alvo){ alvo.style.transition = `opacity ${ms}ms, transform ${ms}ms`; alvo.style.opacity = '0'; alvo.style.transform = 'scale(.5)'; }
    }));
    setTimeout(res, ms + 30);
  });
}

// Anima um lance (objeto do chess.js ou SAN), aplica no jogo e redesenha.
async function animarLance(mv, marcas, ms = 220, solto = false){
  const m = typeof mv === 'string' ? jogo.moves({verbose: true}).find(x => x.san.replace(/[+#]/g,'') === mv.replace(/[+#!?]/g,'')) : mv;
  if (!m) return null;
  const voos = solto ? [] : [deslizar(m.from, m.to, ms)];
  if (!solto && (m.flags.includes('k') || m.flags.includes('q'))){
    const r = m.color === 'w' ? '1' : '8';
    voos.push(m.flags.includes('k') ? deslizar('h'+r, 'f'+r, ms) : deslizar('a'+r, 'd'+r, ms));
  }
  if (!solto && m.flags.includes('e')){ const cap = casaEl(m.to[0] + m.from[1])?.querySelector('.pc'); if (cap) { cap.style.transition = `opacity ${ms}ms`; cap.style.opacity = '0'; } }
  await Promise.all(voos);
  jogo.move({from: m.from, to: m.to, promotion: 'q'});
  desenhar(marcas || {[m.from]:'from', [m.to]:'from'});
  som(somDoLance(m));
  return m;
}

function lancesDaLinha(linha){
  return (linha || '').split(/\s+/).filter(t => t && !/^\d+\.+$/.test(t)).map(t => t.replace(/^\d+\.+/, '')).filter(Boolean);
}

let tocando = false;
async function tocarContinuacao(){
  if (tocando) return;
  tocando = true;
  jogo = new Chess(atual.fen); desenhar();
  await espera(350);
  const lances = lancesDaLinha(atual.linha);
  for (let i = 0; i < lances.length && !abParar; i++){
    const m = await animarLance(lances[i], null, 420);
    if (!m) break;
    $('pz-passo').textContent = `${i+1}/${lances.length}: ${m.san}`;
    await espera(650);
  }
  tocando = false;
}

function botaoContinuacao(){
  const tem = lancesDaLinha(atual.linha).length;
  return `<div class="row" style="margin-top:8px">${tem ? '<button id="b-cont" class="grow">▶ Continuação</button>' : ''}<button id="b-ese" class="grow">E se?</button></div><p class="muted" id="pz-passo"></p>`;
}

async function tentar(de, para, mv, solto = false){
  if (se) return seTentar(mv, solto);
  if (abLigada) return abTentar(de, para, mv, solto);
  if (relamp) return relTentar(de, para, mv, solto);
  if (varrendo){ marcarAchado(mv); return; }
  const uci = de + para + (mv.promotion ? 'q' : '');
  const ok = atual.aceitos.some(a => a.slice(0,4) === uci.slice(0,4));
  sel = null; marcar();
  if (ok){
    resolvido = true; tocando = true;
    registrar(tentativas === 0);
    await animarLance(mv, {[de]:'from', [para]:'good'}, 220, solto);
    som('certo', .12); tocando = false; botoes();
    fb('ok', `${tentativas === 0 ? 'Isso!' : 'Agora sim.'} ${atual.melhor} era o lance. Na partida: ${atual.explicacao}`, true);
  } else {
    tentativas++;
    tocando = true;
    await animarLance(mv, {[de]:'bad', [para]:'bad'}, 220, solto);
    som('erro', .12);
    await espera(500);
    jogo.undo(); desenhar({[de]:'bad', [para]:'bad'});
    tocando = false;
    if (tentativas >= 2){ verSolucao(); }
    else fb('bad', 'Não é esse. Tente mais uma vez (ou toque em Dica).');
  }
}

async function verSolucao(){
  if (!atual || resolvido || tocando) return;
  resolvido = true; tocando = true; sel = null; marcar();
  registrar(false);
  const u = atual.aceitos[0];
  const mv = jogo.moves({verbose: true}).find(m => m.from === u.slice(0,2) && m.to === u.slice(2,4));
  if (mv) await animarLance(mv, {[u.slice(0,2)]:'from', [u.slice(2,4)]:'good'}, 450);
  tocando = false; botoes();
  fb('bad', `Solução: ${atual.melhor}. Na partida você jogou ${atual.jogado}. ${atual.explicacao} Este problema volta amanhã.`, true);
}

function registrar(acertou){
  const p = prog[atual.id] || {caixa: 0, acertos: 0, erros: 0, inicio: hoje()};
  // Repetir antes da hora e acertar não adianta a revisão.
  const adiantado = acertou && p.prox > hoje();
  if (acertou){ if (!adiantado) p.caixa = Math.min(p.caixa + 1, INTERVALOS.length - 1); p.acertos++; }
  else { p.caixa = 1; p.erros++; }
  if (!adiantado) p.prox = somaDias(INTERVALOS[p.caixa]);
  if (revisao && !abLigada){ revisao.feitos.push(atual.id); if (acertou) revisao.certos.push(atual.id); }
  p.t = Date.now();
  if (!(p.d || []).includes(hoje())) p.d = [...(p.d || []), hoje()].slice(-12);  // dias em que foi respondido
  prog[atual.id] = p; salvarProg(); agendarSync();
  pulados.delete(atual.id); mostrarDia();
}

// Chegou progresso de outro aparelho: atualiza a fila sem atrapalhar um problema em andamento.
function progressoRecebido(){
  cobrarAberturas();
  if (relamp || se?.pz) return;
  if (abLigada){ if (!ab) abLista(); return; }
  const f = fila(), parado = !atual || (!resolvido && !tentativas && !sel && !achados.size);
  if (parado && !tocando && f[0] !== atual) proximo();
  else mostrarDia();
}

function ligarBotoesFb(){
  const b = $('b-cont'), e = $('b-ese');
  if (b) b.onclick = tocarContinuacao;
  if (e) e.onclick = seAbrirProblema;
}
function fb(tipo, txt, cont){
  const link = atual?.link ? ` <a href="${atual.link}" target="_blank" rel="noopener">Ver partida</a>` : '';
  $('pz-fb').innerHTML = txt ? `<div class="fb ${tipo}">${esc(txt)}${tipo && atual ? link : ''}</div>${cont ? botaoContinuacao() : ''}` : '';
  ligarBotoesFb();
  if (txt) $('pz-fb').scrollIntoView({block: 'nearest', behavior: semMov ? 'auto' : 'smooth'});
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function exportar(){
  const blob = new Blob([JSON.stringify(prog)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'progresso-xadrez.json'; a.click();
}
function importar(ev){
  const f = ev.target.files[0]; if (!f) return;
  f.text().then(t => { try { const novo = JSON.parse(t); mesclar(prog, novo); salvarProg(); agendarSync(); proximo(); alert('Progresso importado.'); } catch(e){ alert('Arquivo inválido.'); } });
}

/* ---------- Evolução ---------- */
const graficos = [];
function montarEvolucao(){
  const r = D.resumo, n = Math.max(r.total_partidas, 1);
  const pp = c => (r.raio_x.find(x => x.categoria === c)?.por_partida ?? 0).toFixed(1);
  $('metricas').innerHTML = [
    [r.total_partidas, 'partidas analisadas'],
    [`${r.vitorias}V ${r.derrotas}D`, `${Math.round(100*r.vitorias/n)}% de vitórias`],
    [pp('captura_perdida'), 'capturas suas perdidas por partida'],
    [pp('ameaca_perdida'), 'ameaças dele perdidas por partida'],
  ].map(([v,l]) => `<div class="metric"><b>${v}</b><span>${l}</span></div>`).join('');
  const max = Math.max(...r.raio_x.map(x => x.por_partida), 1);
  $('raiox').innerHTML = r.raio_x.map(x => `<div class="row"><span class="grow" style="font-size:14px">${x.nome}</span><span class="muted">${x.por_partida.toFixed(1)}</span></div><div class="bar"><i style="width:${100*x.por_partida/max}%;background:${CORES[x.categoria]}"></i></div>`).join('')
    + `<p class="muted" style="margin:4px 0 0">Sem roque até o lance 12: ${r.sem_roque} de ${r.total_partidas} · Derrotas por tempo: ${r.por_tempo}</p>`;
  $('card-rep').classList.toggle('hidden', !r.aberturas_repetidas.length);
  $('rep').innerHTML = r.aberturas_repetidas.map(x => `<div class="g">Lance ${x.lance}: você jogou <b>${esc(x.jogado)}</b> (${x.vezes}x). O certo é <b>${esc(x.melhor)}</b>.</div>`).join('');
  if (typeof Chart === 'undefined') return;
  const ev = r.evolucao, lab = ev.map(e => e.semana.slice(5).split('-').reverse().join('/'));
  const serie = c => ev.map(e => +(e[c] / Math.max(e.partidas,1)).toFixed(2));
  const cor = getComputedStyle(document.body).color;
  Chart.defaults.color = cor; Chart.defaults.font.size = 11;
  graficos[graficos.length] = new Chart($('c-evo'), {type:'line', data:{labels:lab, datasets:[
    {label:'Capturas suas perdidas', data:serie('captura_perdida'), borderColor:CORES.captura_perdida, backgroundColor:CORES.captura_perdida, tension:.3},
    {label:'Ameaças dele perdidas', data:serie('ameaca_perdida'), borderColor:CORES.ameaca_perdida, backgroundColor:CORES.ameaca_perdida, tension:.3},
    {label:'Mates (a favor/contra)', data:ev.map(e => +((e.mate_perdido+e.mate_sofrido)/Math.max(e.partidas,1)).toFixed(2)), borderColor:CORES.mate_perdido, backgroundColor:CORES.mate_perdido, tension:.3}
  ]}, options:{plugins:{legend:{position:'bottom', labels:{boxWidth:10}}}, scales:{y:{beginAtZero:true}}}});
  graficos[graficos.length] = new Chart($('c-rat'), {type:'line', data:{labels:r.rating.map(x => x.data.slice(5).split('-').reverse().join('/')),
    datasets:[{label:'Rating', data:r.rating.map(x => x.rating), borderColor:'#5b8c3e', backgroundColor:'#5b8c3e', tension:.25, pointRadius:2}]},
    options:{plugins:{legend:{display:false}}}});
}

/* ---------- Partidas ---------- */
function montarPartidas(){
  const NOME = D.resumo.categorias;
  $('lista').innerHTML = D.partidas.map(p => `
    <div class="g">
      <div class="row"><span class="res ${p.resultado}">${p.resultado}</span><b class="grow" style="font-weight:500">vs ${esc(p.adversario)}</b><span class="muted">${p.data.slice(5).split('-').reverse().join('/')}</span></div>
      <div class="muted">${p.cor} · ${p.lances} lances · ${p.erros.length} erros${p.rocou_ate_12 ? '' : ' · sem roque'}${p.link ? ` · <a href="${p.link}" target="_blank" rel="noopener">abrir</a>` : ''}</div>
      ${(a => a ? `<p class="ab-aviso">${a.html}</p>` : '')(avisoAbertura(p))}
      ${p.erros.filter(e => e.grave).slice(0,3).map(e => `<div style="font-size:13px;margin-top:6px"><span style="color:${CORES[e.categoria]}">●</span> Lance ${e.lance} (${NOME[e.categoria]}): ${esc(e.explicacao)}</div>`).join('')}
      ${momentos(p).length ? `<button class="rever" data-rever="${p.id}">Rever no tabuleiro</button>` : ''}
    </div>`).join('');
  $('lista').querySelectorAll('[data-rever]').forEach(b => b.onclick = () => reverPartida(b.dataset.rever));
  ligarLinhas($('lista'));
}

init().catch(e => { $('sub').textContent = 'Erro ao carregar os dados. Rode: python -m treinador atualizar'; console.error(e); });
