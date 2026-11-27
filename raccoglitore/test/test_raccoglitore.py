"""Test del raccoglitore con feed finti e modelli di prova (python -m pytest raccoglitore/test)."""
import csv, json, pathlib, sys
from datetime import datetime, timedelta, timezone

import numpy as np
import pytest

QUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(QUI.parent))
sys.path.insert(0, str(QUI))

from scia_raccoglitore import giro, modelli, prove  # noqa: E402
from scia_raccoglitore.leggi import LettoreFile, pulisci_url, voci  # noqa: E402
from scia_raccoglitore.motore import Motore, gruppi_medi, ha_chiusura, parole_chiusura  # noqa: E402
from scia_raccoglitore.util import b64, configurazione, iso, nomi_maiuscoli, taglia  # noqa: E402
import simula  # noqa: E402

PAR = configurazione("parametri.json")
ORA = datetime(2026, 11, 27, 12, 0, tzinfo=timezone.utc)
VETT, TRAD = modelli.crea("prova", QUI / "modello-prova.json")


@pytest.fixture(scope="module")
def sim(tmp_path_factory):
    d = tmp_path_factory.mktemp("sim")
    registri = simula.simula(d)
    return d, registri


def _carica(d):
    notizie, storie = {}, {}
    for p in sorted((d / "dati" / "giorni").glob("*.json")) + sorted((d / "dati" / "ore").glob("*.json")):
        x = json.loads(p.read_text("utf-8"))
        notizie.update({n["id"]: n for n in x["notizie"]})
        storie.update({s["id"]: s for s in x["storie"]})
    nodi = {n["id"]: n for n in json.loads((d / "dati" / "albero.json").read_text("utf-8"))["nodi"]}
    return notizie, storie, nodi


# --- normalizzazione --------------------------------------------------------------
def test_url_senza_tracciamento():
    u = pulisci_url("https://x.it/a/b.html?id=3&utm_source=rss&fbclid=zz#c", PAR["normalizza"]["parametri_tracciamento"])
    assert u == "https://x.it/a/b.html?id=3"


def test_estratto_tagliato_a_fine_parola():
    t = taglia("parola " * 60, 280)
    assert len(t) <= 281 and t.endswith("…") and not t[:-1].endswith(" ")


def test_voci_google_news_senza_testata():
    fonti = json.loads((QUI / "feed" / "fonti-prova.json").read_text("utf-8"))["fonti"]
    rsi = next(f for f in fonti if f["id"] == "rsi")
    cont = (QUI / "feed" / "rsi.xml").read_bytes()
    vs = voci(cont, rsi, rsi["feed"][0], ORA, PAR)
    assert vs and all("RSI Radiotelevisione" not in v["t"] for v in vs)
    assert all(v["e"] == "" for v in vs)  # l'estratto ripeteva il titolo


def test_voci_atom_rdf_e_date_utc():
    fonti = {f["id"]: f for f in json.loads((QUI / "feed" / "fonti-prova.json").read_text("utf-8"))["fonti"]}
    for fid, file in (("euronews", "euronews.atom"), ("dw", "dw.xml")):
        vs = voci((QUI / "feed" / file).read_bytes(), fonti[fid], fonti[fid]["feed"][0], ORA, PAR)
        assert vs and all(v["d"].endswith("Z") and v["l"] == fonti[fid]["lingue"][0] for v in vs)
        assert all("utm_" not in v["u"] for v in vs)


def test_nomi_maiuscoli():
    assert "Levante" in nomi_maiuscoli("Rinviata l'udienza per il porto di Levante")
    assert "Porto di Levante" in nomi_maiuscoli("Porto di Levante rinviata", inizio=True)


# --- giro completo sui feed finti --------------------------------------------------
def test_scarti(sim):
    _, registri = sim
    sc = {k: sum(r["notizie"]["scartate"][k] for r in registri) for k in ("percorso", "fuori_tema")}
    assert sc["percorso"] >= 3          # opinione, sport, diretta
    assert sc["fuori_tema"] >= 2        # calcio senza percorso, cinema
    notizie, _, _ = _carica(sim[0])
    titoli = " ".join(n["t"] for n in notizie.values())
    for parola in ("Juventus", "Champions", "cinéma", "commento", "Live"):
        assert parola not in titoli


def test_stesso_fatto_in_quattro_lingue(sim):
    notizie, storie, _ = _carica(sim[0])
    st = next(s for s in storie.values() if "terza udienza" in s["t"])
    lingue = {notizie[i]["l"] for i in st["n"]}
    assert lingue == {"it", "de", "en", "fr"} and st["nf"] == 4 and st["tl"] == "it"


def test_traduzioni_segnalate(sim):
    notizie, _, _ = _carica(sim[0])
    estere = [n for n in notizie.values() if n["l"] != "it"]
    assert estere and all(n.get("it", {}).get("t") for n in estere)
    assert all("it" not in n for n in notizie.values() if n["l"] == "it")


def test_sotto_filoni_figli_chiusura_riapertura(sim):
    _, storie, nodi = _carica(sim[0])
    sotto = [n for n in nodi.values() if n["tipo"] == "sotto"]
    porto = next(n for n in sotto if n["nome"].startswith("Porto di Levante"))
    figli = [n for n in sotto if n.get("gen") == porto["id"]]
    assert len(figli) >= 2 and all(f.get("prime") for f in figli)
    trattato = next(n for n in sotto if "acque" in n["nome"].lower())
    assert trattato["stato"] == "concluso" and trattato["chiuso_il"].startswith("2026-11-27")
    legge = next(n for n in sotto if n["nome"].startswith("Legge elettorale"))
    assert legge["stato"] == "in_corso" and legge.get("riaperto_il")
    ch = storie[trattato["ch"]]
    assert ch["ch"] is True and ch["nf"] >= 2


def test_storia_incerta_e_vivaio(sim):
    _, storie, _ = _carica(sim[0])
    modi = {x["m"] for s in storie.values() for x in s["s"]}
    assert {"sicura", "incerta", "sciolta"} <= modi
    assert any(x["m"] == "vivaio" for s in storie.values() for x in s["s"])


def test_formati_sezione_f(sim):
    d = sim[0] / "dati"
    ind = json.loads((d / "indice.json").read_text("utf-8"))
    assert set(ind) >= {"v", "giro", "ore", "giorni", "albero", "fonti"}
    assert len((d / "indice.json").read_bytes()) < 20000
    for e in ind["ore"] + ind["giorni"]:
        assert len(e["sha"]) == 12
    notizie, storie, nodi = _carica(sim[0])
    for n in notizie.values():
        assert set(n) <= {"id", "f", "l", "u", "t", "e", "it", "d"} and len(n["e"]) <= 281
    for s in storie.values():
        assert set(s) <= {"id", "t", "tl", "n", "nf", "p", "u", "v", "s", "ch"}
        assert len(np.frombuffer(__import__("base64").b64decode(s["v"]), dtype=np.int8)) == 384
        for x in s["s"]:
            assert x["m"] in ("sicura", "incerta", "vivaio", "sciolta") and x["id"] in nodi
    for n in nodi.values():
        assert n["tipo"] in ("categoria", "filone", "sotto")
        assert not any(k.startswith("_") for k in n)
    giro_ = json.loads((d / "giro.json").read_text("utf-8"))
    assert {"ora", "fonti", "notizie", "storie", "sotto", "durata_s"} <= set(giro_)
    assert len(nodi) >= 9 + 40


def test_fonte_che_fallisce_non_ferma_il_giro(tmp_path):
    fonti = json.loads((QUI / "feed" / "fonti-prova.json").read_text("utf-8"))
    fonti["fonti"][2]["feed"] = [{"url": "prova:non-esiste.xml", "lingua": "en", "sezione": ""}]
    fp = tmp_path / "fonti.json"
    fp.write_text(json.dumps(fonti), "utf-8")
    reg = giro.esegui(tmp_path / "dati", tmp_path / "stato", feed_cartella=QUI / "feed", fonti_file=fp,
                      ora=ORA, simula=True, vettori=VETT, traduttore=TRAD)
    assert reg["esito"] == "ok" and any(f["id"] == "bbc" for f in reg["fonti"]["fallite"])
    stato = json.loads((tmp_path / "dati" / "fonti-stato.json").read_text("utf-8"))
    assert stato["bbc"]["ok"] is False and "non trovato" in stato["bbc"]["errore"]


def test_modello_che_fallisce(tmp_path, monkeypatch):
    def rotto(*a, **k):
        raise RuntimeError("niente rete verso Hugging Face")
    monkeypatch.setattr(modelli, "crea", rotto)
    reg = giro.esegui(tmp_path / "dati", tmp_path / "stato", modello="vero", feed_cartella=QUI / "feed",
                      fonti_file=QUI / "feed" / "fonti-prova.json", ora=ORA, simula=True)
    assert reg["esito"] == "modello non disponibile" and (tmp_path / "dati" / "giro.json").exists()


def test_traduzione_che_fallisce(tmp_path):
    class Rotto(modelli.Traduttore):
        nome = "rotto"

        def traduci(self, testi, lingua):
            raise RuntimeError("modello de-it assente")
    reg = giro.esegui(tmp_path / "dati", tmp_path / "stato", feed_cartella=QUI / "feed", fonti_file=QUI / "feed" / "fonti-prova.json",
                      ora=ORA, simula=True, vettori=VETT, traduttore=Rotto())
    assert reg["esito"] == "ok" and any("traduzione" in e for e in reg["modelli"]["errori"])


# --- motore con vettori costruiti a mano ----------------------------------------------------
def _motore(stato=None):
    stato = stato or {"viste": {}, "fonti": {}, "notizie": {}, "storie": {}, "nodi": {}}
    reg = giro.registro_vuoto(ORA)
    m = Motore(stato, configurazione("albero-base.json"), configurazione("parole-chiusura.json"), PAR, VETT, reg, ORA)
    m._freq_tot, m._titoli_mese = {}, 1
    return m


def _vettore(seme, base=None, rumore=0.0):
    r = np.random.default_rng(seme)
    v = r.normal(size=384) if base is None else base + rumore * r.normal(size=384) / np.sqrt(384)
    return v / np.linalg.norm(v)


def _storia(m, sid, v, giorno, titolo="Storia di prova", fil="giustizia.inchieste", nf=1):
    d = iso(ORA - timedelta(days=giorno))
    st = {"id": sid, "t": titolo, "tl": "it", "n": [sid + "n"], "nf": nf, "p": d, "u": d, "v": b64(v), "s": [], "ch": False,
          "_fil": fil, "_cat": fil.split(".")[0]}
    m.s["notizie"][sid + "n"] = {"id": sid + "n", "f": "ansa", "l": "it", "u": "u", "t": titolo, "e": "", "d": d, "_v": b64(v)}
    m.s["storie"][sid] = st
    return st


def test_figli_raggruppamento_medio():
    a, b = _vettore(1), _vettore(2)
    m = np.stack([_vettore(10 + i, a, 0.5) for i in range(6)] + [_vettore(20 + i, b, 0.5) for i in range(6)])
    gruppi = gruppi_medi(m, PAR["figli"]["soglia"])
    assert sorted(sorted(g) for g in gruppi) == [list(range(6)), list(range(6, 12))]


def test_figli_nascono_la_domenica():
    m = _motore()
    a, b = _vettore(1), _vettore(2)
    centro = (a + b) / np.linalg.norm(a + b)
    nodo = m._nodo("nx", "sotto", "Vicenda", "giustizia.inchieste")
    m.s["nodi"]["nx"] = nodo
    for i in range(14):
        st = _storia(m, f"s{i}", _vettore(30 + i, a if i < 7 else b, 0.5), 40 - i, f"Vicenda {'indagini' if i < 7 else 'processo'} {i}")
        st["s"] = [{"id": "nx", "c": 0.8, "m": "sicura"}]
        m._entra(st, nodo, True, "incerta")
    assert float(np.dot(centro, centro)) > 0.99
    m.figli(forza=True)
    figli = [n for n in m.s["nodi"].values() if n.get("gen") == "nx"]
    assert len(figli) == 2 and all(len(f["prime"]) >= PAR["figli"]["min_gruppo"] for f in figli)
    assert all(any(x["id"] == "nx" for x in m.s["storie"]["s0"]["s"]) for _ in [0])  # resta nel genitore


def test_fusione_conserva_alias():
    m = _motore()
    a = _vettore(5)
    for k, giorno in (("na", 10), ("nb", 2)):
        n = m._nodo(k, "sotto", k, "giustizia.processi")
        n["nato"] = iso(ORA - timedelta(days=giorno))
        m.s["nodi"][k] = n
        st = _storia(m, "s" + k, _vettore(50 + giorno, a, 0.05), giorno)
        st["s"] = [{"id": k, "c": 0.9, "m": "sicura"}]
        m._entra(st, n, True, "incerta")
    m.fusioni()
    assert "nb" not in m.s["nodi"] and "nb" in m.s["nodi"]["na"]["alias"]
    assert m.s["storie"]["snb"]["s"][0]["id"] == "na"


def test_assegnazione_sicura_incerta_vivaio_e_piu_filoni():
    m = _motore()
    a, b = _vettore(7), _vettore(8)
    for k, v, fil in (("n1", a, "giustizia.processi"), ("n2", b, "politica.italia")):
        n = m._nodo(k, "sotto", k, fil)
        m.s["nodi"][k] = n
        st = _storia(m, "base" + k, v, 5, fil=fil)
        m._entra(st, n, True, "incerta")
    mix = (a + b) / np.linalg.norm(a + b)       # somiglianza ~0,71 con entrambi
    lontana = _vettore(99)
    for sid, v in (("mista", mix), ("sola", lontana)):
        _storia(m, sid, v, 0)
        m.cambiate.add(sid)
    m.assegna_sotto()
    mista = {x["id"]: x["m"] for x in m.s["storie"]["mista"]["s"]}
    assert mista == {"n1": "sicura", "n2": "sicura"}
    assert m.s["storie"]["sola"]["s"][0]["m"] == "vivaio"


def test_vivaio_coppia_e_tre_fonti():
    m = _motore()
    a = _vettore(11)
    _storia(m, "v1", _vettore(12, a, 0.6), 2)["_viv"] = iso(ORA)
    _storia(m, "v2", _vettore(13, a, 0.6), 1)["_viv"] = iso(ORA)
    _storia(m, "v3", _vettore(14), 1, nf=3)["_viv"] = iso(ORA)
    _storia(m, "v4", _vettore(15), 9)["_viv"] = iso(ORA - timedelta(days=8))
    m.s["storie"]["v4"]["s"] = [{"id": "giustizia.inchieste", "c": 0.1, "m": "vivaio"}]
    m.vivaio()
    nati = m.reg["sotto"]["nati"]
    assert len(nati) == 2 and sorted(x["storie"] for x in nati) == [1, 2]
    assert m.s["storie"]["v4"]["s"][0]["m"] == "sciolta"


def test_chiusura_parole_e_fonti():
    ch = parole_chiusura(configurazione("parole-chiusura.json"))
    assert ha_chiusura([{"l": "de", "t": "Urteil im Prozess", "e": ""}], ch)
    assert ha_chiusura([{"l": "en", "t": "Treaty signed", "e": ""}], ch)
    assert not ha_chiusura([{"l": "it", "t": "Firme raccolte per il quesito", "e": ""}], ch)
    assert ha_chiusura([{"l": "it", "t": "Accordo firmato", "e": ""}], ch)


def test_nomi_dei_sotto_filoni(sim):
    _, _, nodi = _carica(sim[0])
    nomi = [n["nome"] for n in nodi.values() if n["tipo"] == "sotto"]
    assert any(n.startswith("Porto di Levante") for n in nomi)
    assert any(n.startswith("Legge elettorale") for n in nomi)
    assert "Processo" in nomi
    assert all(n and n != "Senza nome" for n in nomi)


# --- fogli di controllo ------------------------------------------------------------------
def test_fogli_p2_p4(sim, tmp_path):
    prove.foglio_p2(sim[0] / "dati", tmp_path / "p2.csv")
    prove.foglio_p4(sim[0] / "dati", tmp_path / "p4.csv")
    raw = (tmp_path / "p2.csv").read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf")
    righe = list(csv.reader((tmp_path / "p2.csv").read_text("utf-8-sig").splitlines(), delimiter=";"))
    assert righe[0][-4:] == ["giusto", "sbagliato", "dubbio", "nota"]
    fid = [r[8] for r in righe[1:] if r[0] == "assegnazione"]
    assert fid and all("," in x and "." not in x for x in fid)
    p4 = list(csv.reader((tmp_path / "p4.csv").read_text("utf-8-sig").splitlines(), delimiter=";"))
    assert {r[0] for r in p4[1:]} <= {"EN", "FR", "ES", "DE"} and len(p4) > 5
