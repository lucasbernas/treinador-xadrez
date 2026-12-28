/* Sincroniza o progresso entre aparelhos por um Gist secreto do GitHub.
   A chave (token só com permissão "gist") fica apenas no aparelho: nunca vai para o Gist nem para o arquivo exportado. */
const SYNC_CHAVE = 'treinador-github-token';
const SYNC_GIST = 'treinador-github-gist';
const SYNC_ARQ = 'treinador-xadrez-progresso.json';

const guardado = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch(e){}
  return v;
};

/* ---------- Juntar progresso ---------- */
const respostas = p => (p.acertos || 0) + (p.erros || 0);
const progValido = p => !!p && typeof p === 'object' && typeof p.prox === 'string' && Number.isInteger(p.caixa);

// Vale a resposta mais recente; sem horário (progresso antigo), vale a que tem mais respostas.
function maisNovo(a, b){
  if ((a.t || 0) !== (b.t || 0)) return (b.t || 0) > (a.t || 0);
  return respostas(b) > respostas(a);
}
// Junta "de" em "para", problema por problema. Retorna quantos mudaram.
function mesclar(para, de){
  let n = 0;
  for (const [id, p] of Object.entries(de || {})){
    if (!progValido(p)) continue;
    const r = Math.max(para[id]?.recorde || 0, p.recorde || 0);  // o recorde do relâmpago nunca diminui
    if (!Object.hasOwn(para, id) || maisNovo(para[id], p)){ para[id] = r ? {...p, recorde: r} : p; n++; }
    else if (r > (para[id].recorde || 0)){ para[id].recorde = r; n++; }
  }
  return n;
}

/* ---------- API do GitHub ---------- */
async function gh(caminho, metodo = 'GET', corpo){
  const r = await fetch('https://api.github.com' + caminho, {
    method: metodo, cache: 'no-store',
    headers: {Authorization: 'Bearer ' + guardado(SYNC_CHAVE), Accept: 'application/vnd.github+json'},
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), {status: r.status});
  return r.json();
}

async function acharGist(){
  for (let pag = 1; pag <= 10; pag++){
    const l = await gh(`/gists?per_page=100&page=${pag}`);
    const g = l.find(x => x.files && x.files[SYNC_ARQ]);
    if (g) return g.id;
    if (l.length < 100) return null;
  }
  return null;
}

async function lerGist(id){
  const arq = (await gh('/gists/' + id)).files[SYNC_ARQ];
  if (!arq) return {};
  if (arq.truncated) throw new Error('arquivo grande demais');
  return JSON.parse(arq.content);  // se estiver corrompido, para aqui em vez de sobrescrever
}

const arquivos = () => ({files: {[SYNC_ARQ]: {content: JSON.stringify(prog)}}});

async function trocarDados(){
  let id = guardado(SYNC_GIST), remoto = null;
  if (id){
    try { remoto = await lerGist(id); }
    catch(e){ if (e.status !== 404) throw e; id = null; }
  }
  if (!id){
    id = await acharGist();
    if (id) remoto = await lerGist(id);
    else id = (await gh('/gists', 'POST', {description: 'Treinador de xadrez: meu progresso', public: false, ...arquivos()})).id;
    guardado(SYNC_GIST, id);
  }
  if (!remoto) return 0;
  const recebidos = mesclar(prog, remoto);
  if (recebidos) salvarProg();
  if (mesclar({...remoto}, prog)) await gh('/gists/' + id, 'PATCH', arquivos());
  return recebidos;
}

/* ---------- Quando sincronizar ---------- */
let sincronizando = false, deNovo = false, timerSync = null;

async function sincronizar(){
  if (!guardado(SYNC_CHAVE)) return;
  if (sincronizando){ deNovo = true; return; }
  sincronizando = true; clearTimeout(timerSync);
  statusSync('Sincronizando…');
  try {
    const n = await trocarDados();
    if (n) progressoRecebido();
    statusSync('Sincronizado às ' + new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}) + '.');
  } catch(e){
    if (e.status === 401){ guardado(SYNC_CHAVE, null); mostrarSync(); statusSync('A chave é inválida ou venceu. Crie outra e conecte de novo.'); }
    else if (e.status === 403 || e.status === 404) statusSync('O GitHub recusou. Confira se a chave tem a permissão "gist".');
    else statusSync('Sem conexão com o GitHub. Seu progresso está salvo aqui e será enviado depois.');
  } finally {
    sincronizando = false;
    if (deNovo){ deNovo = false; agendarSync(); }
  }
}
function agendarSync(){ clearTimeout(timerSync); timerSync = setTimeout(sincronizar, 1500); }

/* ---------- Tela ---------- */
function statusSync(t){ $('sy-status').textContent = t; }
function mostrarSync(){
  const on = !!guardado(SYNC_CHAVE);
  $('sy-off').classList.toggle('hidden', on);
  $('sy-on').classList.toggle('hidden', !on);
}
function iniciarSync(){
  $('sy-form').onsubmit = ev => {
    ev.preventDefault();
    const t = $('sy-token').value.trim(); if (!t) return;
    $('sy-token').value = '';
    guardado(SYNC_CHAVE, t); guardado(SYNC_GIST, null);
    mostrarSync(); sincronizar();
  };
  $('sy-agora').onclick = sincronizar;
  $('sy-sair').onclick = () => {
    guardado(SYNC_CHAVE, null); guardado(SYNC_GIST, null); clearTimeout(timerSync);
    mostrarSync(); statusSync('Desconectado. O progresso continua salvo neste aparelho.');
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); });
  addEventListener('online', sincronizar);
  mostrarSync(); sincronizar();
}
