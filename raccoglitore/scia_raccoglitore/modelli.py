"""Somiglianza e traduzione dietro due interfacce piccole.

Vettori.codifica(testi) -> matrice (n, 384) normalizzata.
Traduttore.traduci(testi, lingua) -> lista di testi in italiano.

Le realizzazioni vere (sentence-transformers e OPUS-MT) girano solo su GitHub Actions.
Quelle di prova sono deterministiche e servono ai test: parole condivise, una piccola
tabella di traduzioni e alcuni temi, così storie uguali in lingue diverse finiscono vicine.
"""
import hashlib, json, pathlib

import numpy as np

from .util import VUOTE, parole, senza_accenti

DIM = 384
MODELLO_VETTORI = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
MODELLI_TRADUZIONE = {
    "en": "Helsinki-NLP/opus-mt-en-it",
    "fr": "Helsinki-NLP/opus-tatoeba-fr-it",  # opus-mt-fr-it non esiste: verificato il 27 nov 2026
    "es": "Helsinki-NLP/opus-mt-es-it",
    "de": "Helsinki-NLP/opus-mt-de-it",
}


class Vettori:
    nome = "astratto"

    def codifica(self, testi):
        raise NotImplementedError


class Traduttore:
    nome = "astratto"

    def traduci(self, testi, lingua):
        raise NotImplementedError


class VettoriVeri(Vettori):
    nome = "vero"

    def __init__(self):
        from sentence_transformers import SentenceTransformer
        self.m = SentenceTransformer(MODELLO_VETTORI, device="cpu")

    def codifica(self, testi):
        if not testi:
            return np.zeros((0, DIM), dtype=np.float32)
        return np.asarray(self.m.encode(list(testi), batch_size=64, normalize_embeddings=True,
                                        show_progress_bar=False), dtype=np.float32)


class TraduttoreVero(Traduttore):
    nome = "vero"

    def __init__(self):
        self.cache = {}

    def _modello(self, lingua):
        if lingua not in self.cache:
            from transformers import MarianMTModel, MarianTokenizer
            nome = MODELLI_TRADUZIONE[lingua]
            self.cache[lingua] = (MarianTokenizer.from_pretrained(nome), MarianMTModel.from_pretrained(nome))
        return self.cache[lingua]

    def traduci(self, testi, lingua):
        if not testi:
            return []
        tok, mod = self._modello(lingua)
        out = []
        for i in range(0, len(testi), 16):
            b = tok(list(testi[i:i + 16]), return_tensors="pt", padding=True, truncation=True, max_length=256)
            g = mod.generate(**b, max_new_tokens=200, num_beams=2)
            out += tok.batch_decode(g, skip_special_tokens=True)
        return out


# --- prova -------------------------------------------------------------------
class _Tabella:
    def __init__(self, percorso):
        d = json.loads(pathlib.Path(percorso).read_text("utf-8"))
        self.trad = {senza_accenti(k.lower()): v for k, v in d["traduzioni"].items()}
        self.temi = d["temi"]
        self.pesi = d["pesi"]
        self.temi_parola = {}
        for tema, ps in self.temi.items():
            for p in ps:
                self.temi_parola.setdefault(self.radice(p), []).append(tema)

    @staticmethod
    def radice(p):
        p = senza_accenti(p.lower())
        return p[:6]

    def canoniche(self, testo):
        out = []
        for p in parole(testo):
            k = senza_accenti(p.lower()).replace("’", "'").split("'")[-1]
            if k in VUOTE or len(k) < 3:
                continue
            it = self.trad.get(k, k)
            for q in it.split():
                if q not in VUOTE:
                    out.append(self.radice(q))
        return out


def _hash(s):
    h = hashlib.md5(s.encode("utf-8")).digest()
    return int.from_bytes(h[:4], "little") % DIM, (1.0 if h[4] & 1 else -1.0)


class VettoriProva(Vettori):
    nome = "prova"

    def __init__(self, tabella):
        self.t = _Tabella(tabella)

    def codifica(self, testi):
        m = np.zeros((len(testi), DIM), dtype=np.float32)
        for i, testo in enumerate(testi):
            # solo il titolo: l'estratto, scritto in modo diverso da ogni fonte, qui sarebbe rumore
            radici = set(self.t.canoniche(testo.split(". ")[0]))
            temi = {t for r in radici for t in self.t.temi_parola.get(r, [])}
            for r in radici:
                j, s = _hash(r)
                m[i, j] += s
            for tema in temi:  # ogni tema conta una volta sola
                j, s = _hash("#" + tema)
                m[i, j] += s * self.t.pesi.get(tema.split(":")[0], 1.0)
            n = np.linalg.norm(m[i])
            if n:
                m[i] /= n
        return m


class TraduttoreProva(Traduttore):
    nome = "prova"

    def __init__(self, tabella):
        self.t = _Tabella(tabella)

    def traduci(self, testi, lingua):
        out = []
        for testo in testi:
            pezzi = []
            for p in testo.split():
                k = senza_accenti(p.strip(".,:;!?\"'«»()").lower())
                pezzi.append(self.t.trad.get(k, p))
            frase = " ".join(pezzi)
            out.append(frase[:1].upper() + frase[1:])
        return out


def crea(tipo, tabella=None):
    """tipo: 'vero' o 'prova'. Restituisce (vettori, traduttore)."""
    if tipo == "prova":
        return VettoriProva(tabella), TraduttoreProva(tabella)
    return VettoriVeri(), TraduttoreVero()
