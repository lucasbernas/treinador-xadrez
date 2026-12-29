"""Uso:
  python -m treinador atualizar            baixa partidas novas, analisa e gera o app
  python -m treinador atualizar --offline  só analisa os .pgn que já estão em data/pgn
  python -m treinador raio-x               mostra o raio-X no terminal
  python -m treinador audio                gera os áudios (aulas e resumo da última partida)
  python -m treinador servir               abre o app em http://localhost:8000
"""
import argparse
import http.server
import json
import os
from functools import partial

from . import analisar, buscar, config, desvios, montar


def cmd_atualizar(a):
    if not a.offline:
        print(f"Buscando partidas de {config.USUARIO} ({a.meses} meses)...")
        buscar.baixar(meses=a.meses)
    pastas = [config.PASTA_PGN] + ([__import__("pathlib").Path(a.pgn)] if a.pgn else [])
    partidas = list(buscar.ler_partidas(pastas))
    print(f"{len(partidas)} partidas ({','.join(config.RITMOS)}). Analisando as novas...")
    res = analisar.analisar_todas(partidas, forcar=a.forcar)
    resumo = montar.montar(res)
    desvios.atualizar(res)
    mostrar(resumo)


def mostrar(r):
    print(f"\n{r['usuario']}: {r['total_partidas']} partidas | "
          f"{r['vitorias']}V {r['derrotas']}D {r['empates']}E")
    print("Raio-X (erros por partida):")
    for x in r["raio_x"]:
        print(f"  {x['nome']:<28} {x['por_partida']:>4}  (em {x['partidas_com']} partidas)")
    print(f"  Sem roque até o lance 12: {r['sem_roque']} | Derrotas por tempo: {r['por_tempo']}")
    for rep in r["aberturas_repetidas"]:
        print(f"  Erro de abertura repetido {rep['vezes']}x: jogou {rep['jogado']}, o certo é {rep['melhor']}")


def cmd_raio_x(a):
    p = config.PASTA_SITE_DADOS / "resumo.json"
    if not p.exists():
        raise SystemExit("Rode primeiro: python -m treinador atualizar")
    mostrar(json.loads(p.read_text(encoding="utf-8")))


def cmd_audio(a):
    from . import audio  # só aqui: o resto do projeto funciona sem a voz instalada
    audio.gerar()


def cmd_servir(a):
    handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(config.RAIZ / "site"))
    with http.server.ThreadingHTTPServer(("", a.porta), handler) as s:
        print(f"App em http://localhost:{a.porta}  (Ctrl+C para sair)")
        s.serve_forever()


def main():
    p = argparse.ArgumentParser(prog="treinador")
    sub = p.add_subparsers(dest="cmd", required=True)
    at = sub.add_parser("atualizar")
    at.add_argument("--offline", action="store_true")
    at.add_argument("--forcar", action="store_true", help="reanalisa tudo")
    at.add_argument("--meses", type=int, default=config.MESES)
    at.add_argument("--pgn", help="pasta extra com arquivos .pgn")
    at.set_defaults(f=cmd_atualizar)
    sub.add_parser("raio-x").set_defaults(f=cmd_raio_x)
    sub.add_parser("audio").set_defaults(f=cmd_audio)
    sv = sub.add_parser("servir")
    sv.add_argument("--porta", type=int, default=8000)
    sv.set_defaults(f=cmd_servir)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
