# Treinador de xadrez

Seu treinador pessoal: puxa suas partidas do Chess.com, analisa cada uma no Stockfish, classifica seus erros (capturas que passaram, ameaças que passaram, mates…), transforma os erros em problemas com repetição espaçada e mostra sua evolução semana a semana. Funciona no celular como um app.

## 1. Rodar no computador (5 minutos)

Precisa de Python 3.10+ e do Stockfish:
- **Windows:** baixe em https://stockfishchess.org/download/ e defina `STOCKFISH_PATH` com o caminho do `.exe`
- **Mac:** `brew install stockfish`
- **Linux:** `sudo apt install stockfish`

```bash
pip install -r requirements.txt
python -m treinador atualizar      # baixa, analisa e gera o app
python -m treinador servir         # abre em http://localhost:8000
```

A primeira análise leva cerca de 4 segundos por partida. Depois, só as novas são analisadas. As 12 partidas de dezembro já vêm analisadas em `data/cache/`.

Para testar sem internet: `python -m treinador atualizar --offline --pgn tests/exemplo`

## 2. Usar com o Claude Code

Abra a pasta no Claude Code. O `CLAUDE.md` já explica o projeto e o seu perfil. Comandos prontos:
- `/analisar`: analisa a partida mais recente e explica os momentos decisivos
- `/raio-x`: compara seus erros das últimas semanas com os anteriores
- `/treino`: monta o treino de hoje

Também dá para pedir em linguagem normal: "adicione um filtro por abertura no app", "mostre só os erros graves", etc.

## 3. Colocar online e usar no celular (grátis)

O GitHub roda a análise 4 vezes por dia, sozinho, e publica o app num endereço fixo.

1. Crie uma conta em https://github.com e um repositório novo (por exemplo `treinador-xadrez`). O GitHub Pages grátis exige repositório **público**. Só suas partidas públicas do Chess.com ficam visíveis, nada pessoal.
2. Envie esta pasta para o repositório. O Claude Code faz isso: peça "suba este projeto para o meu GitHub".
3. No repositório, abra **Settings → Pages → Source** e escolha **GitHub Actions**.
4. Em **Actions → Atualizar treinador**, clique em **Run workflow** para a primeira execução.
5. Pronto: o app fica em `https://SEU-USUARIO.github.io/treinador-xadrez/` e se atualiza às 06:17, 12:17, 18:17 e 23:17.

**No celular:** abra o endereço no navegador e escolha "Adicionar à tela inicial". Ele vira um ícone como um app e funciona até sem internet.

> **Progresso em todos os aparelhos:** em Ajustes (botão no alto do app), crie uma chave do GitHub só com a permissão "gist" e cole em cada aparelho. O progresso fica num Gist secreto da sua conta e sincroniza sozinho. Sem isso, ele fica salvo só no aparelho (dá para usar "Exportar progresso" e "Importar").

## Configurações

Em `treinador/config.py` ou por variáveis de ambiente:

| Variável | Padrão | O que faz |
|---|---|---|
| `CHESS_USUARIO` | TankeKnight | seu usuário no Chess.com |
| `PROFUNDIDADE` | 14 | profundidade do Stockfish |
| `MESES` | 3 | quantos meses buscar |
| `RITMOS` | rapid | rapid, blitz, bullet, daily (separados por vírgula) |

## Estrutura

```
treinador/       análise (buscar, analisar, descrever, montar)
site/            o app (index.html, app.js, PWA)
data/pgn/        partidas baixadas
data/cache/      análises já feitas
docs/perfil.md   seu perfil e as regras que você já aprendeu
.claude/         comandos do Claude Code
.github/         automação diária
```
