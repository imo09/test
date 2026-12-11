"""Un giro completo: leggi, normalizza, scarta, vettori, traduci, storie, albero, scrivi."""
import pathlib, time
from datetime import timedelta

from . import modelli
from .leggi import LettoreFile, LettoreRete, leggi_tutto
from .filtri import Filtri
from .motore import Motore
from .scrivi import pota_stato, riscrivi, scrivi
from .util import configurazione, da_iso, iso, leggi_json, ora_utc, scrivi_json


def registro_vuoto(ora):
    return {"ora": iso(ora), "durata_s": 0, "esito": "ok",
            "fonti": {"riuscite": [], "fallite": []},
            "notizie": {"lette": 0, "nuove": 0, "scartate": {"viste": 0, "vecchie": 0, "percorso": 0, "sport": 0, "programmi": 0, "corti": 0, "fuori_tema": 0, "future": 0}},
            "esempi_scarti": {},
            "storie": {"nuove": 0, "aggiornate": 0},
            "sotto": {"nati": [], "fusi": [], "figli": []}, "filoni_nati": [],
            "vivaio": 0, "senza_posto": [], "modelli": {"vettori": None, "traduttore": None, "errori": []}}


def esegui(dati, stato_dir, modello="vero", tabella=None, feed_cartella=None, ora=None, simula=False,
           fonti_file=None, figli_forza=False, vettori=None, traduttore=None):
    """Esegue un giro. Restituisce il registro. Non solleva eccezioni per fonti o modelli."""
    t0 = time.time()
    ora = ora or ora_utc()
    par = configurazione("parametri.json")
    base = configurazione("albero-base.json")
    filtri = Filtri(configurazione("esclusioni.json"), par["scarti"]["parole_min"])
    fonti = leggi_json(fonti_file) if fonti_file else configurazione("fonti.json")
    fonti = fonti["fonti"]
    reg = registro_vuoto(ora)
    sp = pathlib.Path(stato_dir) / "stato.json"
    stato = leggi_json(sp, {}) or {}
    for k in ("viste", "fonti", "notizie", "storie", "nodi"):
        stato.setdefault(k, {})

    lettore = LettoreFile(feed_cartella) if feed_cartella else LettoreRete(par["rete"]["timeout_s"], par["rete"]["user_agent"])
    voci = leggi_tutto(fonti, lettore, stato["fonti"], ora, par, reg)
    suffissi = {f["id"]: f.get("suffissi", []) for f in fonti}
    for n in voci:
        n["t"] = filtri.titolo(n["t"], suffissi.get(n["f"], ()))
    reg["notizie"]["lette"] = len(voci)

    # 3. scarta: già viste, future (solo in simulazione), vecchie, percorsi esclusi
    sc = par["scarti"]
    tenute, ids = [], set()
    for n in voci:
        if n["id"] in stato["viste"] or n["id"] in ids:
            if n["id"] not in ids:
                reg["notizie"]["scartate"]["viste"] += 1
            continue
        d = da_iso(n["d"])
        if simula and d > ora:
            reg["notizie"]["scartate"]["future"] += 1
            continue
        ids.add(n["id"])
        stato["viste"][n["id"]] = iso(ora)
        if (ora - d) > timedelta(hours=sc["ore_primo_passaggio"]):
            reg["notizie"]["scartate"]["vecchie"] += 1
            continue
        if any(p in n["u"].lower() for p in sc["percorsi"]):
            reg["notizie"]["scartate"]["percorso"] += 1
            continue
        motivo = filtri.scarto(n["t"])
        if motivo:
            reg["notizie"]["scartate"][motivo] += 1
            es = reg["esempi_scarti"].setdefault(motivo, [])
            if len(es) < 10:
                es.append(n["t"])
            continue
        tenute.append(n)

    try:
        if vettori is None:
            vettori, traduttore = modelli.crea(modello, tabella)
        reg["modelli"]["vettori"] = vettori.nome
        reg["modelli"]["traduttore"] = traduttore.nome
    except Exception as e:
        # senza il modello di somiglianza non si possono fare storie: si registra e si pubblica com'è
        reg["esito"] = "modello non disponibile"
        reg["modelli"]["errori"].append(f"vettori: {str(e)[:300]}")
        for n in tenute:
            stato["viste"].pop(n["id"], None)  # riprovate al giro dopo
        scrivi_json(sp, stato)
        reg["durata_s"] = round(time.time() - t0, 1)
        scrivi(dati, stato, set(), [], fonti, ora, par, reg)
        return reg

    # 5. vettori su "titolo. estratto" in lingua originale, poi fuori tema
    m = vettori.codifica([f"{n['t']}. {n['e']}" for n in tenute])
    vett = {n["id"]: v for n, v in zip(tenute, m)}
    motore = Motore(stato, base, par, vettori, reg, ora, paesi_fonti={f["id"]: f.get("paese", "") for f in fonti})
    buone = []
    for n in tenute:
        if motore.proto.fuori_tema(vett[n["id"]], sc["fuori_tema_min"]):
            reg["notizie"]["scartate"]["fuori_tema"] += 1
        else:
            buone.append(n)

    # 4. traduci in italiano le lingue diverse dall'italiano (l'originale resta)
    per_lingua = {}
    for n in buone:
        if n["l"] != "it":
            per_lingua.setdefault(n["l"], []).append(n)
    for lingua, ns in per_lingua.items():
        try:
            testi = [n["t"] for n in ns] + [n["e"] for n in ns]
            out = traduttore.traduci(testi, lingua)
            for i, n in enumerate(ns):
                n["it"] = {"t": out[i], "e": out[len(ns) + i]} if n["e"] else {"t": out[i]}
        except Exception as e:
            reg["modelli"]["errori"].append(f"traduzione {lingua}: {str(e)[:200]}")
    reg["notizie"]["nuove"] = len(buone)

    ricostruito = stato.get("ricostruito") != par["ricostruzione"]["versione"]
    if ricostruito:
        pubblicate = [n for p in sorted((pathlib.Path(dati) / "giorni").glob("*.json")) for n in leggi_json(p, {}).get("notizie", [])]
        motore.ricostruisci(pubblicate, lambda n: filtri.scarto(filtri.titolo(n["t"], suffissi.get(n["f"], ()))))
    cambiate = motore.esegui(buone, vett, figli_forza)
    pota_stato(stato, ora, par)
    reg["durata_s"] = round(time.time() - t0, 1)
    scrivi(dati, stato, cambiate, buone, fonti, ora, par, reg)
    if ricostruito:
        riscrivi(dati, stato, par)
    scrivi_json(sp, stato)
    return reg
