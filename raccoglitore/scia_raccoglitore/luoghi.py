"""Luoghi (istruzioni 0.2, punti 18-22): in che paese avviene una storia."""
import re
from collections import Counter

from .util import senza_accenti


class Luoghi:
    def __init__(self, dati):
        self.paesi = {p["id"]: p for p in dati["paesi"]}
        self.ambigui = {p["id"] for p in dati["paesi"] if p.get("ambiguo")}
        mappa = {}
        for n in dati["italia"]:
            mappa[n] = "it"
        for p in dati["paesi"]:
            for n in p["nomi"]:
                mappa.setdefault(n, p["id"])
        for n in dati["ue"]:
            mappa[n] = "ue"
        self.cs = {k: v for k, v in mappa.items() if k != k.lower()}
        self.low = {senza_accenti(k): v for k, v in mappa.items() if k == k.lower()}
        alt = lambda ks: re.compile(r"(?<![\w])(" + "|".join(map(re.escape, sorted(ks, key=len, reverse=True))) + r")(?![\w])")
        self.re_cs, self.re_low = alt(self.cs), alt(self.low)

    def trova(self, testo):
        """Codici dei luoghi citati, con le ripetizioni (it, ue o codice del paese)."""
        out = []
        for m in self.re_cs.finditer(testo or ""):
            c = self.cs[m.group(1)]
            if c in self.ambigui and m.start() == 0:
                continue
            out.append(c)
        out += [self.low[m.group(1)] for m in self.re_low.finditer(senza_accenti((testo or "").lower()))]
        return out

    def dove(self, notizie, paesi_fonti):
        """Luogo più citato fra titoli (peso 2) ed estratti, originali e tradotti; a parità vince l'estero.
        Senza luoghi, il paese più frequente fra le fonti nazionali."""
        conta = Counter()
        for n in notizie:
            for t, peso in ((n.get("t"), 2), (n.get("e"), 1), ((n.get("it") or {}).get("t"), 2), ((n.get("it") or {}).get("e"), 1)):
                for c in set(self.trova(t)):
                    conta[c] += peso
        if conta:
            return max(conta, key=lambda c: (conta[c], c not in ("it", "ue")))
        fonti = Counter(paesi_fonti.get(n.get("f"), "") for n in notizie)
        fonti.pop("", None)
        return fonti.most_common(1)[0][0] if fonti else ""

    def nome(self, c):
        return {"it": "Italia", "ue": "Ue"}.get(c) or self.paesi.get(c, {}).get("nome", c)

    def preposizione(self, c):
        return "in Italia" if c == "it" else self.paesi.get(c, {}).get("in", "in " + self.nome(c))

    def senza_luoghi(self, parole):
        """Le parole di un gruppo senza i luoghi, anche di più parole ("Corte Suprema Stati Uniti")."""
        out, i = [], 0
        while i < len(parole):
            j = next((j for j in range(len(parole), i, -1) if self.e_luogo(" ".join(parole[i:j]))), None)
            if j:
                i = j
            else:
                out.append(parole[i]); i += 1
        return out

    def e_luogo(self, parola):
        return parola in self.cs or senza_accenti(parola.lower()) in self.low
