"""Genera il segno di nodo (istruzioni 0.2, punto 126): un tronco che arriva a un nodo e si apre in due rami.

Uso: python segno.py  (scrive gli SVG nella stessa cartella e segno-dati.txt per app/src/50-icone.js)
Nessun tratto si sovrappone a un altro: il tronco si ferma prima del cerchio, i rami partono fuori dal cerchio
e finiscono prima dei pallini. La funzione distanze() lo controlla a ogni generazione.
"""
import math, pathlib

NODO, R_NODO, S_NODO = (29.0, 40.0), 5.5, 4.0           # cerchio: centro, raggio, spessore
TRONCO = ((6.0, 40.0), (17.0, 40.0)), 4.0                 # da, a, spessore
ALTO = ((37.5, 31.5), (40.5, 28.0), (42.0, 23.0), (45.0, 22.0)), 4.5   # ramo verso oggi
BASSO = ((38.0, 47.5), (41.0, 49.0), (43.0, 50.0), (46.0, 50.0)), 3.5  # ramo che resta
OGGI, R_OGGI = (54.0, 17.5), 5.5
FINE, R_FINE = (53.5, 50.0), 3.4
SPAZIO_MIN = 1.5


def bez(p, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
    return a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3


def distanze():
    """Spazio minimo fra il bordo di ogni tratto e gli altri elementi: deve restare positivo."""
    anello = lambda p: abs(math.dist(p, NODO) - R_NODO)
    m = []
    (t0, t1), st = TRONCO
    m.append(anello(t1) - S_NODO / 2 - st / 2)
    for curva, sp, (c, r) in ((ALTO[0], ALTO[1], (OGGI, R_OGGI)), (BASSO[0], BASSO[1], (FINE, R_FINE))):
        pts = [bez(curva, k / 40) for k in range(41)]
        m.append(min(anello(p) for p in pts) - S_NODO / 2 - sp / 2)
        m.append(min(math.dist(p, c) for p in pts) - r - sp / 2)
    alto = [bez(ALTO[0], k / 40) for k in range(41)]
    basso = [bez(BASSO[0], k / 40) for k in range(41)]
    m.append(min(math.dist(a, b) for a in alto for b in basso) - ALTO[1] / 2 - BASSO[1] / 2)
    return min(m)


def curva(p):
    return f"M{p[0][0]} {p[0][1]}C{p[1][0]} {p[1][1]} {p[2][0]} {p[2][1]} {p[3][0]} {p[3][1]}"


TRATTI = {"tronco": f"M{TRONCO[0][0][0]} {TRONCO[0][0][1]}H{TRONCO[0][1][0]}", "alto": curva(ALTO[0]), "basso": curva(BASSO[0])}
COLORI = {
    "chiaro": dict(passato="#586B7B", ramo="#2F9184", oggi="#C99A4E"),
    "scuro": dict(passato="#9FB0BD", ramo="#3FA597", oggi="#E8A867"),
}


def gruppo(col):
    return (f'<path d="{TRATTI["tronco"]}" stroke="{col["passato"]}" stroke-width="{TRONCO[1]}" stroke-linecap="round" fill="none"/>'
            f'<path d="{TRATTI["basso"]}" stroke="{col["passato"]}" stroke-width="{BASSO[1]}" stroke-linecap="round" fill="none"/>'
            f'<circle cx="{NODO[0]}" cy="{NODO[1]}" r="{R_NODO}" stroke="{col["ramo"]}" stroke-width="{S_NODO}" fill="none"/>'
            f'<path d="{TRATTI["alto"]}" stroke="{col["ramo"]}" stroke-width="{ALTO[1]}" stroke-linecap="round" fill="none"/>'
            f'<circle cx="{FINE[0]}" cy="{FINE[1]}" r="{R_FINE}" fill="{col["passato"]}"/>'
            f'<circle cx="{OGGI[0]}" cy="{OGGI[1]}" r="{R_OGGI}" fill="{col["oggi"]}"/>')


def segno(tema):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{gruppo(COLORI[tema])}</svg>\n'


def icona(tema, scala=0.80, fondo=None):
    fondo = fondo or ("#F9FBFA" if tema == "chiaro" else "#0E1D2A")
    s = 512 * scala / 64
    o = (512 - 64 * s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="{fondo}"/>'
            f'<g transform="translate({o:.2f} {o:.2f}) scale({s:.4f})">{gruppo(COLORI[tema])}</g></svg>\n')


def maschera():
    s = 512 * 0.62 / 64
    o = (512 - 64 * s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0E1D2A"/>'
            f'<g transform="translate({o:.2f} {o:.2f}) scale({s:.4f})">{gruppo(COLORI["scuro"])}</g></svg>\n')


if __name__ == "__main__":
    assert distanze() >= SPAZIO_MIN, f"tratti troppo vicini: {distanze():.2f}"
    qui = pathlib.Path(__file__).parent
    (qui / "nodo-segno-su-chiaro.svg").write_text(segno("chiaro"))
    (qui / "nodo-segno-su-scuro.svg").write_text(segno("scuro"))
    (qui / "nodo-icona.svg").write_text(icona("scuro"))
    (qui / "nodo-icona-chiara.svg").write_text(icona("chiaro"))
    (qui / "favicon.svg").write_text(icona("scuro", 0.92))
    (qui / "nodo-icona-maschera.svg").write_text(maschera())
    (qui / "segno-dati.txt").write_text("".join(f"{k}={v}\n" for k, v in TRATTI.items()))
    print(f"ok, spazio minimo fra i tratti {distanze():.2f}")
