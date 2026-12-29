"""Analisa cada partida com o Stockfish e classifica os erros nas categorias do Lucas.

Categorias (por lance errado):
  mate_perdido     - você tinha mate forçado e não jogou
  captura_perdida  - o melhor lance ganhava material (captura/xeque) e você não viu
  ameaca_perdida   - depois do seu lance, ele tinha uma captura ou mate que você não viu
  mate_sofrido     - seu lance permitiu mate
  posicional       - perdeu avaliação sem tática direta

Por partida: roque até o lance 12, tempo que sobrou no relógio, perda por tempo.
"""
import json
import re

import chess
import chess.engine

from . import config
from .descrever import explicar

MATE = 1500


def cp(score: chess.engine.PovScore, cor: bool) -> int:
    v = score.pov(cor).score(mate_score=10000)
    return max(-MATE, min(MATE, v))


def eh_mate_a_favor(score, cor):
    s = score.pov(cor)
    return s.is_mate() and s.mate() > 0


def ganha_material(board: chess.Board, mv: chess.Move) -> bool:
    return board.is_capture(mv) or board.gives_check(mv)


RELOGIO = re.compile(r"\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]")


def segundos(comentario: str):
    m = RELOGIO.search(comentario or "")
    if not m:
        return None
    h, mi, s = m.groups()
    return int(h) * 3600 + int(mi) * 60 + float(s)


def comentario(no):
    c = getattr(no, "comments", None)
    if c is not None:
        return " ".join(c)
    return getattr(no, "comment", "")


def analisar_partida(gid: str, jogo, engine, usuario: str) -> dict:
    h = jogo.headers
    eu_brancas = h.get("White", "").lower() == usuario.lower()
    cor = chess.WHITE if eu_brancas else chess.BLACK
    adversario = h.get("Black") if eu_brancas else h.get("White")
    res = h.get("Result", "*")
    if res == "1/2-1/2":
        resultado = "empate"
    elif (res == "1-0") == eu_brancas and res != "*":
        resultado = "vitoria"
    else:
        resultado = "derrota"
    termino = h.get("Termination", "")
    limite = chess.engine.Limit(depth=config.PROFUNDIDADE)

    board = jogo.board()
    info = engine.analyse(board, limite)
    erros, rocou, tempo_final, tempo_inicial = [], False, None, None
    tc = h.get("TimeControl", "")
    if tc and tc != "-" and "/" not in tc:
        tempo_inicial = int(tc.split("+")[0])

    no = jogo
    lance_n = 0
    while no.variations:
        prox = no.variation(0)
        mv = prox.move
        meu = board.turn == cor
        antes = info
        san = board.san(mv)
        fen_antes = board.fen()
        if meu:
            lance_n = board.fullmove_number
            if board.is_castling(mv) and lance_n <= 12:
                rocou = True
            t = segundos(comentario(prox))
            if t is not None:
                tempo_final = t
        b_antes = board.copy()
        board.push(mv)
        if board.is_game_over():
            break
        info = engine.analyse(board, limite)

        if meu:
            v_antes = cp(antes["score"], cor)
            v_depois = cp(info["score"], cor)
            perda = v_antes - v_depois
            melhor = antes.get("pv", [None])[0]
            if perda >= config.ERRO and melhor and melhor != mv:
                resposta = info.get("pv", [None])[0]
                if eh_mate_a_favor(antes["score"], cor):
                    cat = "mate_perdido"
                elif info["score"].pov(cor).is_mate() and info["score"].pov(cor).mate() < 0:
                    cat = "mate_sofrido"
                elif ganha_material(b_antes, melhor):
                    cat = "captura_perdida"
                elif resposta and ganha_material(board, resposta):
                    cat = "ameaca_perdida"
                else:
                    cat = "posicional"
                erro = {
                    "lance": lance_n,
                    "jogado": san,
                    "melhor": b_antes.san(melhor),
                    "melhor_uci": melhor.uci(),
                    "linha": b_antes.variation_san(antes.get("pv", [])[:5]),
                    "resposta": board.san(resposta) if resposta else None,
                    "antes": v_antes,
                    "depois": v_depois,
                    "perda": perda,
                    "grave": perda >= config.ERRO_GRAVE,
                    "categoria": cat,
                    "abertura": lance_n <= 10,
                    "fen": fen_antes,
                }
                erro["explicacao"] = explicar(erro, b_antes, melhor, mv, board, resposta)
                erros.append(erro)
        no = prox

    # Problemas: posições dos erros, com lances alternativos aceitos
    for e in erros:
        b = chess.Board(e["fen"])
        multi = engine.analyse(b, limite, multipv=3)
        top = cp(multi[0]["score"], cor)
        aceitos = []
        for linha in multi:
            if linha.get("pv") and top - cp(linha["score"], cor) <= config.TOLERANCIA_SOLUCAO:
                aceitos.append(linha["pv"][0].uci())
        e["aceitos"] = aceitos or [e["melhor_uci"]]

    return {
        "id": gid,
        "link": h.get("Link", ""),
        "data": h.get("UTCDate", h.get("Date", "")).replace(".", "-"),
        "cor": "brancas" if eu_brancas else "pretas",
        "adversario": adversario,
        "meu_rating": int(h.get("WhiteElo" if eu_brancas else "BlackElo", 0) or 0),
        "rating_adv": int(h.get("BlackElo" if eu_brancas else "WhiteElo", 0) or 0),
        "resultado": resultado,
        "termino": termino,
        "abertura": h.get("ECOUrl", "").rstrip("/").split("/")[-1].replace("-", " ") or h.get("Opening", ""),
        "lances": board.fullmove_number,
        "rocou_ate_12": rocou,
        "perdeu_por_tempo": resultado == "derrota" and "time" in termino.lower(),
        "tempo_final": tempo_final,
        "tempo_inicial": tempo_inicial,
        "erros": erros,
    }


def analisar_todas(partidas, usuario=config.USUARIO, forcar=False):
    """Analisa e guarda em cache (data/cache/<id>.json). Só analisa partidas novas."""
    config.PASTA_CACHE.mkdir(parents=True, exist_ok=True)
    resultados = []
    engine = None

    def guardar(r, jogo):
        # Vêm do PGN, então valem também para análises antigas em cache.
        b = jogo.board()
        todos = []
        for mv in jogo.mainline_moves():
            todos.append(b.san(mv))
            b.push(mv)
        r["inicio"], r["todos"] = todos[:20], todos  # "todos" só é usado em desvios.py, não vai para o app
        r["hora"] = jogo.headers.get("UTCTime", "")
        resultados.append(r)

    try:
        for gid, jogo in partidas:
            arq = config.PASTA_CACHE / f"{gid}.json"
            if arq.exists() and not forcar:
                guardar(json.loads(arq.read_text(encoding="utf-8")), jogo)
                continue
            if engine is None:
                engine = chess.engine.SimpleEngine.popen_uci(config.stockfish_path())
            print(f"  analisando {gid} ...", flush=True)
            r = analisar_partida(gid, jogo, engine, usuario)
            arq.write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding="utf-8")
            guardar(r, jogo)
    finally:
        if engine:
            engine.quit()
    return resultados
