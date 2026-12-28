"""Confere o repertório de site/aberturas-dados.js: lances legais, explicações e avaliação do Stockfish.

Uso: python tests/conferir_aberturas.py            (só regras, rápido)
     python tests/conferir_aberturas.py --motor    (também o Stockfish, ~30 s)
     python tests/conferir_aberturas.py --motor cochrane qh5    (Stockfish só nessas linhas)
"""
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import chess
import chess.engine

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
from treinador import config  # noqa: E402

LIMITE = 70  # centipeões que um lance do repertório pode ceder


def carregar():
    js = ("const fs=require('fs');const s=fs.readFileSync(process.argv[1],'utf8');"
          "process.stdout.write(JSON.stringify(new Function(s+';return ABERTURAS')()))")
    r = subprocess.run(["node", "-e", js, str(RAIZ / "site" / "aberturas-dados.js")], capture_output=True, check=True)
    return json.loads(r.stdout.decode("utf-8"))


def lances(texto):
    return re.sub(r"\{[^}]*\}", " ", texto).split()


def motor(item):
    ab, lid, sans = item
    cor = ab["cor"] == "w"
    ruins, b = [], chess.Board()
    with chess.engine.SimpleEngine.popen_uci(config.stockfish_path()) as e:
        lim = chess.engine.Limit(depth=16)
        nota = lambda i: i["score"].pov(cor).score(mate_score=2000)
        antes = e.analyse(b, lim)
        for san in sans:
            meu = b.turn == cor
            melhor = b.san(antes["pv"][0])
            b.push_san(san)
            depois = e.analyse(b, lim)
            if meu and nota(antes) - nota(depois) > LIMITE:
                ruins.append(f"{san} perde {nota(antes) - nota(depois)} (melhor {melhor})")
            antes = depois
        return ab["id"], lid, nota(antes), ruins


itens, ids, posicoes, falhas = [], set(), {}, []
for ab in carregar():
    for lid, nome, texto, plano in ab["linhas"]:
        chave = f"{ab['id']}:{lid}"
        if chave in ids:
            falhas.append(f"id repetido {chave}")
        ids.add(chave)
        sans, b = lances(texto), chess.Board()
        for san in sans:
            if (b.turn == chess.WHITE) == (ab["cor"] == "w"):
                pos = (ab["id"], b.epd())
                if posicoes.setdefault(pos, san) != san:
                    falhas.append(f"{chave}: na mesma posição, {san} e {posicoes[pos]}")
            try:
                if b.san(b.parse_san(san)) != san:
                    falhas.append(f"{chave}: escreva {b.san(b.parse_san(san))}, não {san}")
                b.push_san(san)
            except ValueError as e:
                falhas.append(f"{chave}: {e}")
                break
        if (b.turn == chess.WHITE) == (ab["cor"] == "w"):
            falhas.append(f"{chave}: a linha deve terminar com um lance seu")
        itens.append((ab, lid, sans))
print(f"{len(itens)} linhas lidas")
so = [a for a in sys.argv[1:] if not a.startswith("--")]
if so:
    itens = [i for i in itens if i[1] in so]
if "--motor" in sys.argv and not falhas:
    with ThreadPoolExecutor(6) as ex:
        for aid, lid, fim, ruins in ex.map(motor, itens):
            print(f"  {aid}:{lid:<12} {fim:+5}  {'; '.join(ruins) or 'ok'}")
            falhas += [f"{aid}:{lid}: {r}" for r in ruins] + ([f"{aid}:{lid}: termina mal ({fim})"] if fim < -80 else [])
print("\n".join(["FALHAS:"] + falhas) if falhas else "ok: repertório conferido")
sys.exit(bool(falhas))
