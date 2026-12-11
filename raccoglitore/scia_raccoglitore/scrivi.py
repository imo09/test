"""Passo 9: scrive i file pubblici (sezione F) e pota lo stato privato."""
import hashlib, pathlib
from datetime import timedelta

from .util import chiave_ora, da_iso, giorno, iso, leggi_json, scrivi_json

CAMPI_STORIA = ("id", "t", "tl", "n", "nf", "p", "u", "v", "s", "cf", "dove")
CAMPI_NODO = ("id", "tipo", "nome", "gen", "nato", "alias", "parole", "ns", "ultima", "stato", "fuso_da", "prime")


def pubblica_storia(st):
    return {k: st[k] for k in CAMPI_STORIA if k in st}


def pubblica_notizia(n):
    return {k: n[k] for k in ("id", "f", "l", "u", "t", "e", "it", "d") if k in n}


def _sha(testo):
    return hashlib.sha1(testo.encode("utf-8")).hexdigest()[:12]


def _unisci(vecchio, nuove_notizie, nuove_storie):
    notizie = {n["id"]: n for n in (vecchio or {}).get("notizie", [])}
    storie = {s["id"]: s for s in (vecchio or {}).get("storie", [])}
    notizie.update({n["id"]: n for n in nuove_notizie})
    storie.update({s["id"]: s for s in nuove_storie})
    return {"notizie": sorted(notizie.values(), key=lambda n: n["d"]),
            "storie": sorted(storie.values(), key=lambda s: s["u"])}


def scrivi(cartella, stato, cambiate, nuove_notizie, fonti, ora, par, registro):
    d = pathlib.Path(cartella)
    cons = par["conserva"]
    storie = [pubblica_storia(stato["storie"][i]) for i in sorted(cambiate) if i in stato["storie"]]
    notizie = [pubblica_notizia(stato["notizie"][n["id"]]) for n in nuove_notizie if n["id"] in stato["notizie"]]

    # pezzo dell'ora (si completa nei giri della stessa ora, poi resta fermo)
    if storie or notizie:
        p = d / "ore" / f"{chiave_ora(ora)}.json"
        scrivi_json(p, _unisci(leggi_json(p), notizie, storie))
        # riassunto del giorno = unione dei pezzi orari del giorno
        g = d / "giorni" / f"{giorno(ora)}.json"
        scrivi_json(g, _unisci(leggi_json(g), notizie, storie))

    # potatura dei file pubblici
    limite_ore = chiave_ora(ora - timedelta(days=cons["ore_giorni"]))
    limite_giorni = giorno(ora - timedelta(days=cons["giorni_giorni"]))
    for p in (d / "ore").glob("*.json"):
        if p.stem < limite_ore:
            p.unlink()
    for p in (d / "giorni").glob("*.json"):
        if p.stem < limite_giorni:
            p.unlink()

    nodi = sorted((n for n in stato["nodi"].values()), key=lambda n: (n["tipo"] != "categoria", n["tipo"] != "filone", n["nato"], n["id"]))
    t_albero = scrivi_json(d / "albero.json", {"nodi": [{k: n[k] for k in CAMPI_NODO if k in n and n[k] not in (None, [])} | {"id": n["id"], "nome": n["nome"], "tipo": n["tipo"]} for n in nodi],
                                               "via": stato.get("via", [])})
    t_fonti = scrivi_json(d / "fonti.json", {"fonti": [{k: f[k] for k in ("id", "nome", "lingue", "feed", "tipo", "valutazione", "predefinita", "nota") if k in f} for f in fonti]})
    t_stato = scrivi_json(d / "fonti-stato.json", {fid: {k: v for k, v in s.items() if k != "feed"} for fid, s in stato["fonti"].items()})

    def elenco(cartella):
        return [{"id": p.stem, "sha": _sha(p.read_text("utf-8"))} for p in sorted((d / cartella).glob("*.json"))]

    indice = {"v": 2, "giro": iso(ora), "ore": elenco("ore"), "giorni": elenco("giorni"),
              "albero": {"sha": _sha(t_albero)}, "fonti": {"sha": _sha(t_fonti)}, "fonti_stato": {"sha": _sha(t_stato)}}
    scrivi_json(d / "indice.json", indice)
    scrivi_json(d / "giro.json", registro, compatto=False)
    return indice


def riscrivi(cartella, stato, par):
    """Dopo una ricostruzione: in tutti i pezzi pubblicati le storie prendono la versione nuova e quelle tolte
    o unite spariscono, così un dispositivo che riscarica un giorno vecchio non torna indietro. Poi l'indice."""
    d, via = pathlib.Path(cartella), set(stato.get("via", []))
    for p in sorted((d / "ore").glob("*.json")) + sorted((d / "giorni").glob("*.json")):
        pezzo = leggi_json(p)
        storie = [pubblica_storia(stato["storie"][s["id"]]) if s["id"] in stato["storie"] else s for s in pezzo["storie"] if s["id"] not in via]
        scrivi_json(p, {**pezzo, "storie": storie})
    indice = leggi_json(d / "indice.json")
    for k in ("ore", "giorni"):
        indice[k] = [{"id": p.stem, "sha": _sha(p.read_text("utf-8"))} for p in sorted((d / k).glob("*.json"))]
    scrivi_json(d / "indice.json", indice)


def pota_stato(stato, ora, par):
    cons = par["conserva"]
    lim_viste = iso(ora - timedelta(days=par["scarti"]["viste_giorni"]))
    stato["viste"] = {k: v for k, v in stato["viste"].items() if v >= lim_viste}
    lim_n = iso(ora - timedelta(days=cons["vettori_stato_giorni"]))
    stato["notizie"] = {k: v for k, v in stato["notizie"].items() if v["d"] >= lim_n}
    lim_s = iso(ora - timedelta(days=cons["storie_stato_giorni"]))
    stato["storie"] = {k: v for k, v in stato["storie"].items() if v["u"] >= lim_s or v.get("_viv") and not v.get("_sc")}
