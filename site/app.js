const GL = {k:'\u265A',q:'\u265B',r:'\u265C',b:'\u265D',n:'\u265E',p:'\u265F'};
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

let D = {resumo:null, problemas:[], partidas:[]};
let prog = {};
let filtro = 'todos';
let atual = null, jogo = null, sel = null, tentativas = 0, resolvido = false, virado = false;

const $ = id => document.getElementById(id);
const hoje = () => new Date().toISOString().slice(0,10);
const somaDias = n => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };

function carregarProg(){ try { prog = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch(e){ prog = {}; } }
function salvarProg(){ try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch(e){} }

async function init(){
  carregarProg();
  const ld = n => fetch('data/'+n+'.json', {cache:'no-cache'}).then(r => r.json());
  [D.resumo, D.problemas, D.partidas] = await Promise.all([ld('resumo'), ld('problemas'), ld('partidas')]);
  $('sub').textContent = `${D.resumo.usuario} · ${D.resumo.total_partidas} partidas · atualizado ${D.resumo.atualizado}`;
  montarFiltros(); proximo(); montarEvolucao(); montarPartidas();
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => aba(b.dataset.tab));
  $('b-prox').onclick = proximo; $('b-ver').onclick = verSolucao;
  $('b-dica').onclick = () => fb('', DICAS[atual?.categoria] || '');
  $('b-exp').onclick = exportar; $('b-imp').onclick = () => $('f-imp').click(); $('f-imp').onchange = importar;
  iniciarSync();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
}

function aba(t){
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  ['treinar','evolucao','partidas'].forEach(s => $(s).classList.toggle('hidden', s !== t));
}

/* ---------- Treino com repetição espaçada ---------- */
function montarFiltros(){
  const cats = [['todos','Todos']].concat(Object.entries(D.resumo.categorias).filter(([c]) => D.problemas.some(p => p.categoria === c)));
  $('filtros').innerHTML = '';
  cats.forEach(([c, nome]) => {
    const b = document.createElement('button'); b.textContent = nome; b.className = c === filtro ? 'on' : '';
    b.onclick = () => { filtro = c; montarFiltros(); proximo(); };
    $('filtros').appendChild(b);
  });
}

function fila(){
  const h = hoje();
  const doFiltro = D.problemas.filter(p => filtro === 'todos' || p.categoria === filtro);
  const revisar = doFiltro.filter(p => prog[p.id] && prog[p.id].prox <= h)
    .sort((a,b) => prog[a.id].caixa - prog[b.id].caixa);
  const vistosHoje = Object.values(prog).filter(x => x.inicio === h).length;
  const novos = doFiltro.filter(p => !prog[p.id]).slice(0, Math.max(0, NOVOS_POR_DIA - vistosHoje));
  return revisar.concat(novos);
}

function proximo(){
  if (tocando) return;
  const f = fila();
  $('pz-fila').textContent = f.length ? `${f.length} para hoje` : '';
  if (!f.length){
    atual = null; $('tab').innerHTML = ''; $('pz-cat').textContent = '';
    $('pz-titulo').textContent = 'Tudo em dia por hoje. Volte amanhã!';
    fb('ok', 'Você já revisou todos os problemas pendentes desta categoria.'); return;
  }
  atual = f[0]; jogo = new Chess(atual.fen); sel = null; tentativas = 0; resolvido = false;
  virado = jogo.turn() === 'b';
  $('pz-cat').textContent = D.resumo.categorias[atual.categoria];
  $('pz-cat').style.color = CORES[atual.categoria];
  $('pz-titulo').textContent = `Você joga de ${virado ? 'pretas' : 'brancas'}. Ache o melhor lance.`;
  $('pz-fb').innerHTML = '';
  desenhar();
}

function desenhar(marcas = {}){
  const t = $('tab'); t.innerHTML = '';
  const files = 'abcdefgh';
  const legais = sel ? jogo.moves({square: sel, verbose: true}).map(m => m.to) : [];
  for (let i = 0; i < 64; i++){
    const r = virado ? Math.floor(i/8) + 1 : 8 - Math.floor(i/8);
    const f = virado ? 7 - (i % 8) : i % 8;
    const sq = files[f] + r;
    const d = document.createElement('div');
    d.className = 'sq ' + ((f + r) % 2 === 1 ? 'l' : 'd');
    d.dataset.sq = sq;
    if (sq === sel) d.classList.add('sel');
    if (legais.includes(sq)) d.classList.add('dot');
    if (marcas[sq]) d.classList.add(marcas[sq]);
    const p = jogo.get(sq);
    if (p) d.innerHTML = `<span class="pc ${p.color}">${GL[p.type]}</span>`;
    if (i % 8 === 0) d.innerHTML += `<span class="ro">${r}</span>`;
    if (i >= 56) d.innerHTML += `<span class="co">${files[f]}</span>`;
    d.onclick = () => clicar(sq);
    t.appendChild(d);
  }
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
  fly.className = pc.className + ' fly';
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
async function animarLance(mv, marcas, ms = 320){
  const m = typeof mv === 'string' ? jogo.moves({verbose: true}).find(x => x.san.replace(/[+#]/g,'') === mv.replace(/[+#!?]/g,'')) : mv;
  if (!m) return null;
  const voos = [deslizar(m.from, m.to, ms)];
  if (m.flags.includes('k') || m.flags.includes('q')){
    const r = m.color === 'w' ? '1' : '8';
    voos.push(m.flags.includes('k') ? deslizar('h'+r, 'f'+r, ms) : deslizar('a'+r, 'd'+r, ms));
  }
  if (m.flags.includes('e')){ const cap = casaEl(m.to[0] + m.from[1])?.querySelector('.pc'); if (cap) { cap.style.transition = `opacity ${ms}ms`; cap.style.opacity = '0'; } }
  await Promise.all(voos);
  jogo.move({from: m.from, to: m.to, promotion: 'q'});
  desenhar(marcas || {[m.from]:'from', [m.to]:'from'});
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
  for (let i = 0; i < lances.length; i++){
    const m = await animarLance(lances[i], null, 420);
    if (!m) break;
    $('pz-passo').textContent = `${i+1}/${lances.length}: ${m.san}`;
    await espera(650);
  }
  tocando = false;
}

function botaoContinuacao(){
  if (!lancesDaLinha(atual.linha).length) return '';
  return `<div class="row" style="margin-top:8px"><button id="b-cont" class="grow">▶ Ver a continuação</button><span class="muted" id="pz-passo"></span></div>`;
}

function clicar(sq){
  if (!atual || resolvido || tocando) return;
  const p = jogo.get(sq);
  if (sel && sel !== sq){
    const mv = jogo.moves({square: sel, verbose: true}).find(m => m.to === sq);
    if (mv){ tentar(sel, sq, mv); return; }
  }
  sel = (p && p.color === jogo.turn()) ? (sel === sq ? null : sq) : null;
  desenhar();
}

async function tentar(de, para, mv){
  const uci = de + para + (mv.promotion ? 'q' : '');
  const ok = atual.aceitos.some(a => a.slice(0,4) === uci.slice(0,4));
  sel = null;
  desenhar();
  if (ok){
    resolvido = true;
    registrar(tentativas === 0);
    await animarLance(mv, {[de]:'from', [para]:'good'});
    fb('ok', `${tentativas === 0 ? 'Isso!' : 'Agora sim.'} ${atual.melhor} era o lance. Na partida: ${atual.explicacao}`, true);
  } else {
    tentativas++;
    tocando = true;
    await animarLance(mv, {[de]:'bad', [para]:'bad'});
    await espera(450);
    jogo.undo(); desenhar({[de]:'bad', [para]:'bad'});
    tocando = false;
    if (tentativas >= 2){ verSolucao(); }
    else fb('bad', 'Não é esse. Tente mais uma vez (ou toque em Dica).');
  }
}

async function verSolucao(){
  if (!atual || resolvido || tocando) return;
  resolvido = true;
  registrar(false);
  const u = atual.aceitos[0];
  const mv = jogo.moves({verbose: true}).find(m => m.from === u.slice(0,2) && m.to === u.slice(2,4));
  if (mv) await animarLance(mv, {[u.slice(0,2)]:'from', [u.slice(2,4)]:'good'}, 450);
  fb('bad', `Solução: ${atual.melhor}. Na partida você jogou ${atual.jogado}. ${atual.explicacao} Este problema volta amanhã.`, true);
}

function registrar(acertou){
  const p = prog[atual.id] || {caixa: 0, acertos: 0, erros: 0, inicio: hoje()};
  if (acertou){ p.caixa = Math.min(p.caixa + 1, INTERVALOS.length - 1); p.acertos++; }
  else { p.caixa = 1; p.erros++; }
  p.prox = somaDias(INTERVALOS[p.caixa]);
  p.t = Date.now();
  prog[atual.id] = p; salvarProg(); agendarSync();
  $('pz-fila').textContent = `${Math.max(fila().length, 0)} para hoje`;
}

// Chegou progresso de outro aparelho: atualiza a fila sem atrapalhar um problema em andamento.
function progressoRecebido(){
  const f = fila(), parado = !atual || (!resolvido && !tentativas && !sel);
  if (parado && !tocando && f[0] !== atual) proximo();
  else if (atual) $('pz-fila').textContent = `${f.length} para hoje`;
}

function fb(tipo, txt, cont){
  const link = atual?.link ? ` <a href="${atual.link}" target="_blank" rel="noopener">Ver partida</a>` : '';
  $('pz-fb').innerHTML = txt ? `<div class="fb ${tipo}">${esc(txt)}${tipo && atual ? link : ''}</div>${cont ? botaoContinuacao() : ''}` : '';
  const b = $('b-cont'); if (b) b.onclick = tocarContinuacao;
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
  new Chart($('c-evo'), {type:'line', data:{labels:lab, datasets:[
    {label:'Capturas suas perdidas', data:serie('captura_perdida'), borderColor:CORES.captura_perdida, backgroundColor:CORES.captura_perdida, tension:.3},
    {label:'Ameaças dele perdidas', data:serie('ameaca_perdida'), borderColor:CORES.ameaca_perdida, backgroundColor:CORES.ameaca_perdida, tension:.3},
    {label:'Mates (a favor/contra)', data:ev.map(e => +((e.mate_perdido+e.mate_sofrido)/Math.max(e.partidas,1)).toFixed(2)), borderColor:CORES.mate_perdido, backgroundColor:CORES.mate_perdido, tension:.3}
  ]}, options:{plugins:{legend:{position:'bottom', labels:{boxWidth:10}}}, scales:{y:{beginAtZero:true}}}});
  new Chart($('c-rat'), {type:'line', data:{labels:r.rating.map(x => x.data.slice(5).split('-').reverse().join('/')),
    datasets:[{label:'Rating', data:r.rating.map(x => x.rating), borderColor:'#185FA5', backgroundColor:'#185FA5', tension:.25, pointRadius:2}]},
    options:{plugins:{legend:{display:false}}}});
}

/* ---------- Partidas ---------- */
function montarPartidas(){
  const NOME = D.resumo.categorias;
  $('lista').innerHTML = D.partidas.map(p => `
    <div class="g">
      <div class="row"><span class="res ${p.resultado}">${p.resultado}</span><b class="grow" style="font-weight:500">vs ${esc(p.adversario)}</b><span class="muted">${p.data.slice(5).split('-').reverse().join('/')}</span></div>
      <div class="muted">${p.cor} · ${p.lances} lances · ${p.erros.length} erros${p.rocou_ate_12 ? '' : ' · sem roque'}${p.link ? ` · <a href="${p.link}" target="_blank" rel="noopener">abrir</a>` : ''}</div>
      ${p.erros.filter(e => e.grave).slice(0,3).map(e => `<div style="font-size:13px;margin-top:6px"><span style="color:${CORES[e.categoria]}">●</span> Lance ${e.lance} (${NOME[e.categoria]}): ${esc(e.explicacao)}</div>`).join('')}
    </div>`).join('');
}

init().catch(e => { $('sub').textContent = 'Erro ao carregar os dados. Rode: python -m treinador atualizar'; console.error(e); });
