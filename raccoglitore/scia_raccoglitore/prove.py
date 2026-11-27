"""Fogli di controllo per le prove P2 (motore) e P4 (traduzione).
CSV per Excel in italiano: separatore ';', virgola decimale, BOM UTF-8."""
import csv, pathlib, random

from .util import leggi_json


def _carica(dati):
    d = pathlib.Path(dati)
    notizie, storie = {}, {}
    for cartella in ("giorni", "ore"):
        for p in sorted((d / cartella).glob("*.json")):
            x = leggi_json(p)
            notizie.update({n["id"]: n for n in x["notizie"]})
            for s in x["storie"]:
                if s["id"] not in storie or (s["u"], len(s["n"])) >= (storie[s["id"]]["u"], len(storie[s["id"]]["n"])):
                    storie[s["id"]] = s
    nodi = {n["id"]: n for n in leggi_json(d / "albero.json")["nodi"]}
    return notizie, storie, nodi


def _percorso(nid, nodi):
    out = []
    while nid and nid in nodi:
        out.append(nodi[nid]["nome"])
        nid = nodi[nid].get("gen")
    return " › ".join(reversed(out))


def _virgola(x):
    return f"{x:.2f}".replace(".", ",")


def _scrivi(uscita, intestazione, righe):
    p = pathlib.Path(uscita)
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(intestazione)
        w.writerows(righe)
    return f"{len(righe)} righe in {p}"


def foglio_p2(dati, uscita, seme=7):
    notizie, storie, nodi = _carica(dati)
    rnd = random.Random(seme)
    multi = [s for s in storie.values() if len(s["n"]) > 1] or list(storie.values())
    scelte = rnd.sample(multi, min(50, len(multi)))
    righe = []
    for s in scelte:
        tit = " | ".join(f"{notizie[i]['f']}: {notizie[i]['t']}" for i in s["n"] if i in notizie)
        righe.append(["storia", s["id"], s["p"][:10], s["t"], len(s["n"]), s["nf"], tit, "", "", "", "", "", ""])
    coppie = [(s, x) for s in storie.values() for x in s["s"] if x["m"] in ("sicura", "incerta")]
    for s, x in rnd.sample(coppie, min(100, len(coppie))):
        righe.append(["assegnazione", s["id"], s["p"][:10], s["t"], len(s["n"]), s["nf"], _percorso(x["id"], nodi),
                      x["m"], _virgola(x["c"]), "", "", "", ""])
    return _scrivi(uscita, ["tipo", "storia", "data", "titolo", "notizie", "fonti", "dettaglio (notizie o sotto-filone)",
                            "modo", "fiducia", "giusto", "sbagliato", "dubbio", "nota"], righe)


def foglio_p4(dati, uscita, seme=7):
    notizie, _, _ = _carica(dati)
    rnd = random.Random(seme)
    righe = []
    for lingua in ("en", "fr", "es", "de"):
        ns = [n for n in notizie.values() if n["l"] == lingua and n.get("it")]
        for n in rnd.sample(ns, min(100, len(ns))):
            righe.append([lingua.upper(), n["f"], n["t"], n["it"]["t"], "", ""])
    return _scrivi(uscita, ["lingua", "fonte", "originale", "traduzione", "voto (1-3)", "nota"], righe)
