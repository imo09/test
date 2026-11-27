"""Passi 6-8 e manutenzione dell'albero: storie, categoria e filone, sotto-filoni,
vivaio, figli, fusioni, nomi, chiusura e riapertura. Nessuna rete, nessun dato dell'utente."""
import math, re
from collections import Counter
from datetime import timedelta

import numpy as np

from .util import (VUOTE, b64, coseno, da_b64, da_iso, giorno, iso, nomi_maiuscoli, norm,
                   parole, senza_accenti, sha1)


# --- prototipi ---------------------------------------------------------------
class Prototipi:
    """Vettori di riferimento di filoni, categorie ed esclusi, più gli elenchi di parole."""

    def __init__(self, base, vettori):
        self.base = base
        self.filoni, self.cat_di, self.nomi = {}, {}, {}
        testi, chiavi = [], []
        for c in base["categorie"]:
            self.nomi[c["id"]] = c["nome"]
            for f in c["filoni"]:
                self.cat_di[f["id"]] = c["id"]
                self.nomi[f["id"]] = f["nome"]
                for t in [f["frase"]] + f["parole"]:
                    testi.append(t); chiavi.append(f["id"])
        for e in base["esclusi"]:
            for t in [e["frase"]] + e["parole"]:
                testi.append(t); chiavi.append("x:" + e["id"])
        m = vettori.codifica(testi)
        acc = {}
        for k, v in zip(chiavi, m):
            acc.setdefault(k, []).append(v)
        self.vet = {k: norm(np.mean(vs, axis=0)) for k, vs in acc.items()}
        self.esclusi = [k for k in self.vet if k.startswith("x:")]
        self.ids_filoni = [k for k in self.vet if not k.startswith("x:")]
        self.mat = np.stack([self.vet[k] for k in self.ids_filoni])
        self.matx = np.stack([self.vet[k] for k in self.esclusi])
        self.sezioni = {}
        for c in base["categorie"]:
            for s in c.get("sezioni", []):
                self.sezioni[s] = c["id"]
        self.aree = {k: [senza_accenti(x.lower()) for x in v] for k, v in base["aree"].items()}
        self.elenchi = {k: [senza_accenti(x.lower()) for x in v] for k, v in base["elenchi"].items()}
        self.area_di, self.elenco_di = {}, {}
        for c in base["categorie"]:
            for f in c["filoni"]:
                if f.get("area"):
                    self.area_di[f["id"]] = f["area"]
                if f.get("elenco"):
                    self.elenco_di[f["id"]] = f["elenco"]

    def sim_categorie(self, v):
        s = self.mat @ v
        per_cat = {}
        for k, x in zip(self.ids_filoni, s):
            c = self.cat_di[k]
            per_cat[c] = max(per_cat.get(c, -1), float(x))
        return per_cat, float((self.matx @ v).max())

    def fuori_tema(self, v, minimo):
        per_cat, escl = self.sim_categorie(v)
        best = max(per_cat.values())
        return best < minimo or escl > best

    def assegna(self, v, testo, sezioni, par):
        """Categoria e filone di una storia: 0,70 prototipi + 0,30 sezione, più elenchi."""
        low = " " + senza_accenti(testo.lower()) + " "
        sim = dict(zip(self.ids_filoni, (self.mat @ v).tolist()))
        for f, area in self.area_di.items():
            if any(f" {p} " in low for p in self.aree[area]):
                sim[f] += par["bonus_elenchi"]
        for f, el in self.elenco_di.items():
            if any(f" {p} " in low or f" {p}," in low for p in self.elenchi[el]):
                sim[f] += par["bonus_elenchi"]
        quota = Counter(self.sezioni.get(s) for s in sezioni if self.sezioni.get(s))
        tot = len(sezioni) or 1
        punti = {}
        for f, s in sim.items():
            c = self.cat_di[f]
            punti[c] = max(punti.get(c, -9), par["peso_prototipi"] * s + par["peso_sezione"] * quota.get(c, 0) / tot)
        cat = max(punti, key=punti.get)
        fil = max((f for f in sim if self.cat_di[f] == cat), key=lambda f: sim[f])
        return cat, fil, sim[fil]


# --- utilità di storia -----------------------------------------------------------
def parole_chiusura(tabella):
    return {l: [senza_accenti(p.lower()) for p in ps] for l, ps in tabella.items() if not l.startswith("_")}


def ha_chiusura(notizie, chiusura):
    for n in notizie:
        testi = [(n["l"], n["t"] + " " + n["e"])]
        if n.get("it"):
            testi.append(("it", n["it"]["t"] + " " + n["it"].get("e", "")))
        for l, t in testi:
            low = " " + senza_accenti(t.lower()) + " "
            if any(re.search(r"(?<![a-z])" + re.escape(p) + r"(?![a-z])", low) for p in chiusura.get(l, [])):
                return True
    return False


def titolo_it(storia, notizie):
    if storia.get("tl") == "it":
        return storia["t"]
    for nid in storia["n"]:
        n = notizie.get(nid)
        if n and n.get("it"):
            return n["it"]["t"]
    return storia["t"]


class Motore:
    def __init__(self, stato, base, chiusura, par, vettori, registro, ora):
        self.s, self.par, self.reg, self.ora = stato, par, registro, ora
        self.base = base
        self.chiusura = parole_chiusura(chiusura)
        self.proto = Prototipi(base, vettori)
        self.cambiate = set()
        self._assicura_albero()

    # --- albero ------------------------------------------------------------------
    def _assicura_albero(self):
        nodi = self.s.setdefault("nodi", {})
        for c in self.base["categorie"]:
            nodi.setdefault(c["id"], self._nodo(c["id"], "categoria", c["nome"], None))
            for f in c["filoni"]:
                n = nodi.setdefault(f["id"], self._nodo(f["id"], "filone", f["nome"], c["id"]))
                n["parole"] = f["parole"][:8]

    def _nodo(self, id_, tipo, nome, gen):
        return {"id": id_, "tipo": tipo, "nome": nome, "gen": gen, "nato": iso(self.ora), "alias": [],
                "parole": [], "ns": 0, "ultima": None, "stato": "in_corso", "chiuso_il": None}

    def sotto_attivi(self):
        return [n for n in self.s["nodi"].values() if n["tipo"] == "sotto" and n["stato"] != "archiviato"]

    def centro(self, nodo):
        return da_b64(nodo["_c"]) if nodo.get("_c") else None

    def _ricalcola_centro(self, nodo):
        vs = nodo.get("_vs", [])[-self.par["centro"]["ultime"]:]
        if vs:
            nodo["_c"] = b64(norm(np.mean([da_b64(x[1]) for x in vs], axis=0)))

    # --- passo 6: storie -------------------------------------------------------------
    def raggruppa(self, nuove, vett):
        """nuove: notizie con vettore in vett[id]. Le unisce alla storia più vicina o ne apre una."""
        storie, notizie = self.s["storie"], self.s["notizie"]
        soglia, fin = self.par["storie"]["soglia"], self.par["storie"]["finestra_ore"]
        aperte = [st for st in storie.values() if st.get("v")]
        for n in sorted(nuove, key=lambda x: x["d"]):
            v = vett[n["id"]]
            dn = da_iso(n["d"])
            best, bs = None, soglia
            for st in aperte:
                if abs((dn - da_iso(st["u"])).total_seconds()) / 3600 >= fin:
                    continue
                sim = float(np.dot(v, da_b64(st["v"])))
                if sim >= bs:
                    best, bs = st, sim
            notizie[n["id"]] = {**{k: n[k] for k in ("id", "f", "l", "u", "t", "e", "d")}, **({"it": n["it"]} if n.get("it") else {}),
                               "_v": b64(v), "_sez": n.get("_sez", "")}
            if best is None:
                best = {"id": "s" + sha1(n["id"] + n["d"], 12), "t": n["t"], "tl": n["l"], "n": [], "nf": 0,
                        "p": n["d"], "u": n["d"], "v": b64(v), "s": [], "ch": False}
                storie[best["id"]] = best
                aperte.append(best)
                self.reg["storie"]["nuove"] += 1
            elif best["id"] not in self.cambiate:
                self.reg["storie"]["aggiornate"] += 1
            best["n"].append(n["id"])
            self._aggiorna_storia(best)
            self.cambiate.add(best["id"])

    def _aggiorna_storia(self, st):
        ns = [self.s["notizie"][i] for i in st["n"] if i in self.s["notizie"]]
        vs = np.stack([da_b64(n["_v"]) for n in ns])
        c = norm(vs.mean(axis=0))
        st["v"] = b64(c)
        st["nf"] = len({n["f"] for n in ns})
        st["p"] = min(n["d"] for n in ns)
        st["u"] = max(n["d"] for n in ns)
        sims = vs @ c
        ordine = sorted(range(len(ns)), key=lambda i: (ns[i]["l"] != "it", -sims[i]))
        scelta = ns[ordine[0]]
        st["t"], st["tl"] = scelta["t"], scelta["l"]
        st["_sez"] = [n.get("_sez", "") for n in ns]

    # --- passo 7: categoria e filone ---------------------------------------------------
    def categoria_e_filone(self):
        for sid in self.cambiate:
            st = self.s["storie"][sid]
            ns = [self.s["notizie"][i] for i in st["n"] if i in self.s["notizie"]]
            testo = " ".join(n["t"] + " " + n["e"] for n in ns)
            cat, fil, sim = self.proto.assegna(da_b64(st["v"]), testo, st.get("_sez", []), self.par["assegna"])
            st["_cat"], st["_fil"] = cat, fil
            if sim < self.par["assegna"]["filone_min"]:
                self.reg["senza_posto"].append({"storia": sid, "titolo": st["t"], "filone_vicino": fil, "somiglianza": round(sim, 3)})

    # --- nomi rari ----------------------------------------------------------------------
    def _nomi_storia(self, st):
        out = set()
        for nid in st["n"]:
            n = self.s["notizie"].get(nid)
            if not n:
                continue
            for t in [n["t"]] + ([n["it"]["t"]] if n.get("it") else []):
                for g in nomi_maiuscoli(t):
                    out.update(w.lower() for w in g.split() if w.lower() not in VUOTE and len(w) > 2)
        return out

    def _aggiorna_frequenze(self):
        freq = self.s.setdefault("freq", {})
        oggi = freq.setdefault(giorno(self.ora), {})
        for sid in self.cambiate:
            for w in self._nomi_storia(self.s["storie"][sid]):
                oggi[w] = oggi.get(w, 0) + 1
        limite = giorno(self.ora - timedelta(days=self.par["nomi"]["giorni_ctfidf"]))
        for g in [g for g in freq if g < limite]:
            del freq[g]
        tot = Counter()
        for d in freq.values():
            tot.update(d)
        self._freq_tot = tot
        self._titoli_mese = max(1, sum(len(st["n"]) for st in self.s["storie"].values()))

    def _rari(self, nomi):
        q = self.par["assegna"]["nome_raro_quota"]
        return {w for w in nomi if self._freq_tot.get(w, 0) <= max(2, q * self._titoli_mese)}

    # --- passo 8: sotto-filoni ------------------------------------------------------------
    def _punteggi(self, st):
        v = da_b64(st["v"])
        rari = self._rari(self._nomi_storia(st))
        out = []
        for nodo in self.sotto_attivi():
            c = self.centro(nodo)
            if c is None:
                continue
            p = float(np.dot(v, c))
            if rari & set(nodo.get("_nm", {})):
                p += self.par["assegna"]["bonus_nome_raro"]
            out.append((p, nodo))
        out.sort(key=lambda x: -x[0])
        return out

    def _parenti(self, a, b):
        nodi = self.s["nodi"]

        def antenati(x):
            out = set()
            while x:
                out.add(x)
                x = nodi.get(x, {}).get("gen")
            return out
        return a in antenati(b) or b in antenati(a)

    def assegna_sotto(self):
        pa = self.par["assegna"]
        for sid in sorted(self.cambiate, key=lambda i: self.s["storie"][i]["p"]):
            st = self.s["storie"][sid]
            vecchi = {x["id"] for x in st["s"] if x["m"] in ("sicura", "incerta")}
            punti = self._punteggi(st)
            nuovi = []
            if punti and punti[0][0] >= pa["sotto_incerta"]:
                p0, n0 = punti[0]
                nuovi.append({"id": n0["id"], "c": round(p0, 3), "m": "sicura" if p0 >= pa["sotto_sicura"] else "incerta"})
                for p, n in punti[1:]:
                    if len(nuovi) >= pa["piu_filoni_max"] or p < pa["piu_filoni_min"]:
                        break
                    if any(self._parenti(n["id"], x["id"]) for x in nuovi):
                        continue
                    nuovi.append({"id": n["id"], "c": round(p, 3), "m": "sicura" if p >= pa["sotto_sicura"] else "incerta"})
            if nuovi:
                st["s"] = nuovi
                st.pop("_viv", None)
                st.pop("_sc", None)
            elif not vecchi:
                st.setdefault("_viv", iso(self.ora))
                st["s"] = [{"id": st["_fil"], "c": round(punti[0][0], 3) if punti else 0, "m": "vivaio"}]
            for x in nuovi:
                self._entra(st, self.s["nodi"][x["id"]], x["id"] not in vecchi, x["m"])
            for vid in vecchi - {x["id"] for x in nuovi}:
                self._esce(st, vid)
        self._conta_filoni()

    def _entra(self, st, nodo, nuovo, modo):
        vs = nodo.setdefault("_vs", [])
        vs[:] = [x for x in vs if x[0] != st["id"]] + [[st["id"], st["v"], titolo_it(st, self.s["notizie"]), st["u"]]]
        vs.sort(key=lambda x: self.s["storie"].get(x[0], {}).get("p", ""))
        del vs[:-self.par["conserva"]["vettori_per_sotto"]]
        if nuovo:
            nodo["ns"] += 1
        nodo["ultima"] = max(nodo["ultima"] or st["u"], st["u"])
        nm = Counter(nodo.get("_nm", {}))
        nm.update(self._nomi_storia(st))
        nodo["_nm"] = dict(nm.most_common(30))
        self._ricalcola_centro(nodo)
        if modo == "sicura":
            self._chiusura(st, nodo)

    def _esce(self, st, nid):
        nodo = self.s["nodi"].get(nid)
        if not nodo:
            return
        nodo["_vs"] = [x for x in nodo.get("_vs", []) if x[0] != st["id"]]
        nodo["ns"] = max(0, nodo["ns"] - 1)
        self._ricalcola_centro(nodo)

    def _conta_filoni(self):
        conta = Counter(st.get("_fil") for st in self.s["storie"].values())
        for f, n in conta.items():
            if f in self.s["nodi"]:
                self.s["nodi"][f]["ns"] = n

    # --- chiusura e riapertura --------------------------------------------------------------
    def _chiusura(self, st, nodo):
        notizie = [self.s["notizie"][i] for i in st["n"] if i in self.s["notizie"]]
        if nodo["stato"] == "concluso":
            if st["id"] != nodo.get("ch") and nodo.get("chiuso_il") and st["p"] > nodo["chiuso_il"]:
                nodo.update(stato="in_corso", chiuso_il=None, ch=None, riaperto_il=iso(self.ora))
                self.reg["sotto"]["riaperti"].append({"id": nodo["id"], "nome": nodo["nome"], "storia": st["id"]})
            return
        if st["nf"] >= self.par["chiusura"]["min_fonti"] and ha_chiusura(notizie, self.chiusura):
            nodo.update(stato="concluso", chiuso_il=st["u"], ch=st["id"])
            st["ch"] = True
            self.reg["sotto"]["conclusi"].append({"id": nodo["id"], "nome": nodo["nome"], "storia": st["id"]})

    # --- vivaio -------------------------------------------------------------------------------
    def vivaio(self):
        pv = self.par["vivaio"]
        viv = [st for st in self.s["storie"].values() if st.get("_viv") and not st.get("_sc")]
        # un sotto-filone nato dopo può accogliere le storie rimaste nel vivaio
        for st in viv:
            punti = self._punteggi(st)
            if punti and punti[0][0] >= self.par["assegna"]["sotto_incerta"]:
                p0, n0 = punti[0]
                st.pop("_viv", None)
                st["s"] = [{"id": n0["id"], "c": round(p0, 3), "m": "sicura" if p0 >= self.par["assegna"]["sotto_sicura"] else "incerta"}]
                self._entra(st, n0, True, st["s"][0]["m"])
                self.cambiate.add(st["id"])
        viv = [st for st in viv if st.get("_viv")]
        usate = set()
        for st in sorted(viv, key=lambda x: x["p"]):
            if st["id"] in usate:
                continue
            gruppo = [st] if st["nf"] >= pv["fonti"] else []
            if not gruppo:
                v = da_b64(st["v"])
                for altra in viv:
                    if altra["id"] != st["id"] and altra["id"] not in usate and float(np.dot(v, da_b64(altra["v"]))) >= pv["coppia"]:
                        gruppo = [st, altra]
                        break
            if gruppo:
                usate.update(x["id"] for x in gruppo)
                self._nasce(gruppo)
        for st in viv:
            if st["id"] not in usate and (self.ora - da_iso(st["_viv"])).days >= pv["giorni"]:
                st["_sc"] = True
                st["s"] = [{"id": st["_fil"], "c": st["s"][0]["c"] if st["s"] else 0, "m": "sciolta"}]
                self.cambiate.add(st["id"])
        self.reg["vivaio"] = sum(1 for st in self.s["storie"].values() if st.get("_viv") and not st.get("_sc"))

    def _nasce(self, gruppo, gen=None, figli=False):
        gen = gen or gruppo[0]["_fil"]
        nid = "n" + sha1(gruppo[0]["id"] + (gen if figli else ""), 10)
        nodo = self._nodo(nid, "sotto", "", gen)
        nodo["nato"] = iso(self.ora)
        self.s["nodi"][nid] = nodo
        c = norm(np.mean([da_b64(x["v"]) for x in gruppo], axis=0))
        for st in gruppo:
            if not figli:
                st.pop("_viv", None)
                st["s"] = []
            p = round(float(np.dot(c, da_b64(st["v"]))), 3)
            st["s"] = [x for x in st["s"] if x["id"] != nid] + [{"id": nid, "c": p, "m": "sicura"}]
            self._entra(st, nodo, True, "sicura")
            self.cambiate.add(st["id"])
        self._nomina(nodo)
        self.reg["sotto"]["figli" if figli else "nati"].append({"id": nid, "nome": nodo["nome"], "gen": gen, "storie": len(gruppo)})
        return nodo

    # --- figli (domenica) ---------------------------------------------------------------------
    def figli(self, forza=False):
        pf = self.par["figli"]
        oggi = giorno(self.ora)
        if not forza and (self.ora.weekday() != pf["giorno_settimana"] or self.s.get("figli_ultimo") == oggi):
            return
        self.s["figli_ultimo"] = oggi
        con_figli = {n["gen"] for n in self.s["nodi"].values() if n["tipo"] == "sotto"}
        for nodo in list(self.sotto_attivi()):
            vs = nodo.get("_vs", [])
            if nodo["id"] in con_figli or len(vs) < pf["min_storie"]:
                continue
            gruppi = gruppi_medi(np.stack([da_b64(x[1]) for x in vs]), pf["soglia"])
            grandi = [g for g in gruppi if len(g) >= pf["min_gruppo"]]
            if len(grandi) < pf["min_gruppi"]:
                continue
            for g in grandi:
                membri = [vs[i][0] for i in g]
                storie = [self.s["storie"][i] for i in membri if i in self.s["storie"]]
                if storie:
                    figlio = self._nasce(storie, gen=nodo["id"], figli=True)
                else:
                    figlio = self._nodo("n" + sha1(membri[0] + nodo["id"], 10), "sotto", "", nodo["id"])
                    self.s["nodi"][figlio["id"]] = figlio
                # storie uscite dallo stato del raccoglitore: l'app le ritrova con 'prime'
                figlio["prime"] = membri
                figlio["_vs"] = [vs[i] for i in g]
                figlio["ns"] = len(membri)
                date = [vs[i][3] for i in g if len(vs[i]) > 3]
                if date:
                    figlio["ultima"] = max(date)
                self._ricalcola_centro(figlio)
                self._nomina(figlio)

    # --- fusioni -----------------------------------------------------------------------------
    def fusioni(self):
        soglia = self.par["fusioni"]["soglia"]
        cambiato = True
        while cambiato:
            cambiato = False
            attivi = [n for n in self.sotto_attivi() if n.get("_c")]
            for i, a in enumerate(attivi):
                for b in attivi[i + 1:]:
                    if a["gen"] != b["gen"]:
                        continue
                    if float(np.dot(self.centro(a), self.centro(b))) >= soglia:
                        vecchio, giovane = sorted([a, b], key=lambda n: n["nato"])
                        self._fondi(vecchio, giovane)
                        cambiato = True
                        break
                if cambiato:
                    break

    def _fondi(self, vecchio, giovane):
        nodi = self.s["nodi"]
        vecchio["alias"] = sorted(set(vecchio["alias"] + [giovane["id"]] + giovane["alias"]))
        ids = {x[0] for x in vecchio.get("_vs", [])}
        vecchio["_vs"] = sorted(vecchio.get("_vs", []) + [x for x in giovane.get("_vs", []) if x[0] not in ids],
                                key=lambda x: self.s["storie"].get(x[0], {}).get("p", ""))[-self.par["conserva"]["vettori_per_sotto"]:]
        vecchio["ns"] += giovane["ns"]
        vecchio["ultima"] = max(filter(None, [vecchio["ultima"], giovane["ultima"]]), default=None)
        vecchio["prime"] = sorted(set(vecchio.get("prime", []) + giovane.get("prime", []))) or vecchio.get("prime")
        if not vecchio["prime"]:
            vecchio.pop("prime")
        nm = Counter(vecchio.get("_nm", {}))
        nm.update(giovane.get("_nm", {}))
        vecchio["_nm"] = dict(nm.most_common(30))
        self._ricalcola_centro(vecchio)
        for st in self.s["storie"].values():
            if any(x["id"] == giovane["id"] for x in st["s"]):
                visti, nuove = set(), []
                for x in st["s"]:
                    x = {**x, "id": vecchio["id"]} if x["id"] == giovane["id"] else x
                    if x["id"] not in visti:
                        visti.add(x["id"]); nuove.append(x)
                st["s"] = nuove
                self.cambiate.add(st["id"])
        for n in nodi.values():
            if n.get("gen") == giovane["id"]:
                n["gen"] = vecchio["id"]
        del nodi[giovane["id"]]
        self.reg["sotto"]["fusi"].append({"in": vecchio["id"], "da": giovane["id"], "nome": vecchio["nome"]})

    # --- nomi -------------------------------------------------------------------------------
    def nomi(self):
        for nodo in self.sotto_attivi():
            if not nodo.get("_nf"):
                self._nomina(nodo)

    def _titoli_nodo(self, nodo):
        return [x[2] for x in nodo.get("_vs", []) if len(x) > 2 and x[2]]

    @staticmethod
    def _candidati(titolo):
        """Gruppi di parole maiuscole e frasi di 2-3 parole che iniziano e finiscono con parole piene."""
        out = set()
        for pezzo in re.split(r"[,:;.!?()«»\"–]| - ", titolo):
            out.update(nomi_maiuscoli(pezzo.strip(), inizio=True))
            ps = parole(pezzo)
            for n in (2, 3, 4):
                for i in range(len(ps) - n + 1):
                    w = ps[i:i + n]
                    if w[0].lower() in VUOTE or w[-1].lower() in VUOTE or len(w[0]) < 3 or len(w[-1]) < 3:
                        continue
                    if any(x[:1].isdigit() for x in w):
                        continue
                    out.add(" ".join(w))
        return {c for c in out if c.lower() not in VUOTE}

    def _nomina(self, nodo):
        titoli = self._titoli_nodo(nodo)
        if not titoli:
            nodo["nome"] = nodo["nome"] or "Senza nome"
            return
        altri = [t for n in self.sotto_attivi() if n["id"] != nodo["id"] for t in self._titoli_nodo(n)]
        altri_low = [senza_accenti(t.lower()) for t in altri]
        df = Counter()
        forme = {}
        for t in titoli:
            for c in self._candidati(t):
                k = senza_accenti(c.lower())
                df[k] += 1
                if k not in forme or (c[:1].isupper() and not forme[k][:1].isupper()):
                    forme[k] = c
        gen = self.s["nodi"].get(nodo.get("gen") or "", {})
        padre = set()
        if gen.get("tipo") == "sotto":  # un figlio prende solo la parte che lo distingue dal genitore
            padre = {senza_accenti(w.lower()) for w in parole(gen.get("nome", "").split(",")[0])}
            df = Counter({k: v for k, v in df.items() if not (set(k.split()) & padre)})
        minimo = 2 if len(titoli) > 1 else 1
        tot = len(altri) + len(titoli)

        def punti(k):
            altrove = sum(1 for t in altri_low if k in t)
            return df[k] * math.log(1 + tot / (1 + altrove)) * (1 + 0.25 * (len(k.split()) - 1))
        cand = [k for k in df if df[k] >= minimo]
        gruppo = forme[max(cand, key=lambda k: (punti(k), len(k)))] if cand else ""
        escluse = {senza_accenti(w.lower()) for w in parole(gruppo)} | padre
        # parola più distintiva (c-TF-IDF): frequente qui, rara negli altri sotto-filoni
        mie, tutte = Counter(), Counter()
        for t in titoli:
            mie.update(set(self._termini(t)))
        for t in altri:
            tutte.update(set(self._termini(t)))
        media = max(1, len(altri)) / max(1, len(self.sotto_attivi()) - 1)
        pw = {w: f * math.log(1 + (media + 1) / (tutte.get(w, 0) + 1)) for w, f in mie.items() if w not in escluse}
        migliori = sorted(pw, key=lambda w: (-pw[w], w))
        if padre:
            nome = (gruppo or (self._forma(migliori[0], titoli) if migliori else "Senza nome"))
            nome = nome[:1].upper() + nome[1:]
        elif gruppo:
            g = gruppo[:1].upper() + gruppo[1:]
            nome = f"{g}, {self._forma(migliori[0], titoli)}" if migliori else g
        else:
            nome = " ".join(self._forma(w, titoli) for w in migliori[:2]) or "Senza nome"
            nome = nome[:1].upper() + nome[1:]
        nodo["nome"] = nome
        if len(titoli) >= self.par["nomi"]["fisso_dopo"]:
            nodo["_nf"] = True
        nodo["parole"] = ([gruppo] if gruppo else []) + [self._forma(w, titoli) for w in migliori[:4]]

    @staticmethod
    def _termini(t):
        return [senza_accenti(w.lower()) for w in parole(t) if len(w) > 3 and w.lower() not in VUOTE and not w[:1].isdigit()]

    @staticmethod
    def _forma(chiave, titoli):
        for t in titoli:
            for w in parole(t):
                if senza_accenti(w.lower()) == chiave:
                    return w if (w.isupper() or (w[:1].isupper() and t.find(w) > 0)) else w.lower()
        return chiave

    # --- archivio -------------------------------------------------------------------------------
    def archivia(self):
        giorni = self.par["conserva"]["archivia_giorni"]
        for n in self.sotto_attivi():
            if n["ultima"] and (self.ora - da_iso(n["ultima"])).days >= giorni:
                n["stato"] = "archiviato"

    def esegui(self, nuove, vett, figli_forza=False):
        self.raggruppa(nuove, vett)
        self.categoria_e_filone()
        self._aggiorna_frequenze()
        self.assegna_sotto()
        self.vivaio()
        self.fusioni()
        self.figli(figli_forza)
        self.nomi()
        self.archivia()
        return self.cambiate


def gruppi_medi(m, soglia):
    """Raggruppamento gerarchico a collegamento medio sulla somiglianza del coseno.
    Si fermano le unioni quando la somiglianza media fra gruppi scende sotto la soglia."""
    gruppi = [[i] for i in range(len(m))]
    sim = m @ m.T
    s = sim.copy().astype(np.float64)
    np.fill_diagonal(s, -np.inf)
    vivi = list(range(len(m)))
    dim = {i: 1 for i in vivi}
    while len(vivi) > 1:
        sub = s[np.ix_(vivi, vivi)]
        k = int(np.argmax(sub))
        a, b = vivi[k // len(vivi)], vivi[k % len(vivi)]
        if sub.flat[k] < soglia:
            break
        na, nb = dim[a], dim[b]
        for c in vivi:
            if c not in (a, b):
                s[a, c] = s[c, a] = (s[a, c] * na + s[b, c] * nb) / (na + nb)
        gruppi[a] += gruppi[b]
        gruppi[b] = []
        dim[a] = na + nb
        vivi.remove(b)
    return [g for g in gruppi if g]
