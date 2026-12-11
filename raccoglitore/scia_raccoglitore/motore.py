"""Passi 6-8 e manutenzione dell'albero: storie, luoghi, categoria e filone, sotto-filoni,
vivaio, figli, fusioni, nomi. Nessuna rete, nessun dato dell'utente."""
import math, re
from collections import Counter
from datetime import timedelta

import numpy as np

from .luoghi import Luoghi
from .util import (LEGANTI, VUOTE, b64, configurazione, da_b64, da_iso, giorno, iso, nomi_maiuscoli, norm,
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
        self.elenchi = {k: [senza_accenti(x.lower()) for x in v] for k, v in base["elenchi"].items()}
        self.luoghi_di, self.elenco_di = {}, {}
        for c in base["categorie"]:
            for f in c["filoni"]:
                if f.get("luoghi"):
                    self.luoghi_di[f["id"]] = set(f["luoghi"])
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

    def assegna(self, v, testo, sezioni, par, codici=()):
        """Categoria e filone di una storia: 0,70 prototipi + 0,30 sezione, più elenchi e luoghi."""
        low = " " + senza_accenti(testo.lower()) + " "
        sim = dict(zip(self.ids_filoni, (self.mat @ v).tolist()))
        for f, cs in self.luoghi_di.items():
            if cs & set(codici):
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
def titolo_it(storia, notizie):
    if storia.get("tl") == "it":
        return storia["t"]
    for nid in storia["n"]:
        n = notizie.get(nid)
        if n and n.get("it"):
            return n["it"]["t"]
    return storia["t"]


class Motore:
    def __init__(self, stato, base, par, vettori, registro, ora, luoghi=None, temi=None, paesi_fonti=None):
        self.s, self.par, self.reg, self.ora = stato, par, registro, ora
        self.base = base
        self.proto = Prototipi(base, vettori)
        self.luoghi = Luoghi(luoghi or configurazione("luoghi.json"))
        self.temi = [(t["nome"], [senza_accenti(p.lower()) for p in t["parole"]]) for t in (temi or configurazione("temi.json"))["temi"]]
        self.paesi_fonti = paesi_fonti or {}
        self.comuni = {senza_accenti(x.lower()) for x in par["nomi"]["comuni"]}
        self.per_paese = [c["id"] for c in base["categorie"] if c.get("per_paese")]
        self.cambiate, self._cache = set(), {}
        self._assicura_albero()
        self._ricalcola_frequenze()

    # --- albero ------------------------------------------------------------------
    def _assicura_albero(self):
        nodi = self.s.setdefault("nodi", {})
        # dalla 0.1: Esteri diventa Mondo, i suoi filoni per area confluiscono in Altri paesi, niente stati
        if "esteri" in nodi and not any(c["id"] == "esteri" for c in self.base["categorie"]):
            vecchi = {k for k, n in nodi.items() if k == "esteri" or n.get("gen") == "esteri"}
            for n in nodi.values():
                if n.get("gen") in vecchi and n["id"] not in vecchi:
                    n["gen"] = "mondo.altri"
            for st in self.s.get("storie", {}).values():
                st["s"] = [{**x, "id": "mondo.altri"} if x["id"] in vecchi else x for x in st.get("s", [])]
                if st.get("_fil") in vecchi:
                    st["_fil"], st["_cat"] = "mondo.altri", "mondo"
            for k in vecchi:
                del nodi[k]
        for n in nodi.values():
            if n.get("stato") != "archiviato":
                n["stato"] = "attivo"
            for k in ("chiuso_il", "riaperto_il", "ch"):
                n.pop(k, None)
        for c in self.base["categorie"]:
            nodi.setdefault(c["id"], self._nodo(c["id"], "categoria", c["nome"], None))
            for f in c["filoni"]:
                n = nodi.setdefault(f["id"], self._nodo(f["id"], "filone", f["nome"], c["id"]))
                n["parole"] = f["parole"][:8]
            if c.get("per_paese"):
                nodi.setdefault(c["id"] + ".altri", self._nodo(c["id"] + ".altri", "filone", "Altri paesi", c["id"]))

    def _nodo(self, id_, tipo, nome, gen):
        return {"id": id_, "tipo": tipo, "nome": nome, "gen": gen, "nato": iso(self.ora), "alias": [],
                "parole": [], "ns": 0, "ultima": None, "stato": "attivo"}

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
        # le frequenze dei nomi contano anche le notizie di questo giro, così al primo giro non tutto è raro
        self._ricalcola_frequenze()
        for n in nuove:
            self._freq_tot.update(self._nomi_notizia(n))
        self._storie_tot += len(nuove)
        for n in sorted(nuove, key=lambda x: x["d"]):
            v = vett[n["id"]]
            dn = da_iso(n["d"])
            nomi_n = self._nomi_notizia(n)
            best, bs = None, 0
            for st in aperte:
                if abs((dn - da_iso(st["u"])).total_seconds()) / 3600 >= fin:
                    continue
                cos = float(np.dot(v, da_b64(st["v"])))
                sim = self.combina(cos, nomi_n, set(st.get("_nm", [])))
                if (cos >= soglia or sim >= self.par["storie"]["soglia_nomi"]) and sim > bs:
                    best, bs = st, sim
            notizie[n["id"]] = {**{k: n[k] for k in ("id", "f", "l", "u", "t", "e", "d")}, **({"it": n["it"]} if n.get("it") else {}),
                               "_v": b64(v), "_sez": n.get("_sez", "")}
            if best is None:
                best = {"id": "s" + sha1(n["id"] + n["d"], 12), "t": n["t"], "tl": n["l"], "n": [], "nf": 0,
                        "p": n["d"], "u": n["d"], "v": b64(v), "s": []}
                storie[best["id"]] = best
                aperte.append(best)
                self.reg["storie"]["nuove"] += 1
            elif best["id"] not in self.cambiate:
                self.reg["storie"]["aggiornate"] += 1
            best["n"].append(n["id"])
            best["_nm"] = sorted(set(best.get("_nm", [])) | nomi_n)
            self._aggiorna_storia(best)
            self.cambiate.add(best["id"])

    def _aggiorna_storia(self, st):
        ns = [self.s["notizie"][i] for i in st["n"] if "_v" in self.s["notizie"].get(i, {})]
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
        pa = self.par["assegna"]
        for sid in self.cambiate:
            st = self.s["storie"][sid]
            ns = [self.s["notizie"][i] for i in st["n"] if i in self.s["notizie"]]
            st["dove"] = self.luoghi.dove(ns, self.paesi_fonti)
            testo = " ".join(n["t"] + " " + n["e"] for n in ns)
            codici = {c for n in ns for c in self.luoghi.trova(n["t"] + " " + n["e"])}
            cat, fil, sim = self.proto.assegna(da_b64(st["v"]), testo, st.get("_sez", []), pa, codici)
            st["cf"] = round(sim, 3)
            st["_cat"], st["_fil"] = cat, self._filone_per_paese(cat, fil, sim, st["dove"])
            if sim < pa["filone_min"]:
                self.reg["senza_posto"].append({"storia": sid, "titolo": st["t"], "filone_vicino": fil, "somiglianza": round(sim, 3)})

    def _filone_per_paese(self, cat, fil, sim, dove):
        """Ogni categoria vale per tutti i paesi: le storie di un paese estero vanno nel filone di quel paese
        (o in Altri paesi finché il filone non nasce). In Mondo restano nei temi se il tema è chiaro."""
        if dove == "ue" and cat == "politica":
            return "politica.ue"
        if cat not in self.per_paese or not dove or dove in ("it", "ue"):
            return fil
        if cat == "mondo" and sim >= self.par["assegna"]["tema_mondo_min"] and not fil.endswith(".altri"):
            return fil
        return f"{cat}.{dove}" if f"{cat}.{dove}" in self.s["nodi"] else f"{cat}.altri"

    def filoni_paese(self):
        """Nasce il filone di un paese quando in pochi giorni ci sono abbastanza storie (punto 129)."""
        pf = self.par["filoni"]
        limite = iso(self.ora - timedelta(days=pf["paese_giorni"]))
        conta = Counter((st["_cat"], st["dove"]) for st in self.s["storie"].values()
                        if str(st.get("_fil", "")).endswith(".altri") and st.get("dove") and st["p"] >= limite)
        for (cat, dove), k in conta.items():
            if k < pf["paese_min"]:
                continue
            fid, altri = f"{cat}.{dove}", f"{cat}.altri"
            self.s["nodi"][fid] = self._nodo(fid, "filone", self.luoghi.nome(dove), cat)
            mie = {st["id"] for st in self.s["storie"].values() if st.get("_fil") == altri and st.get("dove") == dove}
            for sid in mie:
                st = self.s["storie"][sid]
                st["_fil"] = fid
                st["s"] = [{**x, "id": fid} if x["id"] == altri else x for x in st["s"]]
                self.cambiate.add(sid)
            for n in self.sotto_attivi():
                ids = [x[0] for x in n.get("_vs", [])]
                if n["gen"] == altri and ids and sum(i in mie for i in ids) * 2 > len(ids):
                    n["gen"] = fid
            self.reg["filoni_nati"].append({"id": fid, "nome": self.luoghi.nome(dove), "storie": len(mie)})

    # --- nomi rari e punteggio combinato -------------------------------------------------
    def _nomi_testo(self, t):
        """Nomi propri di un titolo: luoghi ricondotti al codice (@es); per ogni altro nome una sola chiave,
        l'ultima parola ("Jensen Huang" e "Huang" valgono huang), così un nome di più parole non conta doppio."""
        out = {"@" + c for c in self.luoghi.trova(t)}
        primo = re.match(r"\s*([A-ZÀ-Ý][\wÀ-ÿ'’-]{2,})\s*[,:]", t or "")  # "Macron, '...'": il soggetto in testa
        gruppi = nomi_maiuscoli(t) + ([primo.group(1)] if primo else [])
        for g in gruppi:
            for parte in re.split(r"\s+(?:e|ed|and|y|et|und)\s+", re.sub(r"['’]s\b", "", g)):
                ws = [w for w in self.luoghi.senza_luoghi(parte.split()) if senza_accenti(w.lower()) not in VUOTE | LEGANTI and len(w) > 2]
                if ws:
                    out.add(senza_accenti(ws[-1].lower()))
        out -= self.comuni
        out.update(re.findall(r"\d+(?:[.,]\d+)? (?:miliardi|milioni|arresti|morti|feriti|billion|million)", (t or "").lower()))
        return out

    def _nomi_notizia(self, n):
        """Nomi dal titolo italiano (tradotto se serve), così lo stesso nome in due lingue non conta due volte;
        i luoghi anche dall'originale."""
        if not n.get("it"):
            return self._nomi_testo(n["t"])
        return self._nomi_testo(n["it"]["t"]) | {w for w in self._nomi_testo(n["t"]) if w.startswith("@")}

    def _nomi_storia(self, st):
        out = set(st.get("_nm", []))
        for nid in st["n"]:
            n = self.s["notizie"].get(nid)
            if n:
                out |= self._nomi_notizia(n)
        return out

    def _ricalcola_frequenze(self):
        tot = Counter()
        for d in self.s.get("freq", {}).values():
            tot.update(d)
        self._freq_tot = tot
        self._storie_tot = max(1, tot.get("#", 0))

    def _aggiorna_frequenze(self):
        freq = self.s.setdefault("freq", {})
        oggi = freq.setdefault(giorno(self.ora), {})
        for sid in self.cambiate:
            if self.s["storie"][sid].get("_contata"):
                continue
            self.s["storie"][sid]["_contata"] = True
            oggi["#"] = oggi.get("#", 0) + 1
            for w in self._nomi_storia(self.s["storie"][sid]):
                oggi[w] = oggi.get(w, 0) + 1
        limite = giorno(self.ora - timedelta(days=self.par["nomi"]["giorni_rari"]))
        for g in [g for g in freq if g < limite]:
            del freq[g]
        self._ricalcola_frequenze()

    def peso(self, w):
        """1 per un nome raro, 0 per uno comune, in mezzo scende piano (punto 27)."""
        if w in self.comuni or w.lstrip("@") in self.comuni:
            return 0.0
        pn, f = self.par["nomi"], self._freq_tot.get(w, 0)
        lo, hi = pn["rari_max"], pn["comuni_min"]  # storie in giorni_rari: in numero, non in quota del totale
        p = 1.0 if f <= lo else max(0.0, (hi - f) / (hi - lo))
        return p * pn["peso_luoghi"] if w.startswith("@") else p

    def _rari(self, nomi):
        return {w for w in nomi if self.peso(w) >= 0.5 * (self.par["nomi"]["peso_luoghi"] if w.startswith("@") else 1)}

    def combina(self, cos, a, b):
        """Coseno più i nomi in comune, pesati per rarità (punto 26); meno il malus se una delle due
        ha nomi rari e non c'è nessun nome in comune."""
        pn = self.par["nomi"]
        comuni = {w for w in a & b if self.peso(w) > 0}  # un nome comune (Ue, Italia) non dà bonus
        ra, rb = self._rari(a), self._rari(b)
        if any(not w.startswith("@") for w in comuni):
            malus = 0
        elif (ra or rb) and not a & b:
            malus = pn["malus"]
        elif not ra or not rb:  # da una parte c'è solo il coseno: "Donna accoltellata, arrestato il compagno"
            malus = pn["malus_senza_nomi"]
        else:  # in comune solo luoghi o nomi comuni, e nomi rari diversi ("Brasile, il Pil" e "Brasile, il Pcc")
            malus = pn["malus_luoghi"] if any(not w.startswith("@") for w in ra | rb) else 0
        return cos + pn["bonus"] * min(sum(map(self.peso, comuni)), pn["bonus_max"]) - malus

    # --- passo 8: sotto-filoni ------------------------------------------------------------
    def _membri(self, nodo):
        """Vettori delle ultime storie di un sotto-filone, decodificati una volta sola finché non cambiano."""
        vs = nodo.get("_vs", [])[-self.par["centro"]["ultime"]:]
        chiave = (len(vs), vs[-1][0] if vs else None)
        c = self._cache.get(nodo["id"])
        if not c or c[0] != chiave:
            c = self._cache[nodo["id"]] = (chiave, np.stack([da_b64(x[1]) for x in vs]) if vs else None)
        return c[1]

    def _punteggi(self, st):
        """Somiglianza media con le ultime storie di ogni sotto-filone (non con il centro, che in un gruppo
        largo somiglia a tutto), più i nomi in comune."""
        v = da_b64(st["v"])
        nomi = self._nomi_storia(st)
        out = []
        for nodo in self.sotto_attivi():
            m = self._membri(nodo)
            if m is None:
                continue
            out.append((self.combina(float((m @ v).mean()), nomi, set(nodo.get("_nm", {}))), nodo))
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
                nuovi.append({"id": n0["id"], "c": round(min(p0, 1), 3), "m": "sicura" if p0 >= pa["sotto_sicura"] else "incerta"})
                for p, n in punti[1:]:
                    if len(nuovi) >= pa["piu_filoni_max"] or p < pa["piu_filoni_min"]:
                        break
                    if any(self._parenti(n["id"], x["id"]) for x in nuovi):
                        continue
                    nuovi.append({"id": n["id"], "c": round(min(p, 1), 3), "m": "sicura" if p >= pa["sotto_sicura"] else "incerta"})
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

    # --- vivaio -------------------------------------------------------------------------------
    def vivaio(self):
        """Prima i sotto-filoni esistenti, poi nascono sotto-filoni dai gruppi del vivaio (punti 29-30)."""
        pv = self.par["vivaio"]
        viv = [st for st in self.s["storie"].values() if st.get("_viv") and not st.get("_sc")]
        self._prova_esistenti(viv)
        viv = sorted((st for st in viv if st.get("_viv")), key=lambda x: x["p"])
        if viv:
            m = np.stack([da_b64(st["v"]) for st in viv])
            nomi = [self._nomi_storia(st) for st in viv]
            sim = m @ m.T
            for i in range(len(viv)):
                for j in range(i + 1, len(viv)):
                    sim[i, j] = sim[j, i] = self.combina(float(sim[i, j]), nomi[i], nomi[j])
            for g in gruppi_medi(m, pv["gruppo"], sim):
                gruppo = [viv[i] for i in g]
                if len(gruppo) >= 2 or gruppo[0]["nf"] >= pv["fonti"]:
                    self._nasce(gruppo, gen=Counter(x["_fil"] for x in gruppo).most_common(1)[0][0])
            self._prova_esistenti([st for st in viv if st.get("_viv")])  # anche nei sotto-filoni appena nati
        for st in self.s["storie"].values():
            if st.get("_viv") and not st.get("_sc") and (self.ora - da_iso(st["_viv"])).days >= pv["giorni"]:
                st["_sc"] = True
                st["s"] = [{"id": st["_fil"], "c": st["s"][0]["c"] if st["s"] else 0, "m": "sciolta"}]
                self.cambiate.add(st["id"])
        self.reg["vivaio"] = sum(1 for st in self.s["storie"].values() if st.get("_viv") and not st.get("_sc"))

    def _prova_esistenti(self, viv):
        pa = self.par["assegna"]
        for st in viv:
            punti = self._punteggi(st)
            if punti and punti[0][0] >= pa["sotto_incerta"]:
                p0, n0 = punti[0]
                st.pop("_viv", None)
                st["s"] = [{"id": n0["id"], "c": round(min(p0, 1), 3), "m": "sicura" if p0 >= pa["sotto_sicura"] else "incerta"}]
                self._entra(st, n0, True, st["s"][0]["m"])
                self.cambiate.add(st["id"])

    def _nasce(self, gruppo, gen=None, figli=False):
        gen = gen or gruppo[0]["_fil"]
        nid = "n" + sha1(gruppo[0]["id"] + (gen if figli else ""), 10)
        nodo = self._nodo(nid, "sotto", "", gen)
        nodo["nato"] = iso(self.ora)
        self.s["nodi"][nid] = nodo
        vs = [da_b64(x["v"]) for x in gruppo]
        for k, st in enumerate(gruppo):
            if not figli:
                st.pop("_viv", None)
                st["s"] = []
            altri = [v for i, v in enumerate(vs) if i != k]  # fiducia senza la storia stessa (punto 33)
            p = round(float(np.dot(norm(np.mean(altri, axis=0)), vs[k])), 3) if altri else 1.0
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
        """Fusioni anche fra filoni e categorie diverse (punto 34): resta il sotto-filone con più storie."""
        pf = self.par["fusioni"]
        limite = iso(self.ora - timedelta(days=pf["giorni"]))
        cambiato = True
        while cambiato:
            cambiato = False
            attivi = [n for n in self.sotto_attivi() if n.get("_c") and (n["ultima"] or "") >= limite]
            for i, a in enumerate(attivi):
                for b in attivi[i + 1:]:
                    if self._parenti(a["id"], b["id"]):
                        continue
                    na, nb = set(list(a.get("_nm", {}))[:10]), set(list(b.get("_nm", {}))[:10])
                    cos = self._legame(a, b)
                    stesso_nome = a["nome"] and a["nome"] == b["nome"] and cos >= pf["soglia_stesso_nome"]
                    simili = cos >= max(pf["legame_min"], pf["rapporto"] * (self._coesione(a) + self._coesione(b)) / 2)
                    if stesso_nome or simili or (len(self._rari(na) & self._rari(nb)) >= pf["nomi_min"] and self.combina(cos, na, nb) >= pf["soglia"]):
                        resta, va = sorted([a, b], key=lambda n: (-n["ns"], n["nato"]))
                        self._fondi(resta, va)
                        cambiato = True
                        break
                if cambiato:
                    break

    def _legame(self, a, b):
        """Somiglianza media fra le storie dei due sotto-filoni (collegamento medio, come nel vivaio):
        il centro di un gruppo grande e misto somiglia a tutto, le sue storie no. Si fondono quando si
        somigliano quasi quanto le storie di ciascuno fra loro (rapporto), mai sotto legame_min."""
        return float((self._membri(a) @ self._membri(b).T).mean())

    def _coesione(self, nodo):
        """Somiglianza media fra le storie dello stesso sotto-filone."""
        m = self._membri(nodo)
        k = len(m)
        return float(((m @ m.T).sum() - k) / (k * (k - 1))) if k > 1 else 1.0

    def _fondi(self, vecchio, giovane):
        nodi = self.s["nodi"]
        vecchio["alias"] = sorted(set(vecchio["alias"] + [giovane["id"]] + giovane["alias"]))
        vecchio["fuso_da"] = vecchio.get("fuso_da", []) + giovane.get("fuso_da", []) + [{"id": giovane["id"], "nome": giovane["nome"], "n": giovane["ns"],
                                                                                     "storie": [x[0] for x in giovane.get("_vs", [])]}]
        vecchio.pop("_nf", None)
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

    def _nomina(self, nodo):
        """Nome a regole (punti 37-41): tema e luogo, tema e nome, nome proprio, testa del titolo."""
        vs = [x for x in nodo.get("_vs", []) if len(x) > 2 and x[2]]
        if not vs:
            nodo["nome"] = nodo["nome"] or "Senza nome"
            return
        titoli = [x[2] for x in vs]
        meta_tema = (len(titoli) + 1) // 2
        meta = 1 if len(titoli) == 1 else max(2, meta_tema)  # luoghi e nomi: almeno due storie
        temi, luoghi, propri, forme, ordine = Counter(), Counter(), Counter(), {}, {}
        gen = self.s["nodi"].get(nodo.get("gen") or "", {})
        padre = set(parole(gen.get("nome", ""))) if gen.get("tipo") == "sotto" else set()
        for t in titoli:
            low = " " + senza_accenti(t.lower())
            temi.update([nome for nome, ps in self.temi if any(" " + p in low for p in ps)])
            luoghi.update(set(self.luoghi.trova(t)) - {"ue"})
            nomi = set()
            for g in nomi_maiuscoli(t, inizio=True):
                ws = [w for w in g.split() if w not in padre and not self.luoghi.e_luogo(w)]
                while ws and ws[0] in LEGANTI:
                    ws.pop(0)
                while ws and ws[-1] in LEGANTI:
                    ws.pop()
                g = " ".join(ws)
                if g and not self.luoghi.e_luogo(g) and senza_accenti(g.lower()) not in VUOTE | self.comuni and len(g) > 2:
                    k = senza_accenti(g.lower())
                    nomi.add(k)
                    forme.setdefault(k, g)
                    ordine.setdefault(k, len(ordine))
            if "ue" in self.luoghi.trova(t):
                nomi.add("ue"); forme.setdefault("ue", "Ue")
            propri.update(sorted(nomi))
        ordine.setdefault("ue", len(ordine))
        tema = max((k for k in temi if temi[k] >= meta_tema and k not in padre), key=lambda k: (temi[k], -[n for n, _ in self.temi].index(k)), default=None)
        luogo = max((k for k, c in luoghi.items() if c >= meta), key=lambda k: (luoghi[k], k != "it"), default=None)
        nome1 = [forme[k] for k in sorted((k for k in propri if propri[k] >= meta), key=lambda k: (-propri[k], ordine[k]))][:2]
        maxc = self.par["nomi"]["max_caratteri"]
        if padre and tema:  # un figlio prende solo ciò che lo distingue dal genitore
            nome = tema
        elif tema and luogo and not padre:
            nome = f"{tema} {self.luoghi.preposizione(luogo)}"
        elif tema and nome1 and not padre:
            nome = f"{tema} {nome1[0]}"
        elif nome1 and not padre:
            nome = nome1[0] if len(nome1) == 1 or len(", ".join(nome1)) > maxc else ", ".join(nome1)
        elif luogo and not padre:
            nome = self.luoghi.nome(luogo)
        elif tema:
            nome = tema
        else:
            c = self.centro(nodo)
            centrale = max(vs, key=lambda x: float(np.dot(c, da_b64(x[1])))) [2] if c is not None else titoli[-1]
            testa = re.split(r"[,:;«»\"“”]| - ", centrale)[0].strip(" '")
            ws = testa.split()
            ws = ws if 2 <= len(ws) <= 7 else centrale.split()[:7]
            while len(ws) > 2 and ws[-1].lower() in VUOTE | LEGANTI:
                ws.pop()
            nome = " ".join(ws)
        nome = nome[:1].upper() + nome[1:]
        if len(nome) > maxc:
            ws = nome[:maxc].rsplit(" ", 1)[0].split()
            while len(ws) > 2 and ws[-1].lower() in VUOTE | LEGANTI:
                ws.pop()
            nome = " ".join(ws)
        nodo["nome"] = nome
        if len(titoli) >= self.par["nomi"]["fisso_dopo"]:
            nodo["_nf"] = True
        parole_f = nome1 + [self.luoghi.nome(k) for k, c in luoghi.most_common(3) if c >= 2] + [t.lower() for t, c in temi.most_common(2) if c >= 2]
        nodo["parole"] = list(dict.fromkeys(parole_f))[:6]

    # --- archivio -------------------------------------------------------------------------------
    def archivia(self):
        giorni = self.par["conserva"]["archivia_giorni"]
        for n in self.sotto_attivi():
            if n["ultima"] and (self.ora - da_iso(n["ultima"])).days >= giorni:
                n["stato"] = "archiviato"

    # --- ricostruzione -----------------------------------------------------------------------
    def ricostruisci(self, notizie=(), scarta=None):
        """Rifà il pregresso con le regole di adesso (punto 45 bis): toglie le non notizie, unisce le storie
        dello stesso fatto, ricalcola categoria e filone, poi rifà da zero i sotto-filoni a giri simulati.
        notizie: quelle pubblicate (testi e traduzioni delle storie più vecchie); scarta(notizia): motivo o None."""
        pr, fine = self.par["ricostruzione"], self.ora
        inizio = iso(fine - timedelta(days=pr["giorni"]))
        for n in notizie:  # solo per questo giro: pota_stato toglie poi quelle oltre i 7 giorni
            self.s["notizie"].setdefault(n["id"], n)
        tutte, storie, via = self.s["notizie"], self.s["storie"], self.s.setdefault("via", [])
        for st in list(storie.values()):
            ns = [tutte[i] for i in st["n"] if i in tutte]
            if st["p"] >= inizio and scarta and ns and all(scarta(n) for n in ns):
                del storie[st["id"]]
                via.append(st["id"])
                continue
            if ns:
                st["_nm"] = sorted(set().union(*map(self._nomi_notizia, ns)))
        self._unisci_storie([st for st in storie.values() if st["p"] >= inizio])
        self.cambiate = {sid for sid, st in storie.items() if st["p"] >= inizio}
        self.categoria_e_filone()
        self.filoni_paese()
        self.reg["senza_posto"] = []  # solo quelle del giro, non tutto il pregresso
        nodi = self.s["nodi"]
        for k in [k for k, n in nodi.items() if n["tipo"] == "sotto"]:
            del nodi[k]
        self.s["freq"], self.s["figli_ultimo"], self._cache = {}, None, {}
        ordine = sorted(storie.values(), key=lambda x: x["p"])
        for st in ordine:
            for k in ("_viv", "_sc", "_contata"):
                st.pop(k, None)
            vecchia = st["p"] < inizio
            st["s"] = [{"id": st["_fil"], "c": 0, "m": "sciolta"}] if vecchia else []
            if vecchia:
                st["_sc"] = True
        t = da_iso(inizio)
        while t < fine:
            self.ora = min(t + timedelta(hours=pr["ore_giro"]), fine)
            self.cambiate = {st["id"] for st in ordine if iso(t) <= st["p"] < iso(self.ora)}
            self._aggiorna_frequenze()
            self.assegna_sotto()
            self.vivaio()
            self.fusioni()
            self.figli()
            self.nomi()
            t = self.ora
        self.ora, self.cambiate = fine, set(storie)
        self.s["ricostruito"] = pr["versione"]
        self.reg["ricostruito"] = {"versione": pr["versione"], "sotto": len(self.sotto_attivi()), "tolte_o_unite": len(via)}

    def _unisci_storie(self, elenco):
        """Storie dello stesso fatto nate separate (soglie del passo 6, fra storie invece che fra notizie):
        la più recente entra nella più vecchia, che prende notizie e fonti."""
        ps = self.par["storie"]
        elenco = sorted(elenco, key=lambda x: x["p"])
        if not elenco:
            return
        m = np.stack([da_b64(st["v"]) for st in elenco])
        tempi = np.array([da_iso(st["p"]).timestamp() for st in elenco])
        fine = np.array([da_iso(st["u"]).timestamp() for st in elenco])
        vive = np.ones(len(elenco), bool)
        minimo = ps["soglia_nomi"] - self.par["nomi"]["bonus"] * self.par["nomi"]["bonus_max"]
        for i, st in enumerate(elenco):
            sim = m[:i] @ m[i]
            cand = np.flatnonzero(vive[:i] & (abs(tempi[i] - fine[:i]) < ps["finestra_ore"] * 3600) & (sim >= minimo))
            nomi, best, bs = self._nomi_storia(st), None, 0
            for j in cand:
                cos = float(sim[j])
                p = self.combina(cos, nomi, self._nomi_storia(elenco[j]))
                if (cos >= ps["soglia"] or p >= ps["soglia_nomi"]) and p > bs:
                    best, bs = j, p
            if best is None:
                continue
            a = elenco[best]
            pesi = np.array([len(a["n"]), len(st["n"])], float)
            m[best] = norm(pesi @ np.stack([m[best], m[i]]))
            a["n"] += [x for x in st["n"] if x not in a["n"]]
            a["v"], a["p"], a["u"] = b64(m[best]), min(a["p"], st["p"]), max(a["u"], st["u"])
            fine[best] = max(fine[best], fine[i])
            a["nf"] = len({self.s["notizie"][x]["f"] for x in a["n"] if x in self.s["notizie"]}) or max(a["nf"], st["nf"])
            a["_nm"] = sorted(set(a.get("_nm", [])) | set(st.get("_nm", [])))
            if a.get("tl") != "it" and st.get("tl") == "it":
                a["t"], a["tl"] = st["t"], "it"
            vive[i] = False
            del self.s["storie"][st["id"]]
            self.s["via"].append(st["id"])

    def misure(self):
        """Obiettivi della prova P2 bis, a ogni giro nel registro: grandezze, coesione, storie con più fonti."""
        sotto = [n for n in self.sotto_attivi() if n.get("_vs")]
        storie = self.s["storie"].values()
        coes = [self._coesione(n) for n in sotto if len(n["_vs"]) > 1]
        self.reg["misure"] = {"sotto": len(sotto), "piu_grande": max((n["ns"] for n in sotto), default=0),
                              "da_due": sum(n["ns"] == 2 for n in sotto),
                              "poco_coesi": sum(c < self.par["fusioni"]["legame_min"] for c in coes),
                              "coesione_media": round(float(np.mean(coes)), 3) if coes else None,
                              "storie_piu_fonti": round(sum(st["nf"] >= 2 for st in storie) / max(1, len(storie)), 4)}

    def esegui(self, nuove, vett, figli_forza=False):
        self.raggruppa(nuove, vett)
        self.categoria_e_filone()
        self.filoni_paese()
        self._aggiorna_frequenze()
        self.assegna_sotto()
        self.vivaio()
        self.fusioni()
        self.figli(figli_forza)
        self.nomi()
        self.archivia()
        self.misure()
        return self.cambiate


def gruppi_medi(m, soglia, sim=None):
    """Raggruppamento gerarchico a collegamento medio sulla somiglianza del coseno.
    Si fermano le unioni quando la somiglianza media fra gruppi scende sotto la soglia."""
    gruppi = [[i] for i in range(len(m))]
    sim = m @ m.T if sim is None else sim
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
