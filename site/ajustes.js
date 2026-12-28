/* Preferências do aparelho (tabuleiro e som) e os efeitos sonoros. */
const AJ_CHAVE = 'treinador-ajustes-v1';
const TABULEIROS = {
  verde:    ['Verde',    '#ebecd0', '#739552'],
  madeira:  ['Madeira',  '#f0d9b5', '#b58863'],
  nogueira: ['Nogueira', '#e3c9a1', '#8a5a3c'],
  azul:     ['Azul',     '#e4ebf0', '#6f94b3'],
  grafite:  ['Grafite',  '#d5d6d3', '#7b8084'],
  roxo:     ['Roxo',     '#ece5f3', '#8d78b3']
};
let ajustes = {tabuleiro: 'verde', som: true};
try { Object.assign(ajustes, JSON.parse(localStorage.getItem(AJ_CHAVE)) || {}); } catch(e){}
if (!TABULEIROS[ajustes.tabuleiro]) ajustes.tabuleiro = 'verde';
const salvarAjustes = () => { try { localStorage.setItem(AJ_CHAVE, JSON.stringify(ajustes)); } catch(e){} };

function aplicarTabuleiro(){
  const [, claro, escuro] = TABULEIROS[ajustes.tabuleiro];
  document.documentElement.style.setProperty('--lt', claro);
  document.documentElement.style.setProperty('--dk', escuro);
}

function iniciarAjustes(){
  const caixa = document.getElementById('temas');
  for (const [id, [nome, claro, escuro]] of Object.entries(TABULEIROS)){
    const l = document.createElement('label');
    l.className = 'tema';
    l.innerHTML = `<input type="radio" name="tabuleiro" value="${id}"><span class="mini" style="--a:${claro};--b:${escuro}">${peca('wn')}${peca('bn')}</span>${nome}`;
    const i = l.querySelector('input'); i.checked = id === ajustes.tabuleiro;
    i.onchange = () => { ajustes.tabuleiro = id; salvarAjustes(); aplicarTabuleiro(); };
    caixa.appendChild(l);
  }
  const s = document.getElementById('aj-som');
  s.checked = ajustes.som;
  s.onchange = () => { ajustes.som = s.checked; salvarAjustes(); som('lance'); };
  const d = document.getElementById('ajustes');
  document.getElementById('b-aj').onclick = () => d.showModal();
  d.onclick = ev => { if (ev.target === d) d.close(); };
}
const peca = p => `<svg viewBox="0 0 45 45" aria-hidden="true">${PECAS[p]}</svg>`;
aplicarTabuleiro();

/* ---------- Sons: gerados na hora, sem arquivos ---------- */
let audio = null;
function ligarAudio(){  // os navegadores só liberam som depois de um toque
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !ajustes.som) return;
  if (!audio) audio = new AC();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
['pointerup', 'keydown'].forEach(e => addEventListener(e, ligarAudio, {capture: true, passive: true}));

// Batida de madeira: um estalo curto de ruído e um corpo grave.
function batida(t, tom, vol){
  const n = Math.floor(audio.sampleRate * .05), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
  const r = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  r.buffer = buf; f.type = 'bandpass'; f.frequency.value = tom * 7; f.Q.value = .8; g.gain.value = vol;
  r.connect(f).connect(g).connect(audio.destination); r.start(t);
  nota(t, tom, .09, vol * .8, 'sine', tom * .6);
}
function nota(t, hz, dur, vol, tipo = 'sine', fim){
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(hz, t);
  if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .02);
}
const SONS = {
  lance:   t => batida(t, 230, .5),
  captura: t => { batida(t, 330, .6); batida(t + .045, 210, .5); },
  roque:   t => { batida(t, 230, .5); batida(t + .12, 200, .5); },
  xeque:   t => { batida(t, 260, .5); nota(t + .02, 740, .16, .12, 'triangle'); },
  certo:   t => { nota(t, 587, .14, .14, 'triangle'); nota(t + .1, 880, .26, .14, 'triangle'); },
  erro:    t => { nota(t, 196, .14, .16, 'triangle'); nota(t + .12, 147, .22, .16, 'triangle'); }
};
function som(nome, atraso = 0){
  if (!ajustes.som) return;
  try { ligarAudio(); if (audio) SONS[nome](audio.currentTime + .005 + atraso); } catch(e){}
}
const somDoLance = m => /[+#]/.test(m.san) ? 'xeque' : /[kq]/.test(m.flags) ? 'roque' : m.captured ? 'captura' : 'lance';
