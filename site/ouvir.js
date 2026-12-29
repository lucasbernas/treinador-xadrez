/* Áudios para ouvir com a tela apagada: aulas, regras, resumo da última partida e podcasts. */
const CHAVE_OUVIR = 'treinador-ouvir-v1', CACHE_AUDIO = 'audios-treinador', CHAVE_VOZ = 'treinador-voz-v1';
const PODCASTS = [
  ['Xadrez', 'SciCast 437 · 2h25 · história e ciência do jogo', 'https://podcasts.apple.com/br/podcast/xadrez-scicast-437/id732167740?i=1000526801617', 'SciCast 437 Xadrez'],
  ['Xadrez 2', 'SciCast 447 · 2h04 · Mequinho e a geopolítica do xadrez', 'https://podcasts.apple.com/br/podcast/xadrez-2-scicast-447/id732167740?i=1000533263457', 'SciCast 447 Xadrez 2'],
  ['A vida de Mequinho', 'Ilustríssima Conversa · 50 min · com o biógrafo Uirá Machado', 'https://podcasts.apple.com/br/podcast/uir%C3%A1-machado-obsess%C3%A3o-por-xadrez-e-fervor-religioso/id1371163424?i=1000755249050', 'Ilustríssima Conversa Mequinho'],
  ['GM Krikor: como treinar a mente', 'Lutz Podcast 354 · 1h22', 'https://podcasts.apple.com/br/podcast/grande-mestre-de-xadrez-explica-como-treinar-a/id1584694745?i=1000714678212', 'Lutz Podcast Krikor'],
  ['GM Krikor e Raffael Chess', 'Flow 439 · 2h18', 'https://podcasts.apple.com/br/podcast/krikor-e-raffael-chess-flow-podcast-439/id1466327128?i=1000532229496', 'Flow Podcast 439 Krikor'],
  ['GM Krikor no Xadrez Piraí', 'Xadrez Piraí · 1h20', 'https://podcasts.apple.com/br/podcast/xadrez-pira%C3%AD-gm-krikor-sevag-mekhitarian/id1515993766?i=1000479831776', 'Xadrez Piraí Krikor'],
  ['Conversa com Mequinho', 'Consultório Eleitoral · 34 min', 'https://podcasts.apple.com/br/podcast/t6e7-conversa-com-a-lenda-do-xadrez-no-brasil-o/id1500780470?i=1000539171000', 'Mequinho Consultório Eleitoral']
];
let ouvindo = -1, ouvirPos = {}, ouvirSalvo = 0, somAudio = null, guardados = new Set();
let voz = 'thalita', audioTodos = [];  // audioTodos: a lista como veio, com todas as vozes; D.audio: só a voz escolhida
try { if (localStorage.getItem(CHAVE_VOZ) === 'antonio') voz = 'antonio'; } catch(e){}
try { ouvirPos = JSON.parse(localStorage.getItem(CHAVE_OUVIR)) || {}; } catch(e){}

const minutos = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const pelaVoz = v => audioTodos.map(a => ({...a, ...a.vozes?.[v]}));  // sem essa voz, vale a que houver
const caminho = arq => new URL(arq, location.href).pathname;

function trocarVoz(v){
  if (v === voz) return;
  const antes = D.audio[ouvindo], tocava = ouvindo >= 0 && !somAudio.paused, parte = antes ? somAudio.currentTime / antes.seg : 0;
  ouvirSalvar(); voz = v; D.audio = pelaVoz(v);
  try { localStorage.setItem(CHAVE_VOZ, v); } catch(e){}
  $('ouv-erro').textContent = '';
  montarLista();
  // Continua do mesmo ponto: as vozes têm ritmos diferentes, então vale a proporção.
  if (antes){
    const i = ouvindo, a = D.audio[i], t = Math.floor(parte * a.seg);
    if (t > 5 && t < a.seg - 5) ouvirPos[a.arq] = t; else delete ouvirPos[a.arq];
    ouvindo = -1;
    if (tocava) ouvirTocar(i); else { somAudio.removeAttribute('src'); somAudio.load(); ouvirEstado(); }
  }
  verGuardados();
}

function ouvirSalvar(){
  if (ouvindo < 0) return;
  const a = D.audio[ouvindo], t = somAudio.currentTime;
  // Guarda pelo arquivo: um resumo novo começa do início. Fica só o que ainda existe.
  ouvirPos = Object.fromEntries(Object.entries(ouvirPos).filter(([k]) => audioTodos.some(x => x.arq === k || Object.values(x.vozes || {}).some(y => y.arq === k))));
  if (t > 5 && t < a.seg - 5) ouvirPos[a.arq] = Math.floor(t); else delete ouvirPos[a.arq];
  try { localStorage.setItem(CHAVE_OUVIR, JSON.stringify(ouvirPos)); } catch(e){}
}

function ouvirTocar(i){
  const a = D.audio[i]; if (!a) return;
  ouvirSalvar(); ouvindo = i;
  // Sem internet, se só a outra voz está guardada, toca a outra.
  if (!navigator.onLine && !guardados.has(caminho(a.arq))){
    const outra = Object.values(a.vozes || {}).find(x => guardados.has(caminho(x.arq)));
    if (outra) Object.assign(a, outra);
  }
  somAudio.src = a.arq;
  const de = ouvirPos[a.arq];
  if (de) somAudio.addEventListener('loadedmetadata', () => { somAudio.currentTime = de; }, {once: true});
  $('ouv-erro').textContent = '';
  somAudio.play().catch(e => { if (e.name === 'NotSupportedError') ouvirErro(); });
  if ('mediaSession' in navigator)
    navigator.mediaSession.metadata = new MediaMetadata({title: a.titulo, artist: 'Treinador de xadrez', artwork: [{src: 'icon-192.png', sizes: '192x192', type: 'image/png'}]});
  ouvirEstado();
}
const ouvirAlternar = i => i !== ouvindo ? ouvirTocar(i) : somAudio.paused ? somAudio.play().catch(ouvirErro) : somAudio.pause();
function ouvirErro(){ $('ouv-erro').textContent = 'Não consegui tocar. Confira a internet ou guarde os áudios neste aparelho antes de sair.'; }

function ouvirEstado(){
  const tocandoAgora = ouvindo >= 0 && !somAudio.paused;
  $('ouv-player').classList.toggle('hidden', ouvindo < 0);
  if (ouvindo >= 0) $('ouv-nome').textContent = D.audio[ouvindo].titulo;
  document.querySelectorAll('[data-ouvir]').forEach(b => {
    const i = +b.dataset.ouvir, on = i === ouvindo && tocandoAgora;
    b.classList.toggle('on', i === ouvindo);
    b.querySelector('path').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z');
    b.setAttribute('aria-label', (on ? 'Pausar ' : 'Tocar ') + D.audio[i].titulo);
  });
}

async function verGuardados(){
  guardados = new Set();
  if ('caches' in window) try {
    const c = await caches.open(CACHE_AUDIO);
    for (const r of await c.keys()) guardados.add(new URL(r.url).pathname);
  } catch(e){}
  const falta = D.audio.filter(a => !guardados.has(caminho(a.arq)));
  const mb = Math.max(1, Math.round(falta.reduce((s, a) => s + a.seg * 6000, 0) / 1e6));
  $('ouv-guardar').textContent = falta.length ? `Guardar neste aparelho (${mb} MB)` : 'Guardados neste aparelho';
  $('ouv-guardar').disabled = !falta.length || !('caches' in window);
  return falta;
}

async function guardarAudios(){
  const b = $('ouv-guardar'); b.disabled = true;
  try {
    const falta = await verGuardados(), c = await caches.open(CACHE_AUDIO); b.disabled = true;
    for (const [i, a] of falta.entries()){
      b.textContent = `Guardando ${i + 1} de ${falta.length}…`;
      await c.add(new Request(a.arq, {cache: 'reload'}));
    }
    // A lista vai junto: sem ela, os áudios guardados não apareceriam sem internet.
    await c.put('data/audio.json', new Response(JSON.stringify(audioTodos), {headers: {'Content-Type': 'application/json'}}));
    // Só depois de baixar tudo, apaga os que saíram da lista (o resumo de ontem).
    const vale = new Set(['data/audio.json', ...D.audio.map(a => a.arq)].map(u => new URL(u, location.href).href));
    for (const r of await c.keys()) if (!vale.has(r.url)) await c.delete(r);
    $('ouv-erro').textContent = '';
  } catch(e){ $('ouv-erro').textContent = 'Não deu para guardar tudo. Tente de novo com internet.'; }
  verGuardados();
}

function montarLista(){
  document.querySelectorAll('#ouv-voz button').forEach(b => { const on = b.dataset.voz === voz; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('ouv-lista').innerHTML = D.audio.map((a, i) => `<button class="ab-linha" data-ouvir="${i}"><svg class="ic" viewBox="0 0 24 24"><path/></svg>
    <span class="grow"><b>${esc(a.titulo)}</b><span class="muted">${esc(a.sub)}${a.vozes && !a.vozes[voz] ? ' · hoje só na outra voz' : ''}</span></span><span class="ab-est">${minutos(a.seg)}</span></button>`).join('')
    || '<p class="muted">Os áudios ainda não chegaram. Abra o app de novo com internet.</p>';
  document.querySelectorAll('[data-ouvir]').forEach(b => b.onclick = () => ouvirAlternar(+b.dataset.ouvir));
  ouvirEstado();
}

function montarOuvir(){
  audioTodos = Array.isArray(D.audio) ? D.audio : [];
  D.audio = pelaVoz(voz);
  somAudio = $('ouv-audio');
  $('ouv-voz').classList.toggle('hidden', !audioTodos.some(a => a.vozes));
  montarLista();
  document.querySelectorAll('#ouv-voz button').forEach(b => b.onclick = () => trocarVoz(b.dataset.voz));
  $('ouv-pod').innerHTML = PODCASTS.map(([nome, sub, link, busca]) => `<div class="desvio"><span class="grow"><b>${esc(nome)}</b><span class="muted pod">${esc(sub)}</span></span>
    <a class="pod-l" href="https://open.spotify.com/search/${encodeURIComponent(busca)}" target="_blank" rel="noopener" aria-label="Procurar ${esc(nome)} no Spotify">Spotify</a><a class="pod-l" href="${link}" target="_blank" rel="noopener" aria-label="${esc(nome)} no Apple Podcasts">Apple</a></div>`).join('');
  $('ouv-tudo').onclick = () => ouvirTocar(0);
  $('ouv-tudo').disabled = !D.audio.length;
  $('ouv-guardar').onclick = guardarAudios;
  somAudio.onplay = somAudio.onpause = () => { ouvirSalvar(); ouvirEstado(); };
  somAudio.ontimeupdate = () => { if (Date.now() - ouvirSalvo > 5000){ ouvirSalvo = Date.now(); ouvirSalvar(); } };
  somAudio.onended = () => { if (D.audio[ouvindo + 1]) ouvirTocar(ouvindo + 1); else ouvirEstado(); };
  somAudio.onerror = () => { if (ouvindo >= 0) ouvirErro(); };
  addEventListener('pagehide', ouvirSalvar);
  if ('mediaSession' in navigator){
    const m = navigator.mediaSession, liga = (acao, f) => { try { m.setActionHandler(acao, f); } catch(e){} };
    const pula = s => { somAudio.currentTime = Math.max(0, Math.min((somAudio.duration || 0) - 1, somAudio.currentTime + s)); };
    liga('play', () => somAudio.play()); liga('pause', () => somAudio.pause());
    liga('nexttrack', () => ouvirTocar(ouvindo + 1)); liga('previoustrack', () => ouvirTocar(Math.max(0, ouvindo - 1)));
    liga('seekbackward', () => pula(-15)); liga('seekforward', () => pula(15));
  }
  // Quem já guardou os áudios recebe sozinho o que chegou de novo (o resumo do dia). A voz inteira, só se pedir: são uns 10 MB.
  verGuardados().then(falta => { if (falta.length && falta.length <= 2 && guardados.size && navigator.onLine) guardarAudios(); });
}
