"""Baixa partidas da API pública do Chess.com (não precisa de login)."""
import datetime as dt
import io
import time

import chess.pgn
import requests

from . import config

API = "https://api.chess.com/pub/player/{u}/games/{a}/{m:02d}/pgn"
CABECALHO = {"User-Agent": "treinador-xadrez (uso pessoal)"}


def meses_recentes(n: int):
    hoje = dt.date.today()
    a, m = hoje.year, hoje.month
    for _ in range(n):
        yield a, m
        m -= 1
        if m == 0:
            a, m = a - 1, 12


def baixar(usuario: str = config.USUARIO, meses: int = config.MESES) -> int:
    """Salva um .pgn por mês em data/pgn. Retorna o total de partidas."""
    config.PASTA_PGN.mkdir(parents=True, exist_ok=True)
    total = 0
    for a, m in meses_recentes(meses):
        url = API.format(u=usuario.lower(), a=a, m=m)
        r = requests.get(url, headers=CABECALHO, timeout=30)
        if r.status_code == 404:
            continue
        r.raise_for_status()
        destino = config.PASTA_PGN / f"{a}-{m:02d}.pgn"
        destino.write_text(r.text, encoding="utf-8")
        n = r.text.count("[Event ")
        total += n
        print(f"  {a}-{m:02d}: {n} partidas")
        time.sleep(0.5)  # gentileza com a API
    return total


def ler_partidas(pastas=None):
    """Lê todas as partidas dos .pgn locais, filtrando pelos ritmos escolhidos."""
    pastas = pastas or [config.PASTA_PGN]
    vistos = set()
    for pasta in pastas:
        for arq in sorted(pasta.glob("*.pgn")):
            txt = arq.read_text(encoding="utf-8")
            f = io.StringIO(txt)
            while (jogo := chess.pgn.read_game(f)) is not None:
                h = jogo.headers
                link = h.get("Link", "")
                gid = link.rstrip("/").split("/")[-1] or h.get("Id") or f"{arq.stem}-{len(vistos)}"
                if gid in vistos:
                    continue
                if not ritmo_ok(h.get("TimeControl", "")):
                    continue
                vistos.add(gid)
                yield gid, jogo


def ritmo_ok(tc: str) -> bool:
    if not tc or tc == "-":
        return True
    if "/" in tc:
        return "daily" in config.RITMOS
    base = int(tc.split("+")[0])
    ritmo = "bullet" if base < 180 else "blitz" if base < 600 else "rapid"
    return ritmo in config.RITMOS
