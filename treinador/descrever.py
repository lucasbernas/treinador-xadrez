"""Explicações curtas em português para cada erro (sem precisar de IA)."""
import chess

NOMES = {chess.PAWN: "peão", chess.KNIGHT: "cavalo", chess.BISHOP: "bispo",
         chess.ROOK: "torre", chess.QUEEN: "dama", chess.KING: "rei"}
ARTIGO = {chess.PAWN: "o", chess.KNIGHT: "o", chess.BISHOP: "o",
          chess.ROOK: "a", chess.QUEEN: "a", chess.KING: "o"}


SEU = {chess.PAWN: "seu", chess.KNIGHT: "seu", chess.BISHOP: "seu",
       chess.ROOK: "sua", chess.QUEEN: "sua", chess.KING: "seu"}


def peca(board, casa):
    p = board.piece_at(casa)
    return (ARTIGO[p.piece_type] + " " + NOMES[p.piece_type]) if p else "a peça"


def lance_txt(board, mv):
    p = board.piece_at(mv.from_square)
    nome = (SEU[p.piece_type] + " " + NOMES[p.piece_type]) if p else "sua peça"
    alvo = board.piece_at(mv.to_square)
    casa = chess.square_name(mv.to_square)
    if alvo:
        return f"{nome} tomava {peca(board, mv.to_square)} em {casa}"
    if board.is_en_passant(mv):
        return f"seu peão tomava en passant em {casa}"
    if board.gives_check(mv):
        return f"{nome} dava xeque em {casa}"
    return f"{nome} ia para {casa}"


def explicar(e, b_antes, melhor, jogado, b_depois, resposta):
    cat = e["categoria"]
    m, j = e["melhor"], e["jogado"]
    if cat == "mate_perdido":
        return f"Você tinha mate forçado começando com {m} ({e['linha']}). Jogou {j}."
    if cat == "captura_perdida":
        return f"Com {m}, {lance_txt(b_antes, melhor)}. Você jogou {j} e deixou passar."
    if cat == "mate_sofrido":
        return f"Depois de {j}, ele tinha mate começando com {e['resposta']}. O certo era {m}."
    if cat == "ameaca_perdida" and resposta:
        p = b_depois.piece_at(resposta.from_square)
        alvo = b_depois.piece_at(resposta.to_square)
        nome = (ARTIGO[p.piece_type] + " " + NOMES[p.piece_type] + (" dele")) if p else "a peça dele"
        if alvo:
            o_que = f"{nome} tomava {peca(b_depois, resposta.to_square)}"
        else:
            o_que = f"{nome} dava xeque em {chess.square_name(resposta.to_square)}"
        return f"Depois de {j}, {o_que} ({e['resposta']}). Pergunte sempre: o que ele ameaça? O certo era {m}."
    return f"{j} piorou sua posição. Melhor era {m} ({e['linha']})."
