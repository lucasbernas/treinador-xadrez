/* Varredura: antes de jogar, marcar todas as capturas e xeques da posição. */
const CHAVE_VARRER = 'treinador-varredura-v1';
let modoVarrer = false, varrendo = false, achados = new Set();
try { modoVarrer = localStorage.getItem(CHAVE_VARRER) === '1'; } catch(e){}

const chaveLance = m => m.from + m.to;
// Capturas (inclusive en passant) e xeques de quem joga; promoções na mesma casa contam uma vez.
function forcados(j){
  const vistos = new Map();
  for (const m of j.moves({verbose: true}))
    if ((m.captured || /[+#]/.test(m.san)) && !vistos.has(chaveLance(m))) vistos.set(chaveLance(m), m);
  return [...vistos.values()];
}

function desenharSetas(lances){  // [{from, to, cor}]
  $('tab').querySelector('.setas')?.remove();
  if (!lances.length) return;
  const c = sq => { const f = sq.charCodeAt(0) - 97, r = +sq[1]; return virado ? [7.5 - f, r - .5] : [f + .5, 8.5 - r]; };
  const s = lances.map(({from, to, cor}) => {
    const [x1, y1] = c(from), [x2, y2] = c(to), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const bx = x2 - ux * .42, by = y2 - uy * .42;  // base da ponta
    return `<g class="${cor}"><path d="M${x1 + ux * .3} ${y1 + uy * .3}L${bx} ${by}" stroke-width=".15"/><path stroke="none" d="M${x2 - ux * .06} ${y2 - uy * .06}L${bx - uy * .22} ${by + ux * .22}L${bx + uy * .22} ${by - ux * .22}Z"/></g>`;
  }).join('');
  $('tab').insertAdjacentHTML('beforeend', `<svg class="setas" viewBox="0 0 8 8" aria-hidden="true">${s}</svg>`);
}
const setasAchadas = () => forcados(jogo).filter(m => achados.has(chaveLance(m))).map(m => ({...m, cor: 'achou'}));
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function comecarVarredura(){
  varrendo = modoVarrer; achados = new Set();
  if (varrendo) $('pz-titulo').textContent = `${virado ? 'Pretas' : 'Brancas'}: marque as capturas e xeques.`;
}
function marcarAchado(mv){
  sel = null; marcar();
  if (!mv.captured && !/[+#]/.test(mv.san)){
    som('erro'); fb('', `${mv.san} não captura nem dá xeque. Continue procurando.`); return;
  }
  const novo = !achados.has(chaveLance(mv));
  achados.add(chaveLance(mv));
  desenharSetas(setasAchadas());
  if (novo) som(mv.captured ? 'captura' : 'xeque');
  fb('', `${plural(achados.size, 'marcado', 'marcados')}. ${novo ? mv.san + ' vale.' : mv.san + ' já estava marcado.'} Quando não houver mais, toque em Terminei.`);
}
function terminarVarredura(){
  const todos = forcados(jogo), faltou = todos.filter(m => !achados.has(chaveLance(m)));
  varrendo = false; sel = null; marcar();
  desenharSetas(setasAchadas().concat(faltou.map(m => ({...m, cor: 'faltou'}))));
  const lado = virado ? 'pretas' : 'brancas';
  $('pz-titulo').textContent = `Agora ache o melhor lance das ${lado}.`;
  if (!todos.length) fb(achados.size ? '' : 'ok', 'Certo: aqui não há captura nem xeque.');
  else if (!faltou.length) fb('ok', `Varredura completa: ${todos.length} de ${todos.length}.`);
  else fb('bad', `Você marcou ${todos.length - faltou.length} de ${todos.length}. Faltou: ${faltou.map(m => m.san).join(', ')}.`);
  som(faltou.length ? 'erro' : 'certo');
  botoes();
}
function mostrarModo(){
  const m = relamp ? 'relampago' : modoVarrer ? 'varrer' : 'direto';
  document.querySelectorAll('#modo button').forEach(b => { const on = b.dataset.modo === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function iniciarVarredura(){
  document.querySelectorAll('#modo button').forEach(b => b.onclick = () => {
    if (tocando) return;
    if (b.dataset.modo === 'relampago'){ if (!relamp) relAbrir(); return; }
    modoVarrer = b.dataset.modo === 'varrer';
    try { localStorage.setItem(CHAVE_VARRER, modoVarrer ? '1' : '0'); } catch(e){}
    if (relamp) return relSair();
    mostrarModo();
    if (atual && !resolvido) abrirProblema(atual);
  });
  mostrarModo();
}

/* ---------- Sequência de dias treinados ---------- */
// Os dias saem do próprio progresso, então sincronizam junto com ele.
function diasTreinados(){
  const s = new Set();
  for (const p of Object.values(prog)){
    if (p.inicio) s.add(p.inicio);
    if (p.t && !p.d) s.add(diaLocal(new Date(p.t)));
    (p.d || []).forEach(x => s.add(x));
  }
  return s;
}
const maisDias = (dia, n) => { const [a, m, d] = dia.split('-').map(Number); return diaLocal(new Date(a, m - 1, d + n)); };
function sequencia(dias, h = hoje()){
  let d = dias.has(h) ? h : maisDias(h, -1), n = 0;  // hoje ainda não treinado não quebra a sequência
  while (dias.has(d)){ n++; d = maisDias(d, -1); }
  return n;
}
function recorde(dias){
  let max = 0;
  for (const d of dias) if (!dias.has(maisDias(d, -1))){ let n = 1; while (dias.has(maisDias(d, n))) n++; max = Math.max(max, n); }
  return max;
}
function mostrarSequencia(){
  const dias = diasTreinados(), n = sequencia(dias), h = hoje();
  $('pz-seq').textContent = plural(n, 'dia seguido', 'dias seguidos');
  const [a, m, d] = h.split('-').map(Number), seg = maisDias(h, -((new Date(a, m - 1, d).getDay() + 6) % 7) - 21);
  $('seq-txt').textContent = `Sequência atual: ${plural(n, 'dia', 'dias')}. Recorde: ${plural(recorde(dias), 'dia', 'dias')}.${dias.has(h) ? '' : ' Treine hoje para continuar.'}`;
  $('seq-dias').innerHTML = ['S','T','Q','Q','S','S','D'].map(x => `<b>${x}</b>`).join('') + Array.from({length: 28}, (_, i) => {
    const x = maisDias(seg, i);
    return `<span class="${dias.has(x) ? 'fez' : ''}${x === h ? ' hoje' : ''}${x > h ? ' depois' : ''}" title="${x.split('-').reverse().join('/')}${dias.has(x) ? ': treinou' : ''}">${+x.slice(8)}</span>`;
  }).join('');
}
