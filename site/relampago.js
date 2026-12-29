/* Captura relâmpago: 3 minutos achando capturas e xeques, uma tentativa por posição. */
const REL_ID = 'x:relampago', REL_TEMPO = 180000;
let relamp = null;  // {fase: 'inicio' | 'jogo' | 'fim', ate, pontos, errados, baralho}
const relPosicoes = () => D.problemas.filter(p => p.categoria === 'captura_perdida' || (p.categoria === 'mate_perdido' && /[x+#]/.test(p.melhor)));
const relRecorde = () => prog[REL_ID]?.recorde || 0;

function relAbrir(){
  if (tocando) return;
  seLimpar(); revisao = null; varrendo = false;
  relamp = {fase: 'inicio'}; modoTela();
  relPainel('Captura relâmpago', `<p>Ache a captura ou o xeque certo no maior número de posições em 3 minutos. Cada posição tem uma chance só.</p><p class="muted" style="margin-top:6px">Recorde: ${relRecorde()}</p>`, 'Começar', relComecar);
}
function relPainel(titulo, html, botao, acao){
  atual = null; sel = null; resolvido = false; $('tab').innerHTML = '';
  $('card-pz').classList.add('vazio'); $('b-mais').classList.add('hidden');
  $('pz-cat').textContent = ''; $('pz-titulo').textContent = titulo;
  $('pz-fb').innerHTML = `${html}<button class="primary" id="b-rel" style="width:100%;margin-top:14px">${botao}</button>`;
  $('b-rel').onclick = acao;
}
function relComecar(){
  const b = relPosicoes();
  for (let i = b.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; }
  relamp = {fase: 'jogo', ate: Date.now() + REL_TEMPO, pontos: 0, errados: [], baralho: b};
  $('card-pz').classList.remove('vazio'); $('pz-fb').innerHTML = '';
  relamp.relogio = setInterval(relTique, 200);
  scrollTo(0, 0); relProxima();
}
function relTique(){
  if (relamp?.fase !== 'jogo') return;
  const s = Math.max(0, Math.ceil((relamp.ate - Date.now()) / 1000));
  $('pz-fila').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('pz-feitos').textContent = plural(relamp.pontos, 'certo', 'certos');
  $('pz-barra').style.width = `${100 * s * 1000 / REL_TEMPO}%`;
  if (!s && !tocando) relFim();
}
function relProxima(){
  const p = relamp.baralho.pop();
  if (!p || Date.now() >= relamp.ate) return relFim();
  atual = p; jogo = new Chess(p.fen); sel = null; tentativas = 0; resolvido = false; virado = jogo.turn() === 'b';
  $('pz-cat').textContent = ''; $('pz-titulo').textContent = `${virado ? 'Pretas' : 'Brancas'}: ache a captura ou o xeque.`;
  desenhar(); relTique();
}
async function relTentar(de, para, mv, solto){
  const ok = atual.aceitos.some(a => a.slice(0, 4) === de + para), u = atual.aceitos[0];
  sel = null; tocando = true; marcar();
  await animarLance(mv, {[de]: ok ? 'from' : 'bad', [para]: ok ? 'good' : 'bad'}, 150, solto);
  som(ok ? 'certo' : 'erro', .08);
  if (ok) relamp.pontos++;
  else {
    relamp.errados.push(atual.id);
    await espera(300); jogo.undo(); desenhar();
    const certo = jogo.moves({verbose: true}).find(m => m.from === u.slice(0, 2) && m.to === u.slice(2, 4));
    if (certo) await animarLance(certo, {[certo.from]: 'from', [certo.to]: 'good'}, 250);
    await espera(650);
  }
  relTique(); await espera(ok ? 180 : 0);
  tocando = false;
  if (relamp?.fase === 'jogo') relProxima();
}
function relFim(){
  clearInterval(relamp.relogio);
  const {pontos, errados} = relamp, antes = relRecorde(), p = prog[REL_ID] || {caixa: 0, prox: '9999-12-31', inicio: hoje()};
  relamp.fase = 'fim';
  if (pontos + errados.length){  // quem abriu e não jogou não marca o dia
    p.recorde = Math.max(antes, pontos); p.t = Date.now();
    if (!(p.d || []).includes(hoje())) p.d = [...(p.d || []), hoje()].slice(-12);
    prog[REL_ID] = p; salvarProg(); agendarSync(); mostrarSequencia();
  }
  $('pz-fila').textContent = 'Fim'; $('pz-barra').style.width = '0';
  relPainel(pontos > antes ? `Novo recorde: ${pontos}!` : `${plural(pontos, 'posição certa', 'posições certas')}.`,
    `<p>Errou ${errados.length}. Recorde: ${Math.max(antes, pontos)}.</p>${errados.length ? `<button id="b-relrev" style="width:100%;margin-top:14px">Rever ${errados.length === 1 ? 'a que errei' : 'as que errei'}</button>` : ''}`, 'Jogar de novo', relComecar);
  if (errados.length) $('b-relrev').onclick = () => comecarRevisao('Erros do relâmpago', errados.slice(0, 10), true);
}
function relSair(seguir = true){
  clearInterval(relamp?.relogio); relamp = null; atual = null; modoTela();
  if (seguir) proximo();
}
