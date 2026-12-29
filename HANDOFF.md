# Handoff: Treinador de xadrez

Atualizado em 29/12/2026. Leia junto com `CLAUDE.md` (regras do projeto) e `docs/perfil.md` (perfil do Lucas).

**Para retomar no Claude Code:** abra esta pasta e diga "leia o HANDOFF.md e continue".

## Onde está
- App no ar: https://lucasbernas.github.io/treinador-xadrez/
- Repositório (público): https://github.com/lucasbernas/treinador-xadrez, branch `main`
- O GitHub Actions analisa as partidas novas e publica todo dia às 06:17, 12:17, 18:17 e 23:17 (o GitHub pode atrasar ou pular um horário), e também a cada push.

## Situação agora
Versão no ar: **v12** (29/12), com tudo publicado.
- **Treinar:** problemas com repetição espaçada, varredura das capturas e xeques que valem a pena (os que entregam material aparecem em cinza, com o motivo), captura relâmpago de 3 minutos com recorde e revisão dos momentos decisivos da última partida.
- **Aberturas:** 66 linhas em 6 blocos, próxima linha nova em destaque e aviso de onde as partidas saíram do repertório. Linha já aprendida e errada em partida volta para a revisão do dia.
- **E se?:** dentro de uma linha, ou em um problema ou revisão depois de resolvido, testa outro lance seu ou dele. O Stockfish roda no próprio aparelho (também sem internet, depois da primeira vez) e o app explica em frases prontas, com plano e o botão "Copiar pergunta" para levar a dúvida ao Claude.
- **Surpresas dos seus jogos:** quando o adversário sai do repertório e o Lucas erra logo depois, nasce uma linha de treino. Começou com 19. No fim da linha, "Ver como foi no jogo" conta a partida: a surpresa, o erro, se ele aproveitou, como terminou e uma lição.
- **Ouvir:** 6 aulas, as 8 regras, resumo falado da última partida e 7 podcasts. Os áudios podem ser guardados no aparelho e tocam sem internet.
- **Geral:** layout próprio para computador (a partir de 1100 px), sequência de dias, tabuleiros, sons, uso offline, sincronização por Gist e volta de onde parou.

O "E se?" responde rápido no celular dele (confirmado em 29/12). **Falta confirmar com o Lucas:** se os áudios continuam tocando no celular dele com a tela apagada e se um puxa o outro. No computador, inclusive sem internet, funcionou.

## Continuar no PC de casa
1. Espere o Google Drive terminar de sincronizar. **Não trabalhe nos dois PCs ao mesmo tempo:** a pasta `.git` está dentro do Drive e pode se corromper. Se isso acontecer, clone o repositório em uma pasta nova, fora do Drive.
2. Instale o que faltar: Python 3.10+, Git, Node (para os testes e para criar as linhas dos seus jogos) e o Stockfish (`winget install Stockfish.Stockfish`).
3. Defina `STOCKFISH_PATH` com o caminho completo do `.exe` do Stockfish. Essa variável não vem com a pasta.
4. Nesta pasta:
   ```powershell
   pip install -r requirements.txt
   git pull
   python -m treinador servir
   ```
   O app abre em http://localhost:8000.
5. Para publicar, faça login no GitHub nesse PC (o Git abre o navegador no primeiro push).
6. Para ver seu progresso no navegador novo: Ajustes > Progresso em todos os aparelhos > cole uma chave do GitHub só com a permissão "gist". A chave nunca deve ir para esta pasta.

## Como publicar uma mudança
1. Aumente a versão em `site/sw.js` (`treinador-vN`) e inclua arquivos novos na lista `SHELL`. Sem isso, os aparelhos ficam na versão antiga.
2. Rode os testes:
   ```powershell
   node tests/testar_sync.js
   node tests/testar_varredura.js
   node tests/testar_aberturas.js
   node tests/testar_revisao.js
   node tests/testar_ese.js
   python tests/testar_audio.py
   python tests/conferir_aberturas.py --motor
   ```
   O último leva cerca de 1 minuto e só é necessário se as linhas de abertura mudaram.
3. Faça o `git commit` e depois:
   ```powershell
   git fetch
   git merge -X theirs origin/main
   git push
   ```
   O robô do GitHub também faz commits, a cada publicação. Use merge, não `pull --rebase`: no Drive, o rebase já travou no meio (saída: `git rebase --abort`).
4. O site atualiza em poucos minutos. Mudou só documentação? Ponha `[skip ci]` na mensagem do commit para não publicar à toa.

## Áudios
- Os textos das aulas ficam em `treinador/aulas/*.txt`. Depois de mudar, rode `python -m treinador audio` e faça commit do MP3 novo: o nome do arquivo muda junto com o texto.
- O resumo da partida é gerado pelo GitHub a cada publicação e não vai para o git. Neste PC, `python -m treinador audio` gera o seu.
- A voz (`edge-tts`, da Microsoft, gratuita e sem chave) às vezes não responde. São 5 tentativas por pedaço; se falhar, o app usa a outra voz ou a gravação anterior da aula.

## Mapa do app (`site/`)
| Arquivo | O que faz |
|---|---|
| `app.js` | núcleo: problemas, tabuleiro, arrastar, evolução, partidas |
| `aberturas.js` / `aberturas-dados.js` | treino de aberturas / as linhas e explicações |
| `ese.js` / `explicar.js` / `motor.js` | "E se?" e linhas dos seus jogos / frases / Stockfish no navegador |
| `historia.js` | "Ver como foi no jogo" e placar dos seus jogos em cada linha |
| `varredura.js` | marcar capturas e xeques que valem a pena (`valeAPena`: trocas na casa do lance, ou solução do problema); sequência de dias |
| `revisao.js` | revisão da partida e comparação com o repertório |
| `relampago.js` | captura relâmpago de 3 minutos (recorde em `x:relampago`) |
| `ouvir.js` | aba Ouvir: áudios, guardar no aparelho e podcasts |
| `tela.js` | salva e restaura onde ele parou (vale por 12 horas) |
| `ajustes.js` | tabuleiros e sons |
| `sync.js` | sincronização por Gist secreto |
| `sw.js` | uso offline e versão |

## Decisões já tomadas
- Sem etapa de build: HTML e JS puros.
- O progresso das aberturas fica junto com o dos problemas, com ids `ab:`, para sincronizar sem mudar o formato.
- Aberturas baseadas no GM Krikor. A defesa contra 1.e4 é 1...e5 com Petroff, e não a Francesa que ele recomenda, porque é o que o Lucas já joga.
- Artigos pessoais vão em `docs/artigos/`, que não é publicada.

## Cuidados
- O usuário do Chess.com é TankeKnight (antes lucasbernas).
- Rodar `atualizar` com `--pgn tests/exemplo` nesta pasta conta 12 partidas em dobro, porque os ids da API mudaram. Se fizer isso para testar, não publique os dados gerados.
- O disco do Drive é lento: comandos do git podem demorar.
- O navegador embutido do Claude não instala o `sw.js` do site publicado. Teste o uso offline em localhost ou em um Edge/Chrome de verdade.
- A "última partida" do app pode estar algumas horas atrasada: os dados só atualizam nos 4 horários do dia, em um push ou pelo botão "Run workflow" no GitHub.

## Ideias para depois (nada combinado)
- Mostrar em Evolução o aproveitamento por abertura.
