"""Configurações do Treinador. Edite USUARIO ou use variáveis de ambiente."""
import os
import shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

USUARIO = os.environ.get("CHESS_USUARIO", "TankeKnight")

# Profundidade do Stockfish. 14 é rápido e já pega os erros do seu nível.
PROFUNDIDADE = int(os.environ.get("PROFUNDIDADE", "14"))

# Quantos meses para trás buscar na API do Chess.com.
MESES = int(os.environ.get("MESES", "3"))

# Só partidas destes ritmos (rapid, blitz, bullet, daily).
RITMOS = os.environ.get("RITMOS", "rapid").split(",")

# Pastas
PASTA_PGN = RAIZ / "data" / "pgn"
PASTA_CACHE = RAIZ / "data" / "cache"
PASTA_SITE_DADOS = RAIZ / "site" / "data"

# Limites (em centipeões, do ponto de vista de quem jogou)
ERRO_GRAVE = 300   # "blunder"
ERRO = 150         # "mistake"
TOLERANCIA_SOLUCAO = 40  # lances alternativos aceitos no problema


def stockfish_path() -> str:
    for c in (os.environ.get("STOCKFISH_PATH"), shutil.which("stockfish"), "/usr/games/stockfish",
              "/opt/homebrew/bin/stockfish", "/usr/local/bin/stockfish"):
        if c and Path(c).exists():
            return c
    raise SystemExit(
        "Stockfish não encontrado. Instale (Mac: brew install stockfish | "
        "Ubuntu: sudo apt install stockfish | Windows: baixe em stockfishchess.org) "
        "ou defina STOCKFISH_PATH."
    )
