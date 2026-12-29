/* Continua de onde parou: o celular descarrega o app minimizado, então a tela é salva ao sair e refeita ao abrir. */
const CHAVE_TELA = 'treinador-tela-v1';
const TELA_VALE = 12 * 3600 * 1000;  // depois disso, começa do início

function salvarTela(){
  const p = relamp ? {} : abLigada ? abGuardado : {atual, tentativas, resolvido: resolvido || !!se?.pz};
  const t = {
    em: Date.now(), aba: document.querySelector('nav button.on').dataset.tab, y: scrollY, filtro, pulados: [...pulados],
    problema: p.atual && !p.resolvido ? {id: p.atual.id, tentativas: p.tentativas, varrendo, achados: [...achados]} : null,
    abertas: [...abAbertas], revisao,
    // Linha de memória já terminada foi registrada: não pode voltar e contar de novo.
    linha: ab && !(ab.memoria && ab.fim) ? {id: ab.l.id, memoria: ab.memoria, i: ab.i, erros: ab.erros} : null
  };
  try { localStorage.setItem(CHAVE_TELA, JSON.stringify(t)); } catch(e){}
}

function restaurarTela(){
  let t; try { t = JSON.parse(localStorage.getItem(CHAVE_TELA)); } catch(e){}
  if (!t || !(Date.now() - t.em < TELA_VALE)) return;
  if (t.filtro !== filtro && D.problemas.some(p => p.categoria === t.filtro)){ filtro = t.filtro; montarFiltros(); }
  (t.pulados || []).forEach(id => pulados.add(id));
  if (t.revisao?.ids?.every(problemaPorId)){ revisao = t.revisao; modoTela(); }
  proximo();
  const pz = t.problema, p = pz && fila().find(x => x.id === pz.id);  // já feito em outro aparelho: segue a fila
  if (p){
    abrirProblema(p); tentativas = pz.tentativas;
    if (varrendo && pz.varrendo){ achados = new Set(pz.achados); desenharSetas(setasAchadas()); }
    else if (varrendo){ varrendo = false; $('pz-titulo').textContent = `Agora ache o melhor lance das ${virado ? 'pretas' : 'brancas'}.`; botoes(); }
  }
  (t.abertas || []).forEach(x => abAbertas.add(x));
  if (t.aba !== 'treinar' && document.querySelector(`nav [data-tab="${t.aba}"]`)) aba(t.aba);
  const l = t.aba === 'aberturas' && t.linha;
  if (l && abTodas().some(x => x.id === l.id)) abAbrir(l.id, l.memoria, l);
  else scrollTo(0, t.y || 0);
}

function iniciarTela(){
  restaurarTela();
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvarTela(); });
  addEventListener('pagehide', salvarTela);
}
