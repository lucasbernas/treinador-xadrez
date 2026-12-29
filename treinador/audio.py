"""Áudios para ouvir longe da tela: aulas do repertório, as regras e o resumo da última partida.

A voz é a edge-tts (serviço da Microsoft, sem chave). O texto enviado não leva nomes de jogadores.
O nome do arquivo tem um código do texto: mudou o texto, muda o arquivo, e o que não mudou não é refeito.
"""
import asyncio
import datetime as dt
import hashlib
import json
import re
import tempfile
from pathlib import Path

from . import config

# A primeira é a padrão. O nome do arquivo do Antonio não leva a voz, para as aulas já gravadas continuarem valendo.
VOZES = {"thalita": ("Thalita", "pt-BR-ThalitaMultilingualNeural"), "antonio": ("Antonio", "pt-BR-AntonioNeural")}
RITMO = "-4%"
PASTA = config.RAIZ / "site" / "audio"
AULAS = config.RAIZ / "treinador" / "aulas"
TENTATIVAS = 5  # o serviço às vezes recusa ou trava
RASCUNHO = Path(tempfile.gettempdir()) / "treinador-voz"  # pedaços já gravados: se faltar um, a próxima vez só pede esse
PEDACO = 700  # letras por pedido: texto longo falha mais na voz nova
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
    t = falar(t)
    # Uma frase só: a Thalita adivinha o idioma frase a frase, e "Lance sete." sozinho sai em francês.
    return f"No lance {e['lance']}, {t[0].lower()}{t[1:]}"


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


def pedacos(texto: str) -> list:
    """Junta parágrafos inteiros até o tamanho de um pedido."""
    r = []
    for p in texto.split("\n\n"):
        if r and len(r[-1]) + len(p) < PEDACO:
            r[-1] += "\n\n" + p
        else:
            r.append(p)
    return r


async def falar_pedaco(texto: str, voz: str, vagas) -> bytes:
    import edge_tts
    pronto = RASCUNHO / (hashlib.sha1((voz + RITMO + texto).encode()).hexdigest() + ".mp3")
    if pronto.exists():
        return pronto.read_bytes()

    async def pedir():
        return b"".join([c["data"] async for c in edge_tts.Communicate(texto, voz, rate=RITMO).stream() if c["type"] == "audio"])
    for tentativa in range(TENTATIVAS):
        try:
            async with vagas:
                som = await asyncio.wait_for(pedir(), 40)
            if len(som) < len(texto) * 200:  # a fala normal dá uns 400 bytes por letra
                raise RuntimeError("áudio incompleto")
            RASCUNHO.mkdir(exist_ok=True)
            pronto.write_bytes(som)
            return som
        except Exception:
            if tentativa == TENTATIVAS - 1:
                raise
            await asyncio.sleep(3 * (tentativa + 1))


async def gravar(texto: str, voz: str, destino, vagas) -> None:
    # MP3 de taxa constante: os pedaços podem ser emendados direto.
    partes = await asyncio.gather(*(falar_pedaco(p, voz, vagas) for p in pedacos(texto)), return_exceptions=True)
    for p in partes:  # só depois de todos tentarem, para guardar os que deram certo
        if isinstance(p, Exception):
            raise p
    destino.write_bytes(b"".join(partes))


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
    vagas = asyncio.Semaphore(3)

    async def uma_voz(id_, titulo, fala, chave):
        nome, voz = VOZES[chave]
        base = id_ if chave == "antonio" else f"{id_}-{chave}"
        arq = PASTA / f"{base}-{hashlib.sha1((voz + RITMO + fala).encode()).hexdigest()[:8]}.mp3"
        velhos = [v for v in PASTA.glob(f"{base}-*.mp3") if v != arq and re.fullmatch(re.escape(base) + r"-[0-9a-f]{8}\.mp3", v.name)]
        if not arq.exists():
            try:
                await gravar(fala, voz, arq, vagas)
            except Exception as e:
                print(f"  {titulo} ({nome}): não saiu ({type(e).__name__}: {e})")
                if id_ == "partida" or not velhos:
                    return None  # o app usa a outra voz
                arq = velhos.pop()  # aula: a gravação anterior, com o texto um pouco mais antigo, ainda serve
        for velho in velhos:
            velho.unlink()
        return {"arq": f"audio/{arq.name}", "seg": round(arq.stat().st_size / BYTES_POR_SEGUNDO)}

    async def um(id_, titulo, sub, texto):
        fala = falar(texto)
        r = await asyncio.gather(*(uma_voz(id_, titulo, fala, c) for c in VOZES))
        vozes = {c: v for c, v in zip(VOZES, r) if v}
        # arq e seg soltos são da primeira voz que saiu: é o que toca se faltar a escolhida.
        return {"id": id_, "titulo": titulo, "sub": sub, **next(iter(vozes.values())), "vozes": vozes} if vozes else None

    itens = await asyncio.gather(*(um(*r) for r in roteiros()))
    return [i for i in itens if i]


def gerar() -> list:
    itens = asyncio.run(_gerar())
    (config.PASTA_SITE_DADOS / "audio.json").write_text(json.dumps(itens, ensure_ascii=False), encoding="utf-8")
    for i in itens:
        print(f"  {i['seg'] // 60}:{i['seg'] % 60:02d}  {i['titulo']} ({', '.join(VOZES[c][0] for c in i['vozes'])})")
    return itens
