/* Repertório do Lucas. Linhas e ideias baseadas nos artigos e vídeos do GM Krikor Sevag Mekhitarian (links em cada abertura);
   as marcadas com "extra" são complementos nossos. Explicações escritas para este app.
   Formato da linha: [id, nome, lances com {explicação} depois do lance, plano]. Confira com: python tests/conferir_aberturas.py */
const ABERTURAS = [
{
  id: 'bispo', nome: 'Abertura do Bispo', quando: 'Você de brancas: 1.e4 e5 2.Bc4', cor: 'w',
  artigo: 'https://www.chess.com/pt-BR/article/view/aprenda-a-abertura-do-bispo', video: 'https://www.youtube.com/watch?v=nm3aXlA_8ao',
  ideia: 'Bispo ativo em c4, d3 firme e, se der, Nc3 e f4 para abrir a coluna f. Se ele jogar ...d5 ou ...c6, esqueça o f4: Nf3, roque e pressão no peão de e5.',
  linhas: [
    ['d5-be7', '3...d5, o centro apressado', 'e4 e5 Bc4 {O bispo já mira f7.} Nf6 d3 {Defende e4 e mantém o centro firme.} d5 {Ele abre o centro cedo demais.} exd5 {Capture! Recuar com Bb3 ou dar xeque em b5 deixa ele tomar em e4.} Nxd5 Nf3 {Mudou o plano: nada de f4. O alvo agora é o peão de e5.} Nc6 O-O {Rei seguro antes de abrir a coluna e.} Be7 Re1 {Mais um atacante em e5.} Bg4 h3 {Pergunta ao bispo: troca ou recua?} Bxf3 Qxf3 {Dama e bispo atacam juntos o cavalo de d5.}', 'Você tem o par de bispos e pressão em d5 e e5. Siga com Nc3 e procure capturas no centro.'],
    ['d5-bg4', '3...d5 com ...Bg4', 'e4 e5 Bc4 Nf6 d3 d5 exd5 {Sempre capture aqui.} Nxd5 Nf3 {Ataca e5.} Bg4 {Ele crava o cavalo e esquece o peão.} h3 {Force a decisão do bispo.} Bh5 g4 {O bispo só tem g6, e a cravada acabou.} Bg6 Nxe5 {O cavalo ficou livre e o peão caiu.}', 'Peão a mais. Desenvolva com Nc3 e Qf3 e troque peças quando puder.'],
    ['d5-nb6', '3...d5 com ...Nb6 e ...Bd6', 'e4 e5 Bc4 Nf6 d3 d5 exd5 Nxd5 Nf3 Nc6 O-O Nb6 Bb3 {O bispo continua mirando f7.} Bd6 {Parece natural, mas tira a proteção de g5.} Ng5 {Dois atacantes em f7.} O-O Qh5 {Ameaça mate em h7 e ainda ataca f7.}', 'Ele não consegue cuidar de h7 e f7 ao mesmo tempo. Antes de capturar, procure sempre o mate em h7.'],
    ['nc6-be7', '3...Nc6 com ...Be7', 'e4 e5 Bc4 Nf6 d3 Nc6 Nc3 Be7 {Ele se defende sem atacar: é a hora do plano dos sonhos.} f4 {Ataca e5 e prepara a coluna f para a torre.} d6 Nf3 {Desenvolve e aumenta a pressão em e5.} O-O O-O {Com o bispo dele em e7, você roca sem problemas.} Bg4 h3 {Expulse ou troque.} Bxf3 Qxf3 {Par de bispos e dama na coluna f.}', 'Be3, torres na coluna f e ataque ao rei. O avanço f5 ganha espaço.'],
    ['nc6-bb4', '3...Nc6 com ...Bb4', 'e4 e5 Bc4 Nf6 d3 Nc6 Nc3 Bb4 {Ele quer cravar o cavalo e jogar ...d5.} Ne2 {Exceção à regra: o cavalo sai por e2 e protege c3.} d5 exd5 Nxd5 O-O {Roque primeiro, a cravada perde a força.} Be6 Bxd5 {Troca o cavalo forte do centro.} Bxd5 f4 {Agora sim: abre a coluna f.}', 'f5, e depois um cavalo em e4, de onde ninguém o tira.'],
    ['nc6-na5', '3...Nc6 com ...Na5', 'e4 e5 Bc4 Nf6 d3 Nc6 Nc3 Na5 {Ele quer trocar o seu bispo.} Nge2 {Deixe trocar! Recuar para b3 é pior.} Nxc4 dxc4 {O peão controla d5.} Bc5 O-O d6 Qd3 {Dama ativa e defendendo c4.}', 'Ele ficou com o par de bispos, mas seus peões controlam as casas brancas. Jogue b3 e Na4 para trocar um dos bispos.'],
    ['bc5-nc6', '2...Bc5, o jogo mais comum', 'e4 e5 Bc4 Bc5 {O bispo dele aponta para f2 e g1.} Nc3 Nf6 d3 d6 f4 {Pode jogar, mas lembre: com o bispo em c5 você ainda não pode rocar.} Nc6 Nf3 O-O Na4 {Vá atrás do bispo que impede o seu roque.} Bb6 Nxb6 {Troca feita.} axb6 O-O {Agora o rei está seguro.}', 'Atenção a ...Na5, que caça o seu bispo: a3 abre a casa a2 para ele. Depois, pressione pela coluna f.'],
    ['bc5-ng4', '3...Bc5 e o pulo ...Ng4', 'e4 e5 Bc4 Nf6 d3 Bc5 Nc3 d6 f4 Ng4 {Ameaça entrar em f2 com garfo. Não entre em pânico.} f5 {Fecha o caminho do bispo de c8 e abre para a sua dama.} Nf2 {Ele aceita o convite.} Qh5 {Ameaça mate em f7!} g6 Qh6 {A dama entra, e a ameaça é Qg7.}', 'Ele ganha a torre, mas o rei dele fica preso no centro. Traga Nd5 e Bg5 antes de contar material.'],
    ['c6', '3...c6, a resposta mais chata', 'e4 e5 Bc4 Nf6 d3 c6 {Ele prepara ...d5. Nada de f4 aqui.} Nf3 {Plano novo: atacar e5.} d5 Bb3 {Recua mantendo a diagonal.} Bd6 Nc3 {Pressiona d5 e e4.} dxe4 Ng5 {Não recapture com pressa: o cavalo mira e4 e f7.} O-O Ncxe4 {Recupera o peão com peça ativa.} Nxe4 Nxe4 {Ataca também o bispo de d6.}', 'Suas peças ficaram livres. Olhe sempre Ng5 e Qh5 contra o roque dele.'],
    ['na5-re6', 'Castigo: 3...Na5 cedo demais', 'e4 e5 Bc4 Nc6 Nc3 Na5 {Cedo demais: o peão de e5 ficou sozinho.} Bxf7+ {Sacrifício correto! O rei vai para fora.} Kxf7 Qh5+ {Xeque que também ataca e5.} Ke6 Qf5+ {Não deixe o rei respirar.} Kd6 d4 {Abre o centro com o rei dele no meio.}', 'Jogue sempre com xeque ou ameaça: Bg5, dxe5+ e Nd5 vêm rápido.'],
    ['na5-g6', 'Castigo: 3...Na5 com ...g6', 'e4 e5 Bc4 Nc6 Nc3 Na5 Bxf7+ Kxf7 Qh5+ g6 {Ele bloqueia o xeque.} Qxe5 {Garfo! A dama ataca a torre de h8 e o cavalo de a5.}', 'Ele só salva uma das duas peças. Conte: você sai com material a mais ou igual e o rei dele exposto.'],
    ['qg4-g6', 'O ataque com Qg4', 'e4 e5 Bc4 Nc6 Nc3 Bc5 {O bispo saiu, e g7 ficou sem defesa.} Qg4 {Ataca g7. Só vale porque o bispo saiu de f8.} g6 Qg3 {A dama fica segura e mira e5.} d6 Nge2 {Importante: impede o cavalo dele de pular em d4.}', 'O roque dele ficou fraco nas casas pretas. Jogue d3, Bg5 e h4-h5.'],
    ['qg4-qf6', 'Avançada: Qg4 e ...Qf6', 'e4 e5 Bc4 Nc6 Nc3 Bc5 Qg4 Qf6 {Defende g7 e ameaça mate em f2.} Nd5 {Contra-ataque! Mira a dama e o garfo em c7.} Qxf2+ Kd1 {Parece assustador, mas ele não tem mais xeques úteis.} Kf8 Nh3 {Ganha tempo na dama.}', 'Abra a coluna f com Rf1 e ataque o rei de f8. Se não se sentir seguro, jogue 4.d3 em vez de 4.Qg4.']
  ]
},
{
  id: 'petroff', nome: 'Petroff e defesas com 1...e5', quando: 'Você de pretas contra 1.e4', cor: 'b',
  artigo: 'https://www.chess.com/pt-BR/article/view/aprenda-a-defesa-petroff', video: 'https://www.youtube.com/watch?v=nPF6ScfNnnA',
  ideia: 'Contra 2.Nf3, contra-ataque com 2...Nf6. Se ele tomar em e5: primeiro ...d6, depois ...Nxe4. Contra outros segundos lances: capture d4, e defenda e5 quando a dama sair.',
  linhas: [
    ['principal', 'A linha principal', 'e4 e5 Nf3 Nf6 {Em vez de defender e5, ataque e4.} Nxe5 d6 {Primeiro expulse o cavalo. Nunca tome em e4 agora.} Nf3 Nxe4 {Agora sim, o peão volta.} d4 d5 {Sustenta o cavalo no centro.} Bd3 Nc6 O-O Be7 {Prepara o roque.} c4 Nb4 {Incomoda o bispo que ataca o seu cavalo.} Be2 O-O', 'Jogo igual e sólido. Desenvolva com ...Be6 ou ...Bf5 e pressione os peões do centro dele.'],
    ['qe2', 'A armadilha da dama em e2', 'e4 e5 Nf3 Nf6 Nxe5 d6 {Se tomar em e4 direto, vem Qe2, e o xeque descoberto ganha a sua dama.} Nf3 Nxe4 Qe2 {Ataca o cavalo, que está cravado na linha do rei.} Qe7 {Defende bem. ...d5 perderia o cavalo para d3.} d3 Nf6', 'As damas costumam sair do tabuleiro e a posição fica igual. Desenvolva sem pressa.'],
    ['nc3-5', '5.Nc3, a linha da moda', 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 Nc3 Nxc3 {Troque.} dxc3 Be7 Be3 O-O {Roque pequeno. Ele vai rocar do outro lado.} Qd2 Nd7 O-O-O c6 {Prepara ...d5, com centro forte.}', '...d5, ...Re8 e cavalo em f6 ou b6. O centro forte freia o ataque dele.'],
    ['cavalos', '3.Nc3 e o garfo no centro', 'e4 e5 Nf3 Nf6 Nc3 Nc6 {Defende e5 e desenvolve.} Bc4 Nxe4 {Pode tomar! O peão volta com garfo.} Nxe4 d5 {Garfo: ataca o bispo e o cavalo.} Bd3 dxe4 {Recupera a peça.} Bxe4 Bd6 {Defende e5 e prepara o roque.}', 'Centro livre e peças ativas. Roque e jogue ...f5 se ele deixar.'],
    ['cavalos-bb5', '3.Nc3 com Bb5', 'e4 e5 Nf3 Nf6 Nc3 Nc6 Bb5 Bb4 {Copiar aqui funciona.} O-O O-O {Rei seguro.} d3 d6 {Defende e5 e abre o bispo de c8.}', 'Posição igual. Cuidado com Bg5: tome em c3 e jogue ...Qe7.'],
    ['bc4', '3.Bc4, ele esquece o peão', 'e4 e5 Nf3 Nf6 Bc4 Nxe4 {O peão de e4 estava sem defesa. Capture!} d3 {Ataca o cavalo.} Nf6 {Volta em segurança.} Nxe5 d5 {Ganha tempo no bispo e fecha a diagonal de f7.} Bb3 Bd6 {Ataca o cavalo de e5.}', 'Material igual e seu centro é melhor. Roque logo.'],
    ['d3', '3.d3, o jogo quieto', 'e4 e5 Nf3 Nf6 d3 Nc6 {Defende e5.} Be2 d5 {Ele jogou passivo, então tome o centro.} exd5 Nxd5 O-O Be7 {Roque no próximo lance.}', 'Você tem mais espaço. Desenvolva com ...O-O e ...Re8.'],
    ['d4-bd3', '3.d4 com Bd3', 'e4 e5 Nf3 Nf6 d4 Nxe4 {Tome este peão, o de e4.} Bd3 d5 {Sustenta o cavalo.} Nxe5 Nd7 {Desafia o cavalo forte dele.} Nxd7 Bxd7 O-O Bd6 {Bispo ativo, mirando h2.}', 'Peças ativas para os dois. Pense em ...Qh4 e no roque.'],
    ['d4-dxe5', '3.d4 com dxe5', 'e4 e5 Nf3 Nf6 d4 Nxe4 dxe5 d5 {Sustenta o cavalo. Se ele tomar en passant em d6, retome com o bispo.} Nbd2 Nxd2 {Troque antes que ele troque.} Bxd2 Be7', 'Ele tem mais peões na ala do rei; você, no centro e na ala da dama. Jogue ...c5 e ...Nc6.'],
    ['cochrane', 'Gambito Cochrane: Nxf7', 'e4 e5 Nf3 Nf6 Nxe5 d6 Nxf7 {Ele dá um cavalo por dois peões e o seu rei exposto.} Kxf7 {Aceite: você tem peça a mais.} d4 c5 {Quebre o centro dele.} Nc3 cxd4 {Abre o centro a seu favor.} Qxd4 Nc6 {Desenvolve atacando a dama.}', 'Com peça a mais, troque peças e guarde o rei. O ataque dele acaba.'],
    ['d4-dama', '2.d4 e a dama sai cedo', 'e4 e5 d4 exd4 {Capture! Defender com ...c6, ...d6 ou ...f6 é pior.} Qxd4 Nc6 {Desenvolve atacando a dama: tempo de graça.} Qe3 Nf6 Nc3 Bb4 {Crava o cavalo que defende e4.}', 'Você já está adiantado. Roque e jogue ...Re8 contra o peão de e4.'],
    ['d4-c3', '2.d4 e o gambito c3', 'e4 e5 d4 exd4 c3 {Ele oferece peões para atacar.} d5 {O antídoto: devolva e abra o seu jogo.} exd5 Qxd5 cxd4 Nc6 {Pressiona d4.} Nf3 Bg4 {Mais pressão em d4.}', 'O peão de d4 dele está isolado: esse é o seu alvo.'],
    ['d4-nf3', '2.d4 e Nf3', 'e4 e5 d4 exd4 Nf3 Nc6 {Defende d4 e desenvolve.} Nxd4 Nf6 {Ataca e4.} Nc3 Bb4 {Crava o defensor de e4.}', 'É a Escocesa. Troque em d4 ou jogue ...O-O, e procure ...d5.'],
    ['qh5', 'Extra: 2.Qh5, o mate do pastor', 'e4 e5 Qh5 Nc6 {Defenda e5 primeiro! Com ...Nf6 ele toma em e5 com xeque.} Bc4 {Ameaça mate em f7.} g6 {Bloqueia e ataca a dama.} Qf3 {Ameaça mate de novo.} Nf6 {Bloqueia a coluna f e desenvolve.}', 'Ele gastou lances com a dama. Continue com ...Bg7, ...d6 e roque. ...Nd4 pode atacar a dama e c2.'],
    ['qf3', 'Extra: 2.Qf3', 'e4 e5 Qf3 Nc6 {Defende e5 e prepara ...Nd4.} Bc4 Nf6 {Fecha a coluna f: acabou o mate em f7.} c3 Be7 {Prepara o roque.} Ne2 O-O', 'A dama dele atrapalha o próprio cavalo. Jogue ...d5 assim que puder.'],
    ['nc3-2', 'Extra: 2.Nc3', 'e4 e5 Nc3 Nf6 {Desenvolve atacando e4.} Bc4 Nc6 {Sólido.} d3 Bb4 {Crava o cavalo.} Nf3 d6 {Defende e5 e abre o bispo.}', 'Posição igual. Roque e pense em ...Na5 para trocar o bispo de c4.'],
    ['bc4-2', 'Extra: 2.Bc4, a sua abertura contra você', 'e4 e5 Bc4 Nf6 d3 c6 {A resposta mais chata: prepara ...d5.} Nf3 d5 {Centro forte, ganhando tempo no bispo.} exd5 cxd5 Bb3 Bd6 {Defende e5.}', 'Seu centro é maior. Roque e apoie os peões com ...Nc6 e ...Re8.']
  ]
},
{
  id: 'defesas', nome: 'Contra Caro-Kann, Francesa e outras', quando: 'Você de brancas quando ele não joga 1...e5', cor: 'w',
  fonte: 'GM Krikor, sobre a Caro-Kann (do lado das pretas):',
  artigo: 'https://www.chess.com/pt-BR/article/view/aprenda-a-jogar-a-defesa-caro-kann', video: 'https://www.youtube.com/watch?v=uKVGph7Q3Jg',
  ideia: 'Uma regra resolve quase tudo: ocupe o centro com d4. Se ele joga ...d5 apoiado por ...c6 ou ...e6, avance e5 e ganhe espaço. Se joga 1...d5 direto, capture.',
  linhas: [
    ['caro-bf5', 'Caro-Kann: avanço com ...Bf5', 'e4 c6 d4 {Centro inteiro. Bc4 aqui só ajudaria o ...d5 dele.} d5 e5 {Ganha espaço e tira f6 do cavalo dele.} Bf5 Nf3 {Desenvolva sem pressa.} e6 Be2 {Prepara o roque.} c5 Be3 {Sustenta d4.} Nc6 dxc5 {Agora ele precisa gastar tempo para recuperar o peão.}', 'Roque e use a casa d4 para o cavalo. Seu espaço na ala do rei é a vantagem.'],
    ['caro-c5', 'Caro-Kann: avanço com ...c5', 'e4 c6 d4 d5 e5 c5 {Ele ataca o centro na hora.} dxc5 {Capture: ele gastou dois lances com esse peão.} e6 Be3 {Protege c5.} Nc6 Nf3 {Protege e5 e desenvolve.}', 'Segure o peão enquanto for fácil: c3 e Bd3 ajudam. Se ele recuperar, você estará desenvolvido.'],
    ['fr-qb6', 'Francesa: avanço com ...Qb6', 'e4 e6 d4 d5 e5 {Mesma ideia da Caro-Kann. O bispo de c8 dele fica preso.} c5 c3 {Apoia d4 com peão.} Nc6 Nf3 Qb6 {Pressiona d4 e b2.} a3 {Prepara b4 e tira o xeque em b4.} c4 Nbd2 {Olha para c4 e para b3.}', 'Jogue g3, Bh3 ou Be2, roque e procure ataque na ala do rei, onde você tem espaço.'],
    ['fr-bd7', 'Francesa: avanço com ...Bd7', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Bd7 Be2 {Desenvolve e deixa a dama defendendo d4.} Nge7 O-O {Rei seguro.}', 'O seu centro é a sua força: mantenha d4 protegido. Se ele jogar ...cxd4, retome com o peão.'],
    ['escandinava', 'Escandinava: a dama em a5', 'e4 d5 exd5 {Capture sem medo. É melhor que f3, que enfraquece o rei.} Qxd5 Nc3 {Desenvolve atacando a dama.} Qa5 d4 {Centro livre.} Nf6 Nf3 Bg4 h3 {Pergunte ao bispo.}', 'Desenvolva com Bd2, Bc4 ou Be2 e roque. Você está adiantado no desenvolvimento.'],
    ['esc-qd8', 'Escandinava: a dama volta', 'e4 d5 exd5 Qxd5 Nc3 Qd8 {Ele gastou dois lances para nada.} d4 Nf6 Nf3 Bg4 h3 {Force a decisão.} Bxf3 Qxf3 {Par de bispos e dama ativa.}', 'Be3 e roque grande, ou Bc4 e pressão em f7. Abra o jogo enquanto está na frente.'],
    ['esc-nf6', 'Escandinava: 2...Nf6', 'e4 d5 exd5 Nf6 d4 {Não se agarre ao peão de d5: tome o centro.} Nxd5 Nf3 {Desenvolve. O c4 vem depois, com ganho de tempo.} g6 Be2 Bg7 O-O', 'Jogue c4 para empurrar o cavalo, depois Nc3. Seu centro é maior.'],
    ['alekhine', 'Alekhine: 1...Nf6', 'e4 Nf6 {Ele provoca o avanço.} e5 {Aceite o convite.} Nd5 d4 {Centro forte.} d6 Nf3 Bg4 Be2 {Desfaz a cravada.} e6 O-O', 'Jogue c4 para expulsar o cavalo e h3 para perguntar ao bispo.'],
    ['g6', 'Moderna e Pirc: 1...g6', 'e4 g6 d4 {Ele deixou o centro: ocupe.} Bg7 Nc3 d6 Be3 {Prepara Qd2.} Nf6 Qd2 {Dama e bispo na mesma diagonal.} O-O O-O-O {Roques opostos: quem ataca primeiro ganha.}', 'Bh6 troca o bispo que defende o rei. Depois, h4-h5 abre a coluna da torre.'],
    ['b6', 'Owen: 1...b6', 'e4 b6 d4 {Centro de graça.} Bb7 Bd3 {Protege e4 do bispo dele.} e6 Nf3 c5 c3 {Sustenta d4.}', 'Roque, Re1 e Nbd2. Com o centro firme, avance e5 quando ameaçar algo.'],
    ['nc6', 'Nimzowitsch: 1...Nc6', 'e4 Nc6 d4 {Centro de novo.} d5 e5 {Ganha espaço, como na Caro-Kann.} Bf5 Nf3 e6 Be2', 'Roque e depois c3 ou c4. O cavalo de c6 atrapalha o peão c dele.']
  ]
},
{
  id: 'd4', nome: 'Contra o peão da dama', quando: 'Você de pretas contra 1.d4', cor: 'b',
  artigo: 'https://www.chess.com/pt-BR/article/view/o-que-jogar-contra-peao-dama', video: 'https://www.youtube.com/watch?v=jk8oJhjOXBw',
  ideia: 'Monte ...d5, ...e6 e ...Nf6. Contra c4, jogue ...a6: a ideia é tomar em c4 e seguir com ...b5 e ...Bb7, tirando do canto o seu bispo problemático. Depois, ...c5.',
  linhas: [
    ['londres', 'Extra: 2.Bf4, o Londres', 'd4 d5 Bf4 Nf6 {Desenvolva o cavalo. Nada de ...f6, que enfraquece o rei.} e3 e6 Nf3 Bd6 {Desafia o bispo bom dele.} Bg3 O-O {Rei seguro.} Bd3 c5 {A quebra que ataca o centro.} c3 Nc6 {Mais pressão em d4.}', '...b6 e ...Bb7, ou a ruptura ...e5. Se ele tomar em d6, retome com a dama.'],
    ['e3', 'Extra: 2.e3, o jogo fechado', 'd4 d5 e3 Nf6 Nf3 e6 Bd3 c5 {Ataque o centro.} c3 Nc6 O-O Bd6 {Prepara o roque e a ruptura ...e5.}', 'Roque e procure ...e5. O bispo dele de c1 está preso.'],
    ['nc3', 'Extra: 2.Nc3', 'd4 d5 Nc3 Nf6 {Impede e4.} Bf4 e6 Nf3 Bd6 {Troque ou desafie o bispo de f4.} e3 O-O', 'O cavalo de c3 bloqueia o peão dele. Você joga ...c5 e ele não consegue c3.'],
    ['gdr-e3', 'Gambito da Dama com e3', 'd4 d5 c4 e6 {Sustenta d5.} Nc3 Nf6 Nf3 a6 {O lance-chave: prepara ...dxc4 e ...b5.} e3 dxc4 {Agora!} Bxc4 b5 {Ganha tempo no bispo.} Bd3 Bb7 {O bispo problemático virou o melhor.} O-O Nbd7 {Prepara ...c5.}', '...c5, ...Bd6 e roque.'],
    ['gdr-troca', 'Gambito da Dama com troca em d5', 'd4 d5 c4 e6 Nc3 Nf6 Nf3 a6 cxd5 exd5 {Seu bispo de c8 ficou livre.} Bg5 Be6 {Defende d5. Com ...Bd6 direto, cairia o peão.} e3 Nbd7 {Desfaz o problema da cravada.} Bd3 Bd6 {Agora sim, bispo ativo.}', '...c6, ...Qc7, ...h6 e roque.'],
    ['gdr-bg5', 'Gambito da Dama com Bg5', 'd4 d5 c4 e6 Nc3 Nf6 Nf3 a6 Bg5 dxc4 {O bispo saiu, então tome e segure o peão.} e4 b5 {Justifica o ...a6.} e5 h6 {Resposta obrigatória: ataca o bispo que crava.} Bh4 g5 {Quebra a cravada e salva o cavalo.}', 'Posição afiada. Se ele sacrificar em g5, siga com ...Nbd7 e ...Bb7.'],
    ['gdr-a4', 'Gambito da Dama com a4', 'd4 d5 c4 e6 Nc3 Nf6 Nf3 a6 e3 dxc4 a4 {Impede ...b5.} b6 {Sem problema: o bispo vai para b7 mesmo assim.} Bxc4 Bb7 O-O Bb4 {Use a casa que o a4 enfraqueceu.}', 'Roque, ...Nbd7 e ...c5. A casa b4 é sua.']
  ]
},
{
  id: 'siciliana', nome: 'Siciliana Fechada', quando: 'Você de brancas contra 1...c5', cor: 'w',
  artigo: 'https://www.chess.com/pt-BR/article/view/aprenda-a-siciliana-fechada', video: 'https://www.youtube.com/watch?v=hH5N8aryggI',
  ideia: 'Nc3, f4, Nf3 e Bb5: troque o bispo pelo cavalo de c6 para dobrar os peões dele e depois ataque c5. Se ele impedir o Bb5 com ...a6 ou ...e6 cedo, monte g3 e Bg2.',
  linhas: [
    ['dobra', 'O plano dos sonhos: peões dobrados', 'e4 c5 Nc3 {Evita a teoria da Siciliana aberta.} Nc6 f4 {Controla e5 e prepara Nf3.} g6 Nf3 Bg7 Bb5 {O bispo mira c6.} e6 Bxc6 {Dobra os peões dele.} bxc6 e5 {Trava os peões: c5 vira alvo.} Ne7 Ne4 {Olha para d6 e c5.}', 'O alvo é c5: d3, b3 e Ba3. A casa d6 também é sua.'],
    ['d6', 'Peões dobrados com ...d6', 'e4 c5 Nc3 Nc6 f4 d6 Nf3 Nf6 Bb5 a6 {Ele mesmo pede a troca.} Bxc6+ {Ótimo: é o que você quer.} bxc6 d3 {Firme no centro.} g6 O-O Bg7 Qe1 {A dama vai para h4.}', 'Duas ideias: e5 para quebrar os peões, ou Qh4, f5 e Bh6 contra o rei.'],
    ['bd7', 'Ele evita com ...Bd7', 'e4 c5 Nc3 Nc6 f4 d6 Nf3 g6 Bb5 Bd7 {Agora a troca não dobra peões.} d3 {Então não troque ainda.} Bg7 O-O a6 Bxc6 {Só agora, porque ele gastou um lance com ...a6.} Bxc6 Qe1 {Começa o ataque.}', 'Qh4, f5, Bh6 e Ng5: ataque direto ao rei.'],
    ['nd4', 'Ele evita com ...Nd4', 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4 {A melhor resposta dele.} Nxd4 {Troque.} cxd4 Ne2 {Ataca d4.} Nf6 e5 {Expulsa o cavalo com tempo.}', 'O-O, d3 e avanço na ala do rei. Lembre de não perder o bispo de b5 para ...a6 e ...Qa5.'],
    ['a6', 'Ele joga 2...a6', 'e4 c5 Nc3 a6 {Acabou o Bb5.} g3 {Plano B: bispo em g2.} Nc6 Bg2 g6 d3 Bg7 Be3 {Desenvolve e olha para c5.} d6 Qd2 {Prepara Bh6.}', 'Nge2 ou Nf3, roque e escolha: f4 na ala do rei ou d4 no centro.'],
    ['e6', 'Ele joga 2...e6 e ...d5', 'e4 c5 Nc3 e6 g3 {Mesmo plano B.} d5 exd5 exd5 Bg2 {Mira d5.} Nf6 d3 Be7 Nge2 {Deixa a diagonal do bispo aberta.} O-O O-O', 'O peão de d5 é o alvo: Bg5 e Nf4 atacam essa casa.']
  ]
},
{
  id: 'escocesa', nome: 'Abertura Escocesa', quando: 'Você de brancas: 1.e4 e5 2.Nf3 Nc6 3.d4', cor: 'w',
  artigo: 'https://www.chess.com/pt-BR/article/view/aprenda-a-abertura-escocesa', video: 'https://www.youtube.com/watch?v=O-tCVdYA-5A',
  ideia: 'Uma segunda arma contra 1...e5, mais aberta que a do Bispo. Troque o peão central, desenvolva rápido e, quase sempre, faça o roque grande.',
  linhas: [
    ['troca', '4...Nxd4, a troca apressada', 'e4 e5 Nf3 Nc6 d4 {Abre o centro já.} exd4 Nxd4 Nxd4 {Parece natural, mas ajuda você.} Qxd4 {A dama no centro não pode mais ser atacada pelo cavalo de c6.} d6 Nc3 Nf6 Bg5 {Crava o cavalo.} Be7 O-O-O {Torre direto na coluna d.}', 'f4 e e5 abrem tudo. Você tem mais espaço e peças mais rápidas.'],
    ['troca-c5', '4...Nxd4 com ...c5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4 Qxd4 c5 {Ataca a dama, mas entrega a casa d5 para sempre.} Qe3 Nf6 Nc3 d6 Be2 {Tira o pulo ...Ng4, que atacaria a dama.}', 'Leve um cavalo para d5. O peão de d6 fica atrasado e vira alvo.'],
    ['d6', '4...d6, o jogo passivo', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 d6 {Ele não incomoda ninguém.} Nc3 Nf6 Be3 Be7 Qd2 {Abre caminho para o roque.} O-O O-O-O', 'Roques opostos: f3, g4 e h4 contra o rei dele.'],
    ['bc5', '4...Bc5, a linha clássica', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {Ataca o cavalo.} Nb3 {Sai atacando o bispo.} Bb6 Nc3 Nf6 Qe2 {Prepara o roque grande.} O-O Bg5 {Cravada incômoda.} d6 O-O-O', 'Nd5 aproveita a cravada. Se ele jogar ...h6, recue o bispo e mantenha a pressão.'],
    ['bb4', '4...Bb4+, o xeque', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bb4+ c3 {Bloqueia ganhando tempo.} Bc5 Be3 {Sustenta o cavalo.} Bb6 Nd2 {Protege e4.} Nf6 Bd3', 'Roque pequeno e centro forte com o apoio de c3.'],
    ['nf6', '4...Nf6 com 6.Qe2', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 {Ataca e4.} Nxc6 {Troque antes de defender.} bxc6 Qe2 {Defende e4 e prepara o roque grande.} d6 Nc3 Be7 Be3 O-O O-O-O', 'Os peões dele estão quebrados. Avance f4 e use a coluna d.'],
    ['nf6-d5', '4...Nf6 com ...d5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 Qe2 d5 {Ele abre com o seu rei no centro.} exd5+ {Captura com xeque.} Be7 dxc6 {Peão a mais.}', 'Cuidado com o rei no centro: Nc3, Be3 e roque grande o quanto antes.'],
    ['nf6-dxc6', '4...Nf6 com ...dxc6', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 dxc6 {Retomou para o lado errado.} Qxd8+ {Ele perde o roque.} Kxd8 f3 {Defende e4 com calma.}', 'Final bom: você tem quatro peões contra três na ala do rei e pode criar um peão passado.'],
    ['qh4', 'Avançada: 4...Qh4, o truque', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 {Ataca e4. Nada de g3, que perderia o peão com xeque.} Nc3 Bb4 Be2 {Dê o peão de e4: seu desenvolvimento vale mais.} Qxe4 Nb5 {Ameaça Nxc7+, com garfo no rei e na torre.} Bxc3+ bxc3 Kd8 {Ele salva c7, mas perde o roque.} O-O', 'O rei dele está no centro: abra colunas com Re1, Bf4 e c4.'],
    ['g6', '4...g6', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 g6 Nc3 Bg7 Be3 {Sustenta d4.} d6 Qd2 {Prepara Bh6.} Nf6 O-O-O', 'Bh6 e h4-h5, igual ao ataque contra a Pirc.'],
    ['d6-2', 'Extra: 2...d6', 'e4 e5 Nf3 d6 d4 {O mesmo avanço.} exd4 Nxd4 Nf6 Nc3 Be7 Bf4 O-O Qd2', 'Roque grande e avance na ala do rei.'],
    ['petroff', 'Extra: 2...Nf6, a sua Petroff contra você', 'e4 e5 Nf3 Nf6 Nxe5 {Aceite o peão.} d6 Nf3 Nxe4 d4 {Centro primeiro.} d5 Bd3 {Ataca o cavalo.} Be7 O-O', 'Re1 e c4 atacam o cavalo de e4 e o peão de d5.']
  ]
}];
