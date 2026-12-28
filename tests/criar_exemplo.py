"""Cria tests/exemplo/dez2026.pgn com as 12 partidas analisadas na conversa (sem relógio)."""
import chess, chess.pgn
from pathlib import Path
J=[
("189187780856","kingofkinky","TankeKnight","0-1","2026.12.09",482,488,"e4 e5 d4 c6 Nf3 Ne7 Nxe5 d6 Nf3 Ng6 Bd3 Be7 e5 O-O Bxg6 f5 h3 h6 c3 b6 b4 Nd7 Bf4 Qc7 O-O dxe5 dxe5 c5 a3 Bb7 Bxf5 Rxf5 g3 g5 Be3 Rxf3 Nd2 Raf8 Nxf3 Rxf3 bxc5 Qc6 Ra2 Nxe5 Qb3+ Kg7 Re2 Nd3 Bd4+ Rf6 Rxe7+ Kg6 Bxf6 Qg2#"),
("189186904610","BOchooo","TankeKnight","1-0","2026.12.09",502,500,"e4 e5 Nf3 Nf6 Bd3 Bc5 Nc3 O-O O-O d6 Bc4 c6 d4 Nbd7 dxc5 Nxc5 Qe2 Re8 Bg5 Ncd7 Rad1 Qa5 Rxd6 Qc5 Qd3 Ng4 h3 Ngf6 Bh4 Nh5 Ng5 h6 Bxf7+ Kh8 Bxe8 Ng3 Re1 hxg5 Bxg5 Nh5 Bxd7 Bxd7 Rxd7 Rf8 Qd2 Nf4 Rd8 Ng6 Rxf8+ Nxf8 a3 b5 b4 Qc4 Qd8 Qf7 Be7 Kg8 h4 c5 bxc5 b4 axb4 a6 c6 Qxe7 c7"),
("189160100658","TankeKnight","ogplayerog","1-0","2026.12.09",500,492,"e4 e5 Bc4 Nf6 d3 Nc6 Nc3 d6 f3 Be6 Bb5 d5 Nge2 d4 Na4 Bb4+ c3 dxc3 bxc3 Bxc3+ Naxc3 Qd4 Nxd4"),
("189154732020","LordofChaos476CE","TankeKnight","1-0","2026.12.09",549,514,"e4 e5 Nf3 Nf6 Nxe5 Qe7 Ng4 d5 Nxf6+ gxf6 Nc3 dxe4 Be2 Nc6 O-O Bf5 Nd5 Qd7 Nxf6+ Kd8 Nxd7 Kxd7 d3 Kc8 dxe4 Bxe4 Bg4+ f5 f3 Bc5+ Kh1 Rd8 Qe2 Bd5 Bxf5+ Kb8 Bg5 Rf8 Bxh7 a5 Rae1 Nd4 Qd3 b6 Re5 c6 Be7 Re8 f4 Kb7 Bxc5 bxc5 Rxe8 Rxe8 c4 Re2 Kg1 Rxg2+ Kh1 Rd2+ Rf3 Rxd3 Bxd3 Bxf3+ Kg1 a4 Kf2 Kc7 f5 Kd7 Ke3 Ke7 b4 cxb4 Kxd4 b3 axb3 axb3 Ke3 Bd1 Kd2 Bf3 Kc1 Kf6 Kb2 Bd1 Kc1 b2+ Kxd1 b1=Q+ Bxb1 c5 h4 Kg7 Kd2 Kf6 Ke3 Ke5 h5 Kf6 h6"),
("189157192552","TankeKnight","craftingrek","0-1","2026.12.09",500,500,"e4 e5 Bc4 Nf6 d3 d5 Bb3 dxe4 Nc3 Bb4 a3 Bxc3+ bxc3 Nc6 Be3 Bg4 Qc1 exd3 cxd3 Qxd3 h3 Bf5 Nf3 e4 Nh4 g6 Nxf5 gxf5 Bh6 Nd5 Bg7 Rg8 Bh6 Nxc3 Qb2 Rxg2 Bc2 Qd4 Rd1 Nxd1 Bxd1 Qxb2"),
("189099054824","mautico","TankeKnight","1-0","2026.12.08",604,589,"e3 e5 Qh5 Nf6 Qxe5+ Be7 Bc4 O-O b3 d6 Qg3 Nc6 Bb2 a6 Bxf6 Bxf6 Nc3 Qe8 Bd3 g6 Ne4 Qe7 Nxf6+ Qxf6 h4 Re8 h5 Ne5 Rd1 Bg4 Nf3 Nxf3+ gxf3 Bxf3 Rh4 Bxd1 Kxd1 Qa1+ Ke2 b5 hxg6 f6 gxh7+ Kh8 Rg4 f5 Rg8+ Rxg8 hxg8=Q+ Rxg8 Qh4+ Kg7 Qg5+ Kf8 Qxf5+ Ke8 Qe6+ Kf8 Qc8+ Kg7 Qxc7+ Kh8 Qh7#"),
("189065969786","manan554701","TankeKnight","0-1","2026.12.08",597,607,"e4 e5 Nc3 Nf6 Nf3 c6 a3 Be7 h3 O-O d3 d5 exd5 cxd5 Nxe5 Re8 Be2 Bd6 d4 Nc6 Nxc6 bxc6 O-O Ne4 Nxe4 dxe4 Be3 Qf6 c3 Qg6 f3 Bxh3 Rf2 Qg3 f4 Qxe3 gxh3 Qxh3 b4 e3 Rf3 Qg4+ Kh2 Re4 Rxe3 Qxf4+ Kg1 Qxe3+ Kf1 Bg3 Qd3 Qf2#"),
("188973899850","TankeKnight","jlopatko","0-1","2026.12.07",588,615,"e4 e5 Bc4 Nf6 d3 d5 Bb3 dxe4 dxe4 Qxd1+ Kxd1 Nxe4 Ke2 Nc6 Nf3 Bd6 Nc3 Bf5 Rd1 O-O-O Bd5 Nd4+ Nxd4 exd4 Nxe4 Bxh2 f3 Rxd5 Ng5 Re8+ Ne4 Bxe4 fxe4 Rxe4+ Kd3 f5 Rh1 Bf4 Rxh7 Bxc1 Rh8+ Kd7 Rxc1 Re3+ Kc4 c6 Rh7 b5+ Kb4 Kc7 Rxg7+ Kb6 c3 a5+ Kb3 a4+ Kc2 Re2+ Kd3 Re3+ Kd2 f4 Rf1 dxc3+ Kc2 Rd2+ Kc1 b4"),
("189252161052","TankeKnight","chilli_9","0-1","2026.12.10",447,466,"e4 e5 Bc4 Nf6 d3 d5 Bb5+ c6 Ba4 dxe4 Ne2 exd3 cxd3 Bd7 O-O Ng4 h3 Nf6 Nbc3 Bf5 d4 e4 Bc2 c5 Be3 Bd6 Qe1 Ng4 hxg4 Qh4 g3 Qxg4 dxc5 Be5 Nd5 h5 Rd1 h4 Ba4+ Bd7 Qa5 hxg3 Nc7+ Bxc7 Rxd7 Nxd7 Qxc7 gxf2+ Kxf2 Rh2+ Ke1 Qxe2#"),
("189636375692","Bilhao","TankeKnight","1-0","2026.12.14",485,448,"e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 Nc3 Bf5 Bd3 d5 Nh4 g6 O-O Qxh4 Nxe4 dxe4 Re1 Bd6 a3 Bc5 Qe2 O-O b4 Bd4 c3 Re8 cxd4 Nc6 Bb2 Rad8 Bb5 Re6 Bxc6 bxc6 Rec1 Bg4 f3 exf3 gxf3 Bf5 Qf2 Qg5+ Qg2 Qe3+ Qf2 Qg5+ Qg2 Qxg2+ Kxg2 Re2+ Kf1 Rxh2 d5 Rxd5 Rc2 Bh3+ Kg1 Rg2+ Kh1 Rh5 Re1 Rf2 Re8#"),
("189768759968","Mohand19872024","TankeKnight","1-0","2026.12.15",510,480,"e4 e5 Bc4 Nf6 g4 Qe7 d3 d6 g5 Ng4 Nh3 g6 Nc3 Nc6 Nd5 Qd7 f3 h6 fxg4 hxg5 Bxg5 Rxh3 Nf6+ Ke7 Nxd7+ Kxd7 b4 Nd4 b5 Nf3+ Ke2 Nxg5 Qg1 Bh6 d4 Kd8 dxe5 Bxg4+ Kf2 Nxe4+ Kg2 Rh5 exd6 Nxd6 Qd4 Ke8 Rae1+ Kf8 Qh8#"),
("190202369684","TankeKnight","PatanjaliGupta","1-0","2026.12.20",513,511,"e4 e5 Bc4 Bc5 d3 f6 Nc3 Nc6 Bh6 Nxh6 Qh5+ Nf7 Qxf7#"),
]
out=[]
for gid,w,b,res,d,we,be,ms in J:
    g=chess.pgn.Game(); h=g.headers
    h.update({"Event":"Live Chess","Site":"Chess.com","Date":d,"UTCDate":d,"White":w,"Black":b,"Result":res,
      "WhiteElo":str(we),"BlackElo":str(be),"TimeControl":"600","Link":f"https://www.chess.com/game/live/{gid}",
      "Termination":"won by checkmate" if ms.endswith("#") else ("won on time" if gid=="189186904610" else "won by resignation")})
    n=g; bd=chess.Board()
    for m in ms.split():
        mv=bd.parse_san(m); n=n.add_variation(mv); bd.push(mv)
    out.append(str(g))
p=Path(__file__).parent/"exemplo"; p.mkdir(exist_ok=True)
(p/"dez2026.pgn").write_text("\n\n".join(out)+"\n")
print("ok",len(out))
