"""Linhas especiais: quando o adversário sai do repertório na abertura e o Lucas responde mal, vira uma linha de treino.

Cada surpresa (a posição logo depois do lance novo dele) gera uma linha só, guardada em data/linhas.json.
Ela não muda mais depois de criada, porque o progresso do treino fica preso ao id.
"""
import hashlib
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor

import chess
import chess.engine

from . import config

GUARDADAS = config.RAIZ / "data" / "linhas.json"
JOGOS = config.RAIZ / "data" / "jogos.json"      # avaliação lance a lance das partidas com surpresa
JOGOS_POR_LINHA = 3
SAIDA = config.PASTA_SITE_DADOS / "linhas.json"
LANCES_SEUS = 4     # o erro precisa vir até o 4º lance seu depois da surpresa
DEPOIS = 3          # quantos lances seus a linha ensina a partir da correção
ACEITA = 70         # até aqui (centipeões) o lance que você jogou fica na linha
LIMITE = chess.engine.Limit(depth=16)


def posicao(b: chess.Board) -> str:
    return " ".join(b.fen().split()[:3])


def ler_repertorio() -> list:
    js = ("const fs=require('fs');process.stdout.write(JSON.stringify("
          "new Function(fs.readFileSync(process.argv[1],'utf8')+';return ABERTURAS')()))")
    r = subprocess.run(["node", "-e", js, str(config.RAIZ / "site" / "aberturas-dados.js")],
                       capture_output=True, check=True)
    return json.loads(r.stdout.decode("utf-8"))


def montar_livro(aberturas) -> dict:
    """cor -> posição -> {lance: nome da abertura}, para os lances dos dois lados."""
    livro = {"w": {}, "b": {}}
    for ab in aberturas:
        for linha in ab["linhas"]:
            b = chess.Board()
            for san in re.sub(r"\{[^}]*\}", " ", linha[2]).split():
                livro[ab["cor"]].setdefault(posicao(b), {}).setdefault(san, ab["nome"])
                b.push_san(san)
    return livro


def achar_surpresa(p, livro):
    """Primeiro lance dele fora do repertório, se você ainda estava dentro. Devolve (índice, chave, abertura)."""
    cor = "w" if p["cor"] == "brancas" else "b"
    b = chess.Board()
    for i, san in enumerate(p.get("inicio") or []):
        opcoes = livro[cor].get(posicao(b))
        if not opcoes:
            return None
        meu = b.turn == (cor == "w")
        b.push_san(san)
        if san in opcoes:
            continue
        if meu:
            return None
        if posicao(b) in livro[cor]:  # voltou ao repertório por outra ordem de lances
            continue
        return i, f"{cor} {posicao(b)}", next(iter(opcoes.values()))
    return None


def errou_logo(p, i) -> bool:
    cor_b = p["cor"] == "pretas"
    primeiro = i // 2 + (1 if cor_b else 2)  # número do seu lance seguinte
    return any(primeiro <= e["lance"] < primeiro + LANCES_SEUS for e in p["erros"])


def criar(p, i, livro, escolhas, engine):
    """Segue a partida até o lance ruim, troca pelo certo e completa com a melhor sequência."""
    cor = "w" if p["cor"] == "brancas" else "b"
    meu_lado = cor == "w"
    nota = lambda info: info["score"].pov(meu_lado).score(mate_score=2000)
    b, lances = chess.Board(), []

    def jogar(san):
        lances.append(san)
        b.push_san(san)

    for san in p["inicio"][:i + 1]:
        jogar(san)
    troca, seguindo, meus = None, True, 0
    while not b.is_game_over():
        info = engine.analyse(b, LIMITE)
        melhor = b.san(info["pv"][0])
        real = p["inicio"][len(lances)] if seguindo and len(lances) < len(p["inicio"]) else None
        if b.turn != meu_lado:
            seguindo = seguindo and real is not None
            jogar(real or melhor)
            continue
        fixo = next(iter(livro[cor].get(posicao(b), {})), None) or escolhas[cor].get(posicao(b))
        certo, perda = fixo or melhor, 0
        if real and real != certo:
            t = b.copy()
            t.push_san(real)
            depois = engine.analyse(t, LIMITE) if not t.is_game_over() else None
            perda = nota(info) - nota(depois) if depois else 0
            if perda <= ACEITA and not fixo:
                certo = real
            elif perda > ACEITA:
                troca = {"i": len(lances), "jogado": real, "perda": perda, "castigo": sans(t, depois["pv"][:8])}
        if certo != real:
            seguindo = False
        if not troca and (not seguindo or meus >= LANCES_SEUS):
            return None  # não havia erro claro para corrigir
        escolhas[cor][posicao(b)] = certo
        jogar(certo)
        meus += 1
        if troca and len(lances) > troca["i"] + 2 * (DEPOIS - 1):
            break
    if not troca:
        return None
    if len(lances) % 2 != (1 if meu_lado else 0):
        lances.pop()
    return {"cor": cor, "lances": lances, "novo": i, "troca": troca}


def sans(b, pv):
    b, saida = b.copy(), []
    for mv in pv:
        saida.append(b.san(mv))
        b.push(mv)
    return saida


def avaliar_partida(p) -> dict:
    """Nota (centipeões, do seu lado) antes do 1º lance e depois de cada um, e o melhor lance em cada posição."""
    lado, b = p["cor"] == "brancas", chess.Board()
    notas, melhor = [], []
    with chess.engine.SimpleEngine.popen_uci(config.stockfish_path()) as e:
        for san in [None, *p["todos"]]:
            if san:
                b.push_san(san)
            if b.is_game_over():
                notas.append((-1500 if b.turn == lado else 1500) if b.is_checkmate() else 0)
                break
            i = e.analyse(b, chess.engine.Limit(depth=config.PROFUNDIDADE))
            notas.append(max(-1500, min(1500, i["score"].pov(lado).score(mate_score=10000))))
            melhor.append(b.san(i["pv"][0]))
    return {"lances": p["todos"], "notas": notas, "melhor": melhor}


def contar_jogos(lista, partidas):
    """Põe em cada linha a partida que a gerou e depois as mais recentes em que a surpresa apareceu."""
    guardados = json.loads(JOGOS.read_text(encoding="utf-8")) if JOGOS.exists() else {}
    por_id = {p["id"]: p for p in partidas}
    for x in lista:
        x["jogos"].sort(key=lambda g: por_id[g]["link"] != x["partida"]["link"])
        x["jogos"] = x["jogos"][:JOGOS_POR_LINHA]
    faltam = [g for x in lista for g in x["jogos"] if g not in guardados and por_id[g].get("todos")]
    with ThreadPoolExecutor(4) as ex:
        guardados.update(zip(faltam, ex.map(lambda g: avaliar_partida(por_id[g]), faltam)))
    JOGOS.write_text(json.dumps(guardados, ensure_ascii=False), encoding="utf-8")
    for x in lista:
        x["jogos"] = [{"id": g, **guardados[g]} for g in x["jogos"] if g in guardados]


def atualizar(partidas) -> list:
    try:
        livro = montar_livro(ler_repertorio())
    except (OSError, subprocess.CalledProcessError) as e:
        print(f"Linhas dos seus jogos: ficaram como estavam (não consegui ler o repertório: {e}).")
        return []
    feitas = json.loads(GUARDADAS.read_text(encoding="utf-8")) if GUARDADAS.exists() else {}
    escolhas = {"w": {}, "b": {}}
    for x in (v for k, v in feitas.items() if k != "_sem"):
        b = chess.Board()
        for n, san in enumerate(x["lances"]):
            if n > x["novo"] and b.turn == (x["cor"] == "w"):
                escolhas[x["cor"]].setdefault(posicao(b), san)
            b.push_san(san)

    vistas, novas, engine = {}, 0, None
    try:
        for p in sorted(partidas, key=lambda p: (p["data"], p.get("hora", ""), p["id"])):
            s = achar_surpresa(p, livro)
            if not s:
                continue
            i, chave, nome = s
            v = vistas.setdefault(chave, {"vezes": 0, "abertura": nome, "jogos": []})
            v["vezes"] += 1
            v["data"] = p["data"]
            v["jogos"] = [p["id"], *v["jogos"]]
            if feitas.get(chave) or not errou_logo(p, i) or p["id"] in feitas.get("_sem", []):
                continue
            engine = engine or chess.engine.SimpleEngine.popen_uci(config.stockfish_path())
            linha = criar(p, i, livro, escolhas, engine)
            if not linha:
                feitas.setdefault("_sem", []).append(p["id"])
                continue
            feitas[chave] = {"id": hashlib.md5(chave.encode()).hexdigest()[:8], **linha,
                             "partida": {"data": p["data"], "link": p["link"]}}
            novas += 1
    finally:
        if engine:
            engine.quit()
    GUARDADAS.write_text(json.dumps(feitas, ensure_ascii=False, indent=1), encoding="utf-8")
    # Só as que continuam fora do repertório; as mais repetidas e recentes primeiro.
    lista = [{**feitas[k], **v} for k, v in vistas.items() if feitas.get(k)]
    lista.sort(key=lambda x: (x["vezes"], x["data"]), reverse=True)
    contar_jogos(lista, partidas)
    SAIDA.write_text(json.dumps(lista, ensure_ascii=False), encoding="utf-8")
    print(f"Linhas dos seus jogos: {len(lista)} ({novas} novas).")
    return lista
