"""Confere a fala dos lances e o resumo de todas as partidas. Uso: python tests/testar_audio.py"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
sys.stdout.reconfigure(encoding="utf-8")
from treinador import audio  # noqa: E402

for san, fala in {"Nxe3": "cavalo tomando em é três", "exf4": "peão tomando em éfe quatro", "Rxf1+": "torre tomando em éfe um, com xeque",
                  "Qxg7#": "dama tomando em gê sete, mate", "Rfe1": "torre em é um", "O-O-O": "roque grande", "O-O": "roque pequeno",
                  "c5": "cê cinco", "e8=Q+": "peão em é oito, virando dama, com xeque"}.items():
    assert audio.falar(san) == fala, (san, audio.falar(san))
partidas = json.loads((RAIZ / "site/data/partidas.json").read_text(encoding="utf-8"))
for p in partidas:
    t = audio.falar(audio.resumo(p))
    assert p["adversario"].lower() not in t.lower(), "nome do adversário não pode ir para o serviço de voz"
    assert not re.search(r"[a-h][1-8]|[+#()=]|\.\.|  ", t), (p["id"], t)
for _, titulo, _, t in audio.roteiros()[1:]:
    assert not audio.LANCE.search(t), (titulo, "aula não deve ditar lances")
    # Uma palavra sozinha que existe em outra língua faz a Thalita trocar de idioma.
    assert not re.search(r"(^|[.!?]\s)(Capture|Por quê|Lance \w+)[.!?]", t), (titulo, "junte essa frase curta com a vizinha")
    assert "\n\n".join(audio.pedacos(t)) == t and max(map(len, audio.pedacos(t))) < 1200, titulo
print(f"ok: fala dos lances e resumo de {len(partidas)} partidas\n")
import random
for p in [partidas[0], *random.Random(3).sample(partidas, 3)]:
    print(audio.falar(audio.resumo(p)), "\n-----")
