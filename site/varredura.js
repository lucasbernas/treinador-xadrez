/* Varredura: antes de jogar, marcar as capturas e xeques que valem a pena, ou seja, que não entregam material. */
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

// Saldo do lance na casa em que ele cai, com as retomadas dos dois lados (a peça mais barata captura primeiro).
function saldoNaCasa(j, m){
  j.move(m);
  const v = j.in_checkmate() ? 100 : (m.captured ? VALOR[m.captured] : 0) + (m.promotion ? 8 : 0);
  const volta = v < 100 && quemRetoma(j, m.to), r = volta ? Math.max(0, saldoNaCasa(j, volta)) : 0;
  j.undo();
  return v - r;
}
const quemRetoma = (j, casa) => j.moves({verbose: true}).filter(x => x.to === casa && x.captured).sort((a, b) => VALOR[a.piece] - VALOR[b.piece])[0];
// Sacrifício que é solução do problema também vale.
const valeAPena = (j, m, aceitos = []) => aceitos.some(a => a.slice(0, 4) === chaveLance(m)) || saldoNaCasa(j, m) >= 0;
function porQueNaoVale(j, m){
  j.move(m); const r = quemRetoma(j, m.to); j.undo();
  return `${m.san}: ${NOME[r.piece]} captura ${NOME[m.piece]}${m.captured ? ` e você só leva ${UM[m.captured]}` : ''}`;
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
  varrendo = modoVarrer && !revisao?.direto; achados = new Set();
  if (varrendo) $('pz-titulo').textContent = `${virado ? 'Pretas' : 'Brancas'}: marque as capturas e os xeques que valem a pena.`;
}
function marcarAchado(mv){
  sel = null; marcar();
  if (!mv.captured && !/[+#]/.test(mv.san)){
    som('erro'); fb('', `${mv.san} não captura nem dá xeque. Continue procurando.`); return;
  }
  const novo = !achados.has(chaveLance(mv));
  if (novo) achados.add(chaveLance(mv)); else achados.delete(chaveLance(mv));
  desenharSetas(setasAchadas());
  if (novo) som(mv.captured ? 'captura' : 'xeque');
  fb('', `${plural(achados.size, 'marcado', 'marcados')}. ${novo ? `Para tirar ${mv.san}, faça o lance de novo.` : `${mv.san} saiu.`} Quando não houver mais, toque em Terminei.`);
}
function terminarVarredura(){
  const todos = forcados(jogo), bons = todos.filter(m => valeAPena(jogo, m, atual.aceitos)), marcado = m => achados.has(chaveLance(m));
  const faltou = bons.filter(m => !marcado(m)), ruins = todos.filter(m => marcado(m) && !bons.includes(m)), certos = bons.length - faltou.length;
  varrendo = false; sel = null; marcar();
  desenharSetas([...ruins.map(m => ({...m, cor: 'ruim'})), ...faltou.map(m => ({...m, cor: 'faltou'})), ...bons.filter(marcado).map(m => ({...m, cor: 'achou'}))]);
  $('pz-titulo').textContent = `Agora ache o melhor lance das ${virado ? 'pretas' : 'brancas'}.`;
  const t = [];
  if (!todos.length) t.push('Aqui não há captura nem xeque.');
  else if (!bons.length) t.push('Aqui nenhuma captura ou xeque vale a pena: todos entregam material.');
  else t.push(`Você achou ${certos} de ${bons.length}.${faltou.length ? ` Faltou: ${faltou.map(m => m.san).join(', ')}.` : ''}`);
  if (ruins.length) t.push(`Em cinza, os que perdem material. ${ruins.map(m => porQueNaoVale(jogo, m)).join('. ')}.`);
  fb(faltou.length ? 'bad' : ruins.length ? '' : 'ok', t.join(' '));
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
    if (se) seSair();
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
