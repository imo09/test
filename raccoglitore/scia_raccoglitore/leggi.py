"""Passi 1-3: leggi i feed, normalizza le voci, scarta quelle da non tenere (prima parte)."""
import calendar, pathlib, re, urllib.error, urllib.request
from datetime import datetime
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import feedparser

from .util import UTC, iso, pulisci, sha1, taglia


class LettoreRete:
    def __init__(self, timeout, agente):
        self.timeout, self.agente = timeout, agente

    def leggi(self, url, etag=None, modificato=None):
        """Restituisce (codice, contenuto, etag, modificato)."""
        r = urllib.request.Request(url, headers={"User-Agent": self.agente, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
        if etag:
            r.add_header("If-None-Match", etag)
        if modificato:
            r.add_header("If-Modified-Since", modificato)
        try:
            with urllib.request.urlopen(r, timeout=self.timeout) as h:
                return h.status, h.read(), h.headers.get("ETag"), h.headers.get("Last-Modified")
        except urllib.error.HTTPError as e:
            if e.code == 304:
                return 304, b"", etag, modificato
            raise


class LettoreFile:
    """Per i test: gli indirizzi 'prova:nome.xml' diventano file di una cartella."""

    def __init__(self, cartella):
        self.cartella = pathlib.Path(cartella)

    def leggi(self, url, etag=None, modificato=None):
        if not url.startswith("prova:"):
            raise OSError("indirizzo non disponibile in prova: " + url)
        p = self.cartella / url[6:]
        if not p.exists():
            raise OSError("feed non trovato: " + p.name)
        return 200, p.read_bytes(), None, None


def pulisci_url(u, tracciamento):
    s = urlsplit(u.strip())
    q = [(k, v) for k, v in parse_qsl(s.query, keep_blank_values=True)
         if not any(k.lower().startswith(t) for t in tracciamento)]
    return urlunsplit((s.scheme, s.netloc, s.path, urlencode(q), ""))


def _data(voce, ora):
    for k in ("published_parsed", "updated_parsed"):
        t = voce.get(k)
        if t:
            return datetime.fromtimestamp(calendar.timegm(t), UTC)
    return ora


def voci(contenuto, fonte, feed, ora, par):
    """Trasforma il contenuto di un feed in notizie normalizzate (formato F.56, più campi di lavoro)."""
    d = feedparser.parse(contenuto)
    nome = fonte["nome"]
    out = []
    for v in d.entries:
        link = v.get("link") or v.get("id") or ""
        if not link:
            continue
        u = pulisci_url(link, par["normalizza"]["parametri_tracciamento"])
        t = pulisci(v.get("title", ""))
        e = pulisci(v.get("summary", "") or v.get("description", ""))
        if feed.get("google"):
            # Google News: "Titolo - Testata" e un estratto che spesso ripete il titolo
            t = re.sub(r"\s+[-–|]\s+[^-–|]{2,60}$", "", t)
            if e.startswith(t) or len(e) < 20:
                e = ""
        if not t:
            continue
        out.append({
            "id": sha1(u), "f": fonte["id"], "l": feed.get("lingua") or fonte["lingue"][0], "u": u,
            "t": taglia(t, 300), "e": taglia(e, par["normalizza"]["estratto_max"]), "d": iso(_data(v, ora)),
            "_sez": feed.get("sezione", ""), "_nome": nome,
        })
    return out


def leggi_tutto(fonti, lettore, stato_fonti, ora, par, registro):
    """Legge ogni feed. Un feed che fallisce non ferma il giro: l'errore resta nello stato."""
    tutte = []
    for f in fonti:
        sf = stato_fonti.setdefault(f["id"], {"ok": None, "ultima": None, "errore": None, "dal": None, "feed": {}})
        errori, riusciti = [], 0
        for feed in f["feed"]:
            sfe = sf["feed"].setdefault(feed["url"], {})
            try:
                cod, cont, etag, mod = lettore.leggi(feed["url"], sfe.get("etag"), sfe.get("mod"))
                sfe.update(etag=etag, mod=mod)
                riusciti += 1
                if cod == 304:
                    continue
                tutte += voci(cont, f, feed, ora, par)
            except Exception as e:  # rete, http, formato
                errori.append(f"{feed['url']}: {str(e)[:160]}")
        if riusciti:
            sf.update(ok=True, ultima=iso(ora), errore=("; ".join(errori) or None))
            if not errori:
                sf["dal"] = None
            registro["fonti"]["riuscite"].append(f["id"])
        else:
            if sf.get("ok") is not False:
                sf["dal"] = iso(ora)
            sf.update(ok=False, errore="; ".join(errori)[:400])
            registro["fonti"]["fallite"].append({"id": f["id"], "errore": sf["errore"]})
    return tutte
