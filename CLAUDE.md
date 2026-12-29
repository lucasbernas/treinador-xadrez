# Treinador de xadrez do Lucas

Projeto pessoal de treino de xadrez. O usuário é **TankeKnight** (antes lucasbernas) no Chess.com (rápido de 10 min, rating ~450–600 em dez/2026). Responda sempre em **português**, de forma curta e direta.

## Como o projeto funciona
- `python -m treinador atualizar`: baixa as partidas pela API pública do Chess.com, analisa as novas com o Stockfish (cache em `data/cache/`) e gera `site/data/*.json`.
- `python -m treinador atualizar --offline --pgn tests/exemplo`: roda sem internet, com as 12 partidas de exemplo.
- `python -m treinador raio-x`: mostra o raio-X no terminal.
- `python -m treinador audio`: gera os áudios da aba Ouvir (`edge-tts`, vozes Thalita e Antonio): aulas, regras e resumo da última partida.
- `python -m treinador servir`: abre o app em http://localhost:8000.
- `site/` é o app mobile (PWA, HTML/JS puro, sem build). As bibliotecas ficam em `site/vendor/`.
- `.github/workflows/atualizar.yml` roda tudo 4 vezes por dia (06:17, 12:17, 18:17 e 23:17) e publica no GitHub Pages.

## Aberturas
- Repertório em `site/aberturas-dados.js`, baseado nos artigos e vídeos do GM Krikor: de brancas, Abertura do Bispo, Escocesa, Siciliana Fechada e linhas contra Caro-Kann, Francesa e outras (estas conferidas no Stockfish, não vêm todas dele); de pretas, Petroff e 1...e5 contra 1.e4; ...d5, ...e6 e ...a6 contra 1.d4. O que não vem dele está marcado como "Extra".
- O treino fica em `site/aberturas.js`; o progresso usa ids `ab:` dentro do mesmo progresso sincronizado.
- **"E se?"** (`site/ese.js`): pausa a linha (ou, na aba Treinar, o problema já resolvido e a revisão), deixa testar lances dos dois lados e explica com o Stockfish do próprio navegador (`site/motor.js`, arquivos em `site/vendor/stockfish-*`, licença GPLv3). As frases vêm de regras em `site/explicar.js`, sem IA.
- **Surpresas dos seus jogos**: `treinador/desvios.py` cria uma linha quando o adversário sai do repertório e o Lucas erra até 4 lances depois. Ficam em `data/linhas.json` e não mudam depois de criadas (o progresso usa o id). Precisa do Node para ler o repertório.
- **"Ver como foi no jogo"** (`site/historia.js`): no fim da linha especial, conta a partida em passos. Usa a avaliação lance a lance guardada em `data/jogos.json`.
- Teste dessas três coisas: `node tests/testar_ese.js` (`--ver` mostra os textos).
- Depois de mudar uma linha, rode `python tests/conferir_aberturas.py --motor` e `node tests/testar_aberturas.js`.
- Ao mudar qualquer arquivo do app, aumente a versão em `site/sw.js`.

## Áudios (aba Ouvir)
- Os textos ficam em `treinador/aulas/*.txt` (1ª linha título, 2ª subtítulo, depois o texto). São para ouvir dirigindo: explique ideias, não dite lances nem posições. Se uma ideia do repertório mudar, mude a aula também.
- O resumo da última partida sai de `treinador/audio.py` e é refeito a cada publicação (não vai para o git). O texto enviado à voz não leva nomes de jogadores.
- Duas vozes (`VOZES` em `treinador/audio.py`), escolhidas na aba Ouvir. A Thalita, padrão, adivinha o idioma frase a frase: não deixe palavra sozinha que exista em outra língua ("Capture.", "Lance sete."); junte com a frase vizinha.
- Se uma voz falhar, o resumo toca na outra e a aula fica com a gravação anterior.
- Depois de mexer: `python tests/testar_audio.py` e `python -m treinador audio`.

## Categorias de erro (o coração do projeto)
Definidas em `treinador/analisar.py`:
- `captura_perdida`: o melhor lance capturava ou dava xeque e ele não viu. **É o erro nº 1 dele.**
- `ameaca_perdida`: depois do lance dele, o adversário tinha captura ou xeque.
- `mate_perdido` / `mate_sofrido`
- `posicional`
Também por partida: roque até o lance 12, derrota por tempo, erros de abertura repetidos.

## Regras que o Lucas já aprendeu (cobre quando ele repetir o erro)
1. Checklist a cada lance: o que ele ameaça? Alguma peça minha está atacada? Posso capturar ou dar xeque?
2. Contra xeque: capturar quem dá o xeque, bloquear, fugir (nessa ordem).
3. Peão também captura.
4. Brancas: 1.e4 e5 2.Bc4 Nf6 3.d3 d5 → 4.exd5.
5. Pretas: peão em e5 e as brancas jogam d4 → exd4.
6. Se o adversário joga ...f6 cedo: Qh5+ costuma ser forte. Nada de xadrez da esperança.
7. Rocar até o lance 10 e abrir casa de fuga para o rei.
8. Perdeu 2 seguidas, parar por hoje.

Perfil completo e histórico: `docs/perfil.md`. Situação atual e como continuar em outro PC: `HANDOFF.md`.

## Ao explicar uma partida
- Escolha os 2 a 4 momentos decisivos (use `data/cache/<id>.json`, que já tem os erros classificados).
- Diga o que ele jogou, o que era melhor e por quê, em linguagem simples.
- Termine com 1 ou 2 lições concretas.
- Seja honesto: elogie o que foi bom, sem inflar.

## Ao mexer no código
- Mantenha o app sem etapa de build (HTML/JS puro) e funcionando bem no celular.
- Depois de mudar a análise, rode `python -m treinador atualizar --offline --pgn tests/exemplo --forcar` e confira o raio-X.
