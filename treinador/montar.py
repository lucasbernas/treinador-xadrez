"""Gera os arquivos JSON que o app (site/) lê."""
import datetime as dt
import json
from collections import Counter, defaultdict

from . import config

CATEGORIAS = {
    "captura_perdida": "Captura sua que passou",
    "ameaca_perdida": "Ameaça dele que passou",
    "mate_perdido": "Mate seu que passou",
    "mate_sofrido": "Mate contra você",
    "posicional": "Posicional",
}


def semana(data: str) -> str:
    try:
        d = dt.date.fromisoformat(data[:10])
    except ValueError:
        return "?"
    seg = d - dt.timedelta(days=d.weekday())
    return seg.isoformat()


def montar(partidas: list) -> dict:
    partidas = sorted(partidas, key=lambda p: (p["data"], p.get("hora", ""), p["id"]))
    config.PASTA_SITE_DADOS.mkdir(parents=True, exist_ok=True)

    # Evolução semanal: erros por partida em cada categoria
    por_semana = defaultdict(lambda: {"partidas": 0, "vitorias": 0, **{c: 0 for c in CATEGORIAS}})
    for p in partidas:
        s = por_semana[semana(p["data"])]
        s["partidas"] += 1
        s["vitorias"] += p["resultado"] == "vitoria"
        for e in p["erros"]:
            s[e["categoria"]] += 1
    evolucao = [{"semana": k, **v} for k, v in sorted(por_semana.items())]

    # Raio-X geral
    cont = Counter(e["categoria"] for p in partidas for e in p["erros"])
    n = max(len(partidas), 1)
    raio_x = [
        {"categoria": c, "nome": CATEGORIAS[c], "total": cont.get(c, 0),
         "por_partida": round(cont.get(c, 0) / n, 2),
         "partidas_com": sum(any(e["categoria"] == c for e in p["erros"]) for p in partidas)}
        for c in CATEGORIAS
    ]
    raio_x.sort(key=lambda r: -r["total"])

    # Erros de abertura repetidos (mesma posição, mesmo erro)
    rep = Counter()
    exemplo = {}
    jogados = defaultdict(list)
    for p in partidas:
        for e in p["erros"]:
            if e["abertura"]:
                chave = " ".join(e["fen"].split()[:4])
                rep[chave] += 1
                exemplo[chave] = e
                if e["jogado"] not in jogados[chave]:
                    jogados[chave].append(e["jogado"])
    repetidos = [
        {"vezes": v, "jogado": " / ".join(jogados[k]), "melhor": exemplo[k]["melhor"],
         "lance": exemplo[k]["lance"], "fen": exemplo[k]["fen"]}
        for k, v in rep.items() if v >= 2
    ]

    resumo = {
        "usuario": config.USUARIO,
        "atualizado": dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "total_partidas": len(partidas),
        "vitorias": sum(p["resultado"] == "vitoria" for p in partidas),
        "derrotas": sum(p["resultado"] == "derrota" for p in partidas),
        "empates": sum(p["resultado"] == "empate" for p in partidas),
        "sem_roque": sum(not p["rocou_ate_12"] for p in partidas),
        "por_tempo": sum(p["perdeu_por_tempo"] for p in partidas),
        "rating": [{"data": p["data"], "rating": p["meu_rating"]} for p in partidas if p["meu_rating"]],
        "raio_x": raio_x,
        "evolucao": evolucao,
        "aberturas_repetidas": repetidos,
        "categorias": CATEGORIAS,
    }

    problemas = []
    for p in partidas:
        for i, e in enumerate(p["erros"]):
            if e["categoria"] == "posicional" and not e["grave"]:
                continue
            problemas.append({
                "id": f"{p['id']}-{i}",
                "fen": e["fen"],
                "aceitos": e["aceitos"],
                "melhor": e["melhor"],
                "linha": e["linha"],
                "jogado": e["jogado"],
                "categoria": e["categoria"],
                "explicacao": e["explicacao"],
                "partida": f"{p['adversario']} ({p['data']})",
                "link": p["link"],
            })

    lista = [{k: v for k, v in p.items() if k not in ("erros", "todos")} | {
        "erros": [{k: e[k] for k in ("lance", "jogado", "melhor", "categoria", "grave", "explicacao", "perda")}
                  for e in p["erros"]]} for p in reversed(partidas)]

    for nome, dados in (("resumo", resumo), ("problemas", problemas), ("partidas", lista)):
        (config.PASTA_SITE_DADOS / f"{nome}.json").write_text(
            json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    return resumo
