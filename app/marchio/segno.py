"""Genera il segno di scia: tre corsie, la linea del tempo al centro e la scia che sale.

Uso: python segno.py  (scrive gli SVG nella stessa cartella)
Il ramo basso nasce più grosso, si assottiglia e con un solo tratto continuo
attraversa la linea del tempo e sale alla corsia alta, dove finisce sul pallino ottone (oggi).
"""
import math, pathlib

BASSO, CENTRO, ALTO = 46.0, 32.0, 18.0
# centro della scia come curve di Bézier cubiche
CURVE = [
    ((5, BASSO), (9, BASSO), (12, BASSO), (15, BASSO)),
    # un solo tratto continuo: attraversa la linea del tempo senza fermarsi
    ((15, BASSO), (31, BASSO), (33, ALTO), (49, ALTO)),
]
W_INIZIO, W_CORPO = 8.2, 4.6


def bez(p, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
    return a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3


def punti(n=24):
    out = []
    for i, c in enumerate(CURVE):
        for k in range(n + 1):
            if i and k == 0:
                continue
            out.append(bez(c, k / n))
    return out


def contorno():
    pts = punti()
    lun = [0.0]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        lun.append(lun[-1] + math.hypot(x1 - x0, y1 - y0))
    tot, sx, dx = lun[-1], [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        n = math.hypot(tx, ty) or 1
        nx, ny = -ty / n, tx / n
        f = min(lun[i] / (tot * 0.40), 1)          # assottigliamento nella prima parte
        w = W_INIZIO + (W_CORPO - W_INIZIO) * (1 - (1 - f) ** 2)
        sx.append((x + nx * w / 2, y + ny * w / 2))
        dx.append((x - nx * w / 2, y - ny * w / 2))
    # punta arrotondata all'inizio, taglio tondo alla fine
    r0, r1 = W_INIZIO / 2, W_CORPO / 2
    d = f"M{sx[0][0]:.2f} {sx[0][1]:.2f}"
    d += "".join(f"L{x:.2f} {y:.2f}" for x, y in sx[1:])
    d += f"A{r1} {r1} 0 0 0 {dx[-1][0]:.2f} {dx[-1][1]:.2f}"
    d += "".join(f"L{x:.2f} {y:.2f}" for x, y in reversed(dx[:-1]))
    d += f"A{r0} {r0} 0 0 0 {sx[0][0]:.2f} {sx[0][1]:.2f}Z"
    return d


def linea_centro():
    """Centro della scia come tracciato semplice (serve all'animazione di apertura)."""
    c = CURVE
    return (f"M{c[0][0][0]} {c[0][0][1]}" + "".join(
        f"C{p[1][0]} {p[1][1]} {p[2][0]} {p[2][1]} {p[3][0]} {p[3][1]}" for p in c))


COLORI = {
    "chiaro": dict(scia="#0E1D2A", tempo="#B9C4CB", oggi="#C99A4E"),
    "scuro": dict(scia="#E9EDEC", tempo="#3E5568", oggi="#E8A867"),
}


def gruppo(col):
    return (f'<path d="M4 {CENTRO}H60" stroke="{col["tempo"]}" stroke-width="2.4" stroke-linecap="round"/>'
            f'<circle cx="11" cy="{CENTRO}" r="1.9" fill="{col["tempo"]}"/>'
            f'<circle cx="55" cy="{CENTRO}" r="1.9" fill="{col["tempo"]}"/>'
            f'<path d="{contorno()}" fill="{col["scia"]}"/>'
            f'<circle cx="54.5" cy="{ALTO}" r="5.4" fill="{col["oggi"]}"/>')


def segno(tema):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{gruppo(COLORI[tema])}</svg>\n'


def icona(tema, scala=0.80, fondo=None):
    col = COLORI[tema]
    fondo = fondo or ("#F9FBFA" if tema == "chiaro" else "#0E1D2A")
    s = 512 * scala / 64
    o = (512 - 64 * s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="{fondo}"/>'
            f'<g transform="translate({o:.2f} {o:.2f}) scale({s:.4f})">{gruppo(col)}</g></svg>\n')


def maschera():
    s = 512 * 0.62 / 64
    o = (512 - 64 * s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0E1D2A"/>'
            f'<g transform="translate({o:.2f} {o:.2f}) scale({s:.4f})">{gruppo(COLORI["scuro"])}</g></svg>\n')


if __name__ == "__main__":
    qui = pathlib.Path(__file__).parent
    (qui / "scia-segno-su-chiaro.svg").write_text(segno("chiaro"))
    (qui / "scia-segno-su-scuro.svg").write_text(segno("scuro"))
    (qui / "scia-icona.svg").write_text(icona("scuro"))
    (qui / "scia-icona-chiara.svg").write_text(icona("chiaro"))
    (qui / "favicon.svg").write_text(icona("scuro", 0.92))
    (qui / "scia-icona-maschera.svg").write_text(maschera())
    (qui / "segno-dati.txt").write_text(f"contorno={contorno()}\ncentro={linea_centro()}\n")
    print("ok")
