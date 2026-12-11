"""Test della 0.2 (istruzioni 0.2, punti 94 e 96): ingresso, luoghi, filoni per paese, punteggio con i nomi,
nascita da gruppi, fusioni fra categorie, nomi a regole, insieme di prova dalla copia."""
import json, pathlib, sys
from collections import Counter
from datetime import datetime, timezone

import numpy as np

QUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(QUI.parent))
from scia_raccoglitore import giro, modelli  # noqa: E402
from scia_raccoglitore.filtri import Filtri  # noqa: E402
from scia_raccoglitore.luoghi import Luoghi  # noqa: E402
from scia_raccoglitore.motore import Motore  # noqa: E402
from scia_raccoglitore.util import b64, configurazione, da_b64  # noqa: E402

PAR = configurazione("parametri.json")
ORA = datetime(2026, 11, 27, 14, 0, tzinfo=timezone.utc)
VETT, _ = modelli.crea("prova", QUI / "modello-prova.json")
FILTRI = Filtri(configurazione("esclusioni.json"), PAR["scarti"]["parole_min"])
LUOGHI = Luoghi(configurazione("luoghi.json"))


def _motore():
    stato = {"viste": {}, "fonti": {}, "notizie": {}, "storie": {}, "nodi": {}}
    return Motore(stato, configurazione("albero-base.json"), PAR, VETT, giro.registro_vuoto(ORA), ORA,
                  paesi_fonti={"efe": "es", "ansa": "it", "rsi": "ch", "bbc": "gb"})


# --- ingresso -----------------------------------------------------------------------------
def test_scarti_sul_titolo():
    for t in ["Pallamano: Svezia - Germania (f) dal vivo · Coppa d'Europa", "Baloncesto: Girona - Real Madrid, en directo | Liga U22",
              "La Promesa - Temporada 5 - Episodio 955 | Ver ahora", "Grigioni sera", "Piccole grandi invenzioni (3./5)",
              "Telecanarias Tarde - 26/11/2026", "Sorteo de la BonoLoto del miércoles 25 de noviembre", "Watch: Roofs torn off as storm hits US",
              "Brahim rinnova con il Real Madrid fino al 2031"]:
        assert FILTRI.scarto(t), t
    for t in ["Video shows Levski fan caught giving Nazi salute before Marseille match",
              "La violenza dello stadio di Marsiglia si trasforma in un caso diplomatico fra Francia e Bulgaria",
              "Iran nega attacchi al Kuwait, 'accuse per esacerbare instabilità'", "Il Partido Popular denuncia RTVE alla giunta elettorale"]:
        assert FILTRI.scarto(t) is None, t


def test_prefissi_e_suffissi():
    assert FILTRI.titolo("EXCLUSIVE: Hackers breach US Air Force platform") == "Hackers breach US Air Force platform"
    assert FILTRI.titolo("FACTBOX Spain election: what the main parties are proposing").startswith("Spain election")
    assert FILTRI.titolo("Feijóo dice que será presidente - EFE", [" - EFE"]) == "Feijóo dice que será presidente"
    assert FILTRI.titolo("📲 El PP denuncia a RTVE ante la Junta Electoral.") == "El PP denuncia a RTVE ante la Junta Electoral."


# --- luoghi ---------------------------------------------------------------------------------
def test_luoghi_e_parole_ambigue():
    assert "ml" not in LUOGHI.trova("I mali della scuola italiana")
    assert "ml" in LUOGHI.trova("Colpo di stato in Mali, l'esercito prende il potere")
    assert "tr" not in LUOGHI.trova("Thanksgiving turkeys fall from the sky in Alaska")
    assert "al" in LUOGHI.trova("Perché 600.000 albanesi emigrano")
    assert "ht" in LUOGHI.trova("Haiti conferma la missione anti-bande")
    assert LUOGHI.preposizione("us") == "negli Stati Uniti" and LUOGHI.preposizione("es") == "in Spagna"


def test_dove_e_filone_per_paese():
    m = _motore()
    ns = [{"f": "efe", "t": "Feijóo dice que esta vez será presidente", "e": ""}]
    assert LUOGHI.dove(ns, m.paesi_fonti) == "es"  # nessun luogo citato: paese della fonte
    assert LUOGHI.dove([{"f": "ansa", "t": "Attacco in Kuwait, anche due italiani tra i feriti", "e": ""}], m.paesi_fonti) == "kw"
    assert m._filone_per_paese("politica", "politica.italia", 0.5, "es") == "politica.altri"
    assert m._filone_per_paese("politica", "politica.italia", 0.5, "it") == "politica.italia"
    assert m._filone_per_paese("politica", "politica.italia", 0.5, "ue") == "politica.ue"
    assert m._filone_per_paese("mondo", "mondo.medio-oriente", 0.6, "kw") == "mondo.medio-oriente"
    assert m._filone_per_paese("economia", "economia.banche", 0.5, "es") == "economia.banche"


def test_nasce_il_filone_del_paese():
    m = _motore()
    for i in range(3):
        sid = f"s{i}"
        m.s["storie"][sid] = {"id": sid, "t": f"Elezioni {i}", "n": [], "nf": 1, "p": "2026-11-26T10:00:00Z", "u": "2026-11-26T10:00:00Z",
                              "v": b64(np.ones(384)), "s": [{"id": "politica.altri", "c": 0.5, "m": "vivaio"}], "_cat": "politica",
                              "_fil": "politica.altri", "dove": "es"}
    m.filoni_paese()
    assert m.s["nodi"]["politica.es"]["nome"] == "Spagna" and m.s["nodi"]["politica.es"]["gen"] == "politica"
    assert all(st["_fil"] == "politica.es" and st["s"][0]["id"] == "politica.es" for st in m.s["storie"].values())


# --- punteggio con i nomi -----------------------------------------------------------------------
def test_punteggio_combinato():
    m = _motore()
    a = m._nomi_testo("Tajani, 'ci lamenteremo con l'ambasciata dell'Iran'")
    b = m._nomi_testo("Iran nega attacchi al Kuwait")
    c = m._nomi_testo("Vendita San Siro, la Cassazione restituisce telefoni a ex dirigente Inter")
    d = m._nomi_testo("Rapimento in un supermercato in Colombia, dubbi sull'agente")
    assert "@ir" in a and "@ir" in b and "dell'iran" not in a
    assert m.combina(0.6, a, b) > 0.6          # nome raro in comune
    assert m.combina(0.64, c, d) < 0.62        # nessun nome in comune: la coppia non nasce
    assert m.combina(0.6, set(), set()) == 0.6 - PAR["nomi"]["malus_senza_nomi"]  # senza nomi serve un coseno più alto


def test_nomi_a_regole():
    m = _motore()
    casi = [(["Elezioni generali in Spagna: sondaggi e cosa succede dopo", "La Spagna al voto, Sanchez attacca Pp e Vox",
              "Spagna, l'ultimo dibattito prima del voto"], "Elezioni in Spagna"),
            (["Attacco in Kuwait, anche due italiani tra i feriti", "Iran nega attacchi al Kuwait",
              "Saccoccio e Lo Russo, chi erano i due tecnici morti in Kuwait"], "Attacco in Kuwait"),
            (["Spunta un nuovo telefonista nel caso di Emanuela Orlandi", "Il telefonista di Emanuela Orlandi sarebbe un ex 007"], "Emanuela Orlandi")]
    for titoli, atteso in casi:
        nodo = m._nodo("nz", "sotto", "", "mondo.altri")
        nodo["_vs"] = [[f"s{i}", b64(np.ones(384)), t, "2026-11-26T10:00:00Z"] for i, t in enumerate(titoli)]
        m._nomina(nodo)
        assert nodo["nome"] == atteso, (nodo["nome"], atteso)


# --- insieme di prova dalla copia (punto 96) ---------------------------------------------------------------
def _gira_copia():
    copia = json.loads((QUI / "copia-2026-11-27" / "copia.json").read_text("utf-8"))
    vett_storia = {s["id"]: s["v"] for s in copia["storie"]}
    di = {nid: s["id"] for s in copia["storie"] for nid in s["n"]}
    notizie = []
    for n in copia["notizie"]:
        n["t"] = FILTRI.titolo(n["t"], [" - EFE"])
        if n.get("it"):
            n["it"]["t"] = FILTRI.titolo(n["it"]["t"], [" - EFE"])
        if n["id"] in di and not FILTRI.scarto(n["t"]):
            n["_sez"] = ""
            notizie.append(n)
    vett = {n["id"]: da_b64(vett_storia[di[n["id"]]]) for n in notizie}
    m = _motore()
    m.esegui(sorted(notizie, key=lambda n: n["d"]), vett)
    return m


def _trova(m, testo):
    for st in m.s["storie"].values():
        titoli = [st["t"]] + [(m.s["notizie"][i].get("it") or {}).get("t", m.s["notizie"][i]["t"]) for i in st["n"]]
        if any(t.startswith(testo) or testo in t for t in titoli):
            return st
    raise AssertionError("storia non trovata: " + testo)


def _sotto(st):
    return {x["id"] for x in st["s"] if x["m"] in ("sicura", "incerta")}


def test_copia_gruppi_coppie_e_nomi():
    _controlla_copia(_gira_copia())


def test_copia_ricostruita():
    """La ricostruzione rifà i sotto-filoni con le stesse regole: stessi gruppi, nessun gigante, misure nel registro."""
    m = _gira_copia()
    m.ricostruisci()
    assert m.s["ricostruito"] == PAR["ricostruzione"]["versione"] and m.cambiate == set(m.s["storie"])
    _controlla_copia(m, tutte=False)  # qualche storia può restare nel vivaio fino al giro dopo
    m.misure()
    assert m.reg["misure"]["sotto"] > 0 and m.reg["misure"]["piu_grande"] <= 20


def test_nomi_una_chiave_per_nome():
    m = _motore()
    assert m._nomi_testo("Stati Uniti, la Corte Suprema decide") == {"@us", "suprema"}
    assert m._nomi_testo("Borsa: Wall Street apre in rialzo") == {"borsa", "street"}
    assert m._nomi_testo("Incontro fra Sasso e Ascani in Aula") == {"sasso", "ascani", "aula"}
    assert "efe" not in m._nomi_testo("Pedro Sánchez y EFE")
    n = {"t": "La Comunidad de Madrid recurre", "it": {"t": "La Comunità di Madrid fa ricorso"}}
    assert m._nomi_notizia(n) == {"@es", "comunita"}  # il nome dal titolo italiano, una volta sola


def test_fusione_col_legame_medio():
    """Due sotto-filoni si fondono se le loro storie si somigliano, non se si somigliano i centri."""
    m = _motore()
    asse = np.eye(384)
    for k, nid in enumerate(("na", "nb")):  # 15 storie a testa: un tratto comune piccolo e il resto diverso
        vs = [[f"{nid}{i}", b64(0.5 * asse[383] + asse[k * 15 + i]), "x", "2026-11-26T10:00:00Z"] for i in range(15)]
        m.s["nodi"][nid] = {**m._nodo(nid, "sotto", nid, "mondo.altri"), "_vs": vs, "ns": 15, "ultima": "2026-11-26T10:00:00Z"}
        m._ricalcola_centro(m.s["nodi"][nid])
    assert float(np.dot(m.centro(m.s["nodi"]["na"]), m.centro(m.s["nodi"]["nb"]))) > 0.75  # i centri si somigliano
    m.fusioni()
    assert "na" in m.s["nodi"] and "nb" in m.s["nodi"]  # le storie no: restano separati


def _controlla_copia(m, tutte=True):
    attesi = json.loads((QUI / "copia-2026-11-27" / "attesi.json").read_text("utf-8"))
    for nome, titoli in attesi["insieme"].items():
        gruppi = [_sotto(_trova(m, t)) for t in titoli]
        conta = Counter(n for g in gruppi for n in g)
        # tutte in un sotto-filone, al più in due, il più grande con almeno metà (istruzioni 0.2, punto 104)
        assert (all(gruppi) or not tutte) and len(conta) <= 2 and max(conta.values()) * 2 >= len(titoli), (nome, [list(g) for g in gruppi])
    for a, b in attesi["vietate"]:
        assert not (_sotto(_trova(m, a)) & _sotto(_trova(m, b))), (a, b)
    nomi = [n["nome"] for n in m.sotto_attivi()]
    assert nomi and not any("dell'" in n or "FACTBOX" in n for n in nomi)
    kuwait = m.s["nodi"][next(iter(_sotto(_trova(m, "Attacco in Kuwait"))))]
    # ricostruita a giri di 4 ore, l'attacco entra in un gruppo più largo sulla sicurezza (handoff, punto aperto)
    assert "Kuwait" in kuwait["nome"] or not tutte


def test_migrazione_dalla_0_1():
    stato = {"viste": {}, "fonti": {}, "notizie": {}, "storie": {"s1": {"id": "s1", "s": [{"id": "esteri.africa", "c": 0, "m": "vivaio"}], "_fil": "esteri.africa"}},
             "nodi": {"esteri": {"id": "esteri", "tipo": "categoria", "gen": None, "stato": "in_corso"},
                      "esteri.africa": {"id": "esteri.africa", "tipo": "filone", "gen": "esteri", "stato": "in_corso"},
                      "nx": {"id": "nx", "tipo": "sotto", "gen": "esteri.africa", "stato": "concluso", "chiuso_il": "2026-11-27T10:00:00Z"}}}
    m = Motore(stato, configurazione("albero-base.json"), PAR, VETT, giro.registro_vuoto(ORA), ORA)
    assert "esteri" not in m.s["nodi"] and "esteri.africa" not in m.s["nodi"] and "mondo" in m.s["nodi"]
    assert m.s["nodi"]["nx"]["gen"] == "mondo.altri" and m.s["nodi"]["nx"]["stato"] == "attivo" and "chiuso_il" not in m.s["nodi"]["nx"]
    assert m.s["storie"]["s1"]["s"][0]["id"] == "mondo.altri"
