/* Treino de aberturas: primeiro aprende a linha com setas, depois repete de memória. Só a repetição conta para a revisão. */
const AB_PREFIXO = 'ab:';
let abLigada = false, ab = null, abGuardado = null, abParar = false;
const abAbertas = new Set();  // blocos abertos na lista

// "e4 e5 Bc4 {motivo} Nf6" vira [{san, txt}]
const abLances = texto => [...texto.matchAll(/([^\s{}]+)(?:\s*\{([^}]*)\})?/g)].map(m => ({san: m[1], txt: m[2] || ''}));
const abExtras = [];  // linhas especiais, vindas dos seus jogos
const abTodas = () => [...ABERTURAS, ...abExtras].flatMap(a => a.linhas.map(([id, nome, lances, plano]) => ({id: AB_PREFIXO + a.id + ':' + id, nome, lances: abLances(lances), plano, abertura: a})));
const abVence = l => !!prog[l.id] && prog[l.id].prox <= hoje();
// Primeiro o que vence hoje (o mais fraco antes), depois a próxima linha nova.
function abProxima(abertura){
  const ls = abTodas().filter(l => !abertura || l.abertura.id === abertura);
  return ls.filter(abVence).sort((x, y) => prog[x.id].caixa - prog[y.id].caixa)[0] || ls.find(l => !prog[l.id]) || null;
}

/* ---------- Entrar e sair: o tabuleiro é emprestado do treino de problemas ---------- */
async function abEsperar(){
  abParar = true;
  while (tocando) await espera(40);
  abParar = false;
}
function abEntrar(){
  if (abLigada) return;
  abGuardado = {atual, jogo, sel: null, tentativas, resolvido, virado, html: $('tab').innerHTML};
  abLigada = true; atual = null; sel = null;
  $('ab-lugar').appendChild($('tab')); motorGuardar();
  abLista();
}
function abSair(){
  if (!abLigada) return;
  seLimpar(); jgLimpar(); abLigada = false; ab = null;
  ({atual, jogo, sel, tentativas, resolvido, virado} = abGuardado);
  $('pz-lugar').appendChild($('tab')); $('tab').innerHTML = abGuardado.html;
  marcar(); progressoRecebido();
}

/* ---------- Lista ---------- */
function abEstado(l){
  const p = prog[l.id];
  if (!p) return ['nova', 'Nova'];
  if (abVence(l)) return ['vence', 'Revisar hoje'];
  return p.caixa >= 4 ? ['firme', 'Firme'] : ['', `Volta em ${p.prox.slice(5).split('-').reverse().join('/')}`];
}
function abLista(){
  seLimpar(); jgLimpar(); ab = null; atual = null; sel = null; $('tab').innerHTML = '';
  $('ab-mesa').classList.add('hidden'); $('ab-lista').classList.remove('hidden');
  const todas = abTodas(), vencem = todas.filter(abVence).length, vistas = todas.filter(l => prog[l.id]).length, px = abProxima();
  $('ab-lista').innerHTML = `<div class="card"><h2>${vencem ? plural(vencem, 'linha para revisar hoje', 'linhas para revisar hoje') : 'Nenhuma revisão para hoje'}</h2>
    <p class="muted" style="margin-bottom:12px">Você já treinou ${vistas} de ${todas.length} linhas.</p>
    ${px ? `<button class="primary" style="width:100%" data-linha="${px.id}">${vencem ? 'Revisar agora' : 'Aprender a próxima linha'}</button>` : ''}</div>`
    + htmlDesvios() + [...abExtras, ...ABERTURAS].map(a => {
      const ls = todas.filter(l => l.abertura === a), hj = ls.filter(abVence).length, n = ls.filter(l => prog[l.id]).length, nova = ls.find(l => !prog[l.id]);
      return `<details class="card" data-ab="${a.id}"${abAbertas.has(a.id) ? ' open' : ''}><summary><span class="grow"><b>${esc(a.nome)}</b><span class="muted">${esc(a.quando)}</span></span><span class="ab-est ${hj ? 'vence' : ''}">${hj ? `${hj} hoje` : `${n} de ${ls.length}`}</span></summary>
      <p style="font-size:15px;margin:10px 0 6px">${esc(a.ideia)}</p>
      ${a.artigo ? `<p class="ab-links">${esc(a.fonte || 'GM Krikor:')} <a href="${a.artigo}" target="_blank" rel="noopener">artigo</a> <a href="${a.video}" target="_blank" rel="noopener">vídeo</a></p>` : ''}
      ${nova ? `<button class="ab-prox" data-linha="${nova.id}"><span class="grow"><small>Próxima linha nova</small>${esc(nova.nome)}</span><span aria-hidden="true">›</span></button>` : `<p class="muted" style="margin-bottom:10px">Você já viu todas as linhas desta abertura.</p>`}
      ${ls.map(l => { const [c, t] = abEstado(l); return `<button class="ab-linha" data-linha="${l.id}"><span class="grow">${esc(l.nome)}</span><span class="ab-est ${c}">${t}</span></button>`; }).join('')}</details>`;
    }).join('');
  // No computador são duas colunas independentes; no celular, uma só, na ordem original.
  const cartoes = [...$('ab-lista').children], cols = [0, 1].map(() => Object.assign(document.createElement('div'), {className: 'ab-col'}));
  cartoes.forEach((c, i) => { c.style.order = i; cols[i % 2].append(c); });
  $('ab-lista').replaceChildren(...cols);
  $('ab-lista').querySelectorAll('details').forEach(d => d.ontoggle = () => d.open ? abAbertas.add(d.dataset.ab) : abAbertas.delete(d.dataset.ab));
  $('ab-lista').querySelectorAll('[data-linha]').forEach(b => b.onclick = () => abAbrir(b.dataset.linha));
}

/* ---------- Uma linha ---------- */
function abAbrir(id, memoria = !!prog[id], volta = null){
  const l = abTodas().find(x => x.id === id);
  seLimpar(); jgLimpar();
  ab = {l, memoria, i: 0, erros: 0, errosLance: 0, fim: false};
  atual = {id}; jogo = new Chess();
  if (volta){ ab.i = Math.min(volta.i, l.lances.length); ab.erros = volta.erros; l.lances.slice(0, ab.i).forEach(x => jogo.move(x.san)); }
  sel = null; resolvido = false; virado = l.abertura.cor === 'b';
  $('ab-lista').classList.add('hidden'); $('ab-mesa').classList.remove('hidden');
  const caso = jgLinha(l);
  $('ab-modo').textContent = (memoria ? 'De memória' : 'Aprendendo: siga a seta') + (caso ? ` · do seu jogo de ${dataCurta(caso.partida.data)}` : '');
  // De memória, o nome da linha entregaria a resposta do adversário.
  $('ab-titulo').textContent = memoria ? `${l.abertura.nome}: você joga de ${virado ? 'pretas' : 'brancas'}.` : l.nome;
  $('ab-fb').innerHTML = ''; desenhar(); abTela();
  scrollTo(0, 0);
  abContinuar('');
}
const abMinhaVez = () => (ab.i % 2 === 0) === (ab.l.abertura.cor === 'w');
function abTela(){
  $('ab-barra').style.width = `${100 * ab.i / ab.l.lances.length}%`;
  $('ab-lances').textContent = ab.l.lances.slice(0, ab.i).map((x, i) => (i % 2 ? '' : `${i / 2 + 1}.`) + x.san).join(' ');
  $('ab-dica').disabled = ab.fim || !abMinhaVez();
  $('ab-dica').classList.toggle('hidden', ab.fim); $('ab-acao').classList.toggle('hidden', !ab.fim);
}
const abFala = (quem, x) => `<p><b>${quem}${esc(x.san)}</b>${x.txt ? ' ' + esc(x.txt) : ''}</p>`;
function abFb(tipo, html){ $('ab-fb').innerHTML = html ? `<div class="fb ${tipo}">${html}</div>` : ''; }
function abSeta(){
  const m = jogo.moves({verbose: true}).find(x => x.san === ab.l.lances[ab.i].san);
  if (m) desenharSetas([{from: m.from, to: m.to, cor: 'achou'}]);
}

// Joga a resposta do adversário e prepara o seu próximo lance.
async function abContinuar(antes){
  const minha = ab;
  let html = antes;
  if (ab.i < ab.l.lances.length && !abMinhaVez()){
    tocando = true; abTela();
    await espera(ab.i ? 380 : 250);
    const x = ab.l.lances[ab.i];
    await animarLance(x.san, null, 260);
    tocando = false;
    if (ab !== minha) return;
    ab.i++; html += abFala('Ele: ', x);
  }
  if (ab.i >= ab.l.lances.length) return abFim(html);
  ab.errosLance = 0; abTela();
  if (!ab.memoria){ html += abFala('Jogue ', ab.l.lances[ab.i]); abSeta(); }
  abFb('', html || `<p>${ab.i > 1 ? 'Sua vez: continue a linha.' : 'Faça o seu primeiro lance.'}</p>`);
}

async function abTentar(de, para, mv, solto){
  if (se) return seTentar(mv, solto);
  const x = ab.l.lances[ab.i];
  if (!abMinhaVez() || ab.fim) return;
  sel = null; marcar();
  tocando = true;
  if (mv.san === x.san){
    await animarLance(mv, {[de]: 'from', [para]: 'good'}, 220, solto);
    tocando = false; ab.i++; abTela();
    return abContinuar(ab.memoria ? abFala('', x) : '');
  }
  ab.erros++; ab.errosLance++;
  await animarLance(mv, {[de]: 'bad', [para]: 'bad'}, 220, solto);
  som('erro', .12); await espera(450);
  jogo.undo(); desenhar({[de]: 'bad', [para]: 'bad'});
  tocando = false;
  if (!ab.memoria || ab.errosLance >= 2) abDica();
  else abFb('bad', `<p>No seu repertório o lance não é ${esc(mv.san)}. Tente de novo.</p>`);
}
function abDica(){
  if (!ab || ab.fim || tocando || !abMinhaVez()) return;
  if (ab.memoria && !ab.errosLance){ ab.erros++; ab.errosLance = 1; }  // com dica não vale como acerto
  desenhar(); abSeta();
  abFb('bad', abFala('O lance é ', ab.l.lances[ab.i]));
}

function abFim(html){
  ab.fim = true; resolvido = true; sel = null; marcar();
  const ok = !ab.erros, id = ab.l.id;
  if (ab.memoria) registrar(ok);
  som('certo', .1); abTela();
  $('ab-titulo').textContent = ab.l.nome;
  const volta = ab.memoria ? prog[id].prox.slice(5).split('-').reverse().join('/') : '';
  abFb(ab.memoria && !ok ? 'bad' : 'ok', html + `<p><b>Plano:</b> ${esc(ab.l.plano)}</p><p>${!ab.memoria ? 'Agora repita sem as setas.' : ok ? `Linha certa! Ela volta em ${volta}.` : `Você precisou de ajuda, então ela volta em ${volta}.`}</p>`);
  jgFim();
  const b = $('ab-acao'), px = ab.memoria ? abProxima(ab.l.abertura.id) || abProxima() : null;
  b.textContent = !ab.memoria ? 'Repetir de memória' : prog[px?.id] ? 'Próxima revisão' : 'Próxima linha';
  b.classList.toggle('hidden', ab.memoria && !px);
  b.onclick = () => ab.memoria ? abAbrir(px.id) : abAbrir(id, true);
  $('ab-fb').scrollIntoView({block: 'nearest', behavior: semMov ? 'auto' : 'smooth'});
}

function iniciarAberturas(){
  $('ab-voltar').onclick = async () => { await abEsperar(); if (abLigada) abLista(); };
  $('ab-dica').onclick = abDica;
  iniciarESe(); iniciarHistoria();
}
