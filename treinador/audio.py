"""Áudios para ouvir longe da tela: aulas do repertório, as regras e o resumo da última partida.

A voz é a edge-tts (serviço da Microsoft, sem chave). O texto enviado não leva nomes de jogadores.
O nome do arquivo tem um código do texto: mudou o texto, muda o arquivo, e o que não mudou não é refeito.
"""
import asyncio
import datetime as dt
import hashlib
import json
import re

from . import config

VOZ = "pt-BR-AntonioNeural"
RITMO = "-4%"
PASTA = config.RAIZ / "site" / "audio"
AULAS = config.RAIZ / "treinador" / "aulas"
TENTATIVAS = 4  # o serviço às vezes recusa ou trava
BYTES_POR_SEGUNDO = 6000  # MP3 de 48 kbps constantes

LETRA = dict(a="á", b="bê", c="cê", d="dê", e="é", f="éfe", g="gê", h="agá")
NUMERO = dict(zip("12345678", "um dois três quatro cinco seis sete oito".split()))
PECA = {"K": "rei", "Q": "dama", "R": "torre", "B": "bispo", "N": "cavalo", "": "peão"}
MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
LANCE = re.compile(r"\b(?:(O-O-O|O-O)|([KQRBN]?)([a-h]?[1-8]?)(x?)([a-h][1-8])(?:=([QRBN]))?)([+#]?)(?!\w)")

DICA = {
    "captura_perdida": "Antes de cada lance, olhe todas as suas capturas e todos os seus xeques, inclusive com os peões.",
    "ameaca_perdida": "Antes de soltar a peça, pergunte: depois desse lance, o que ele pode capturar? Que xeque ele tem?",
    "mate_perdido": "Quando o rei dele estiver exposto, olhe todos os xeques até o fim antes de jogar outra coisa.",
    "mate_sofrido": "Olhe os xeques dele antes de jogar, e deixe sempre uma casa de fuga para o seu rei.",
    "posicional": "Sem captura e sem ameaça, melhore a sua peça mais parada.",
}


def casa(c: str) -> str:
    return f"{LETRA[c[0]]} {NUMERO[c[1]]}"


def falar(texto: str) -> str:
    """Troca a notação por fala: Nxe3+ vira "cavalo tomando em é três, com xeque"."""
    def um(m):
        roque, peca, _, toma, destino, vira, fim = m.groups()
        if roque:
            t = "roque grande" if roque == "O-O-O" else "roque pequeno"
        elif not peca and not toma and not vira and not fim:
            t = casa(destino)
        else:
            t = f"{PECA[peca]} {'tomando em' if toma else 'em'} {casa(destino)}"
        if vira:
            t += f", virando {PECA[vira]}"
        return t + {"+": ", com xeque", "#": ", mate"}.get(fim, "")
    return LANCE.sub(um, texto)


def momento(e: dict) -> str:
    """A explicação do erro, sem as linhas longas do motor."""
    t = re.sub(r"\s*\([^)]*\)", "", e["explicacao"]).replace(" Pergunte sempre: o que ele ameaça?", "")
    if e["categoria"] == "captura_perdida":
        t = re.sub(r"^Com \S+, ", "", t)
    t = re.sub(r"ele tinha mate começando com (\S+)#", r"ele dava mate com \1", t)
    t = re.sub(r"(^|Depois de |[Jj]ogou |certo era |Melhor era |começando com )([a-h][1-8])\b", r"\1peão em \2", t)
    t = falar(t)  # antes da maiúscula: "Exf5" não seria lido como lance
    return f"Lance {e['lance']}. {t[0].upper()}{t[1:]}"


def fim(p: dict) -> str:
    t = p["termino"].lower()
    como = ("por xeque-mate" if "checkmate" in t else "no tempo" if "time" in t else
            "por desistência" if "resign" in t else "por abandono" if "abandon" in t else "")
    r = {"vitoria": "venceu", "derrota": "perdeu"}.get(p["resultado"], "empatou")
    return f"{r} {como}".strip()


def resumo(p: dict) -> str:
    d = dt.date.fromisoformat(p["data"])
    f = [f"Resumo da sua última partida. Dia {d.day} de {MESES[d.month - 1]}. "
         f"Você jogou de {p['cor']} e {fim(p)}, em {p['lances']} lances."]
    f.append("O roque saiu até o lance doze. Isso está certo, continue assim." if p["rocou_ate_12"]
             else "Você não fez o roque até o lance doze. Rei no centro é convite para ataque. Na próxima, roque até o lance dez.")
    erros = p["erros"]
    piores = sorted(sorted(erros, key=lambda e: -e["perda"])[:4], key=lambda e: e["lance"])
    if not piores:
        f.append("O computador não achou nenhum erro grande seu. Partida muito boa. Guarde o que você fez de diferente hoje e repita.")
    else:
        f.append("Foram estes os momentos que decidiram." if len(piores) > 1 else "Só um momento pesou.")
        f += [momento(e) for e in piores]
        if len(piores) > 1:
            pior = max(piores, key=lambda e: e["perda"])
            f.append(f"De todos, o que custou mais caro foi o do lance {pior['lance']}.")
    if p["perdeu_por_tempo"]:
        f.append("E o relógio decidiu. Quando a posição for simples, jogue mais rápido, e guarde o tempo para os lances difíceis.")
    elif p["resultado"] == "derrota" and p.get("tempo_final") and p.get("tempo_inicial") and p["tempo_final"] > p["tempo_inicial"] * .4:
        f.append(f"Repare no relógio: sobraram uns {max(1, round(p['tempo_final'] / 60))} minutos. "
                 "Você podia ter gastado esse tempo conferindo os lances decisivos.")
    if piores:
        conta = {}
        for e in erros:
            conta[e["categoria"]] = conta.get(e["categoria"], 0) + e["perda"]
        muito = max(conta, key=lambda c: (sum(e["categoria"] == c for e in piores), conta[c]))
        f.append(f"A lição de hoje. {DICA[muito]} Leve só isso para a próxima partida.")
        f.append("Quando estiver em casa, abra a revisão no aplicativo e resolva essas posições no tabuleiro.")
    return "\n\n".join(f)


async def gravar(texto: str, destino) -> None:
    import edge_tts
    parcial = destino.with_suffix(".parcial")
    for tentativa in range(TENTATIVAS):
        try:
            await asyncio.wait_for(edge_tts.Communicate(texto, VOZ, rate=RITMO).save(str(parcial)), 150)
            if parcial.stat().st_size < 10_000:
                raise RuntimeError("áudio vazio")
            parcial.replace(destino)
            return
        except Exception:
            parcial.unlink(missing_ok=True)
            if tentativa == TENTATIVAS - 1:
                raise
            await asyncio.sleep(5 * (tentativa + 1))


def roteiros() -> list:
    r = []
    lista = config.PASTA_SITE_DADOS / "partidas.json"
    partidas = json.loads(lista.read_text(encoding="utf-8")) if lista.exists() else []
    if partidas:
        p = partidas[0]
        d = dt.date.fromisoformat(p["data"])
        r.append(("partida", "Sua última partida", f"{d:%d/%m}, de {p['cor']}: o que decidiu e a lição", resumo(p)))
    for a in sorted(AULAS.glob("*.txt")):
        titulo, sub, texto = a.read_text(encoding="utf-8").split("\n", 2)
        r.append((a.stem.split("-", 1)[1], titulo, sub, texto.strip()))
    return r


async def _gerar() -> list:
    PASTA.mkdir(parents=True, exist_ok=True)
    itens, vagas = [], asyncio.Semaphore(3)

    async def um(id_, titulo, sub, texto):
        fala = falar(texto)
        arq = PASTA / f"{id_}-{hashlib.sha1((VOZ + RITMO + fala).encode()).hexdigest()[:8]}.mp3"
        if not arq.exists():
            async with vagas:
                try:
                    await gravar(fala, arq)
                except Exception as e:  # sem voz hoje: os outros áudios continuam
                    print(f"  {titulo}: não saiu ({type(e).__name__}: {e})")
                    return None
        for velho in PASTA.glob(f"{id_}-*.mp3"):
            if velho != arq and re.fullmatch(re.escape(id_) + r"-[0-9a-f]{8}\.mp3", velho.name):
                velho.unlink()
        return {"id": id_, "titulo": titulo, "sub": sub, "arq": f"audio/{arq.name}",
                "seg": round(arq.stat().st_size / BYTES_POR_SEGUNDO)}

    itens = await asyncio.gather(*(um(*r) for r in roteiros()))
    return [i for i in itens if i]


def gerar() -> list:
    itens = asyncio.run(_gerar())
    (config.PASTA_SITE_DADOS / "audio.json").write_text(json.dumps(itens, ensure_ascii=False), encoding="utf-8")
    for i in itens:
        print(f"  {i['seg'] // 60}:{i['seg'] % 60:02d}  {i['titulo']}")
    return itens
