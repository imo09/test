"""Trasforma notizie.json nei feed finti, ognuno nel formato della fonte reale.
Uso: python genera.py  (riscrive i file .xml e fonti-prova.json di questa cartella)"""
import hashlib, json, pathlib, re, unicodedata
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from xml.sax.saxutils import escape

QUI = pathlib.Path(__file__).parent
FONTI = {
    "ansa": ("ANSA", "it", "rss", "https://www.ansa.it"),
    "rsi": ("RSI", "it", "google", "https://www.rsi.ch"),
    "bbc": ("BBC News", "en", "rss", "https://www.bbc.com"),
    "france24": ("France 24", "fr", "rss", "https://www.france24.com"),
    "dw": ("Deutsche Welle", "de", "rdf", "https://www.dw.com"),
    "euronews": ("Euronews", "en", "atom", "https://www.euronews.com"),
    "efe": ("EFE", "es", "google", "https://efe.com"),
    "rtve": ("RTVE", "es", "google", "https://www.rtve.es"),
    "reuters": ("Reuters", "en", "google", "https://www.reuters.com"),
}


def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60]


def voci():
    dati = json.loads((QUI / "notizie.json").read_text("utf-8"))
    out = []
    for st in dati["storie"]:
        d0 = datetime.strptime(st["d"], "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)
        for n in st["n"]:
            fonte, sez, t, e = n[:4]
            dopo = n[4] if len(n) > 4 else 0
            d = d0 + timedelta(minutes=dopo)
            base = FONTI[fonte][3]
            h = hashlib.md5((fonte + t).encode()).hexdigest()[:8]
            if len(n) > 5:
                link = base + n[5]
            elif FONTI[fonte][2] == "google":
                link = f"https://news.google.com/rss/articles/CBMi{h}{slug(t)[:20]}?oc=5"
            else:
                link = f"{base}/{d:%Y/%m/%d}/{slug(t)}-{h}.html?utm_source=rss&utm_medium=feed"
            out.append({"fonte": fonte, "sez": sez, "t": t, "e": e, "d": d, "link": link})
    return out


def rss(nome, base, items, rdf=False):
    righe = []
    for v in items:
        if rdf:
            righe.append(f'<item rdf:about="{escape(v["link"])}"><title>{escape(v["t"])}</title><link>{escape(v["link"])}</link>'
                         f'<description>{escape(v["e"])}</description><dc:date>{v["d"]:%Y-%m-%dT%H:%M:%SZ}</dc:date><dc:language>de</dc:language></item>')
        else:
            righe.append(f'<item><title><![CDATA[{v["t"]}]]></title><link>{escape(v["link"])}</link><guid isPermaLink="true">{escape(v["link"])}</guid>'
                         f'<description><![CDATA[<p>{v["e"]}</p>]]></description><pubDate>{format_datetime(v["d"])}</pubDate></item>')
    if rdf:
        return ('<?xml version="1.0" encoding="UTF-8"?>\n<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">\n'
                f'<channel rdf:about="{base}"><title>{escape(nome)}</title><link>{base}</link><description>{escape(nome)}</description></channel>\n' + "\n".join(righe) + "\n</rdf:RDF>\n")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n'
            f'<title>{escape(nome)}</title><link>{base}</link><description>{escape(nome)}</description>\n' + "\n".join(righe) + "\n</channel></rss>\n")


def atom(nome, base, items):
    righe = [f'<entry><title>{escape(v["t"])}</title><link rel="alternate" href="{escape(v["link"])}"/><id>{escape(v["link"])}</id>'
             f'<updated>{v["d"]:%Y-%m-%dT%H:%M:%SZ}</updated><summary>{escape(v["e"])}</summary></entry>' for v in items]
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n'
            f'<title>{escape(nome)}</title><link href="{base}"/><id>{base}/</id><updated>2026-11-27T12:00:00Z</updated>\n' + "\n".join(righe) + "\n</feed>\n")


def google(nome, items):
    righe = []
    for v in items:
        desc = f'<a href="{v["link"]}" target="_blank">{v["t"]}</a>&nbsp;&nbsp;<font color="#6f6f6f">{nome}</font>'
        righe.append(f'<item><title>{escape(v["t"])}</title><link>{escape(v["link"])}</link><guid isPermaLink="false">{hashlib.md5(v["link"].encode()).hexdigest()}</guid>'
                     f'<pubDate>{format_datetime(v["d"])}</pubDate><description>{escape(desc)}</description><source url="{FONTI[v["fonte"]][3]}">{escape(nome)}</source></item>')
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>\n'
            f'<title>"site:{nome}" - Google News</title><link>https://news.google.com</link><language>it</language>\n' + "\n".join(righe) + "\n</channel></rss>\n")


def main():
    vs = voci()
    gruppi = {}
    for v in vs:
        gruppi.setdefault((v["fonte"], v["sez"] if FONTI[v["fonte"]][2] == "rss" else ""), []).append(v)
    for p in list(QUI.glob("*.xml")) + list(QUI.glob("*.atom")):
        p.unlink()
    fonti = json.loads((QUI.parent.parent / "fonti.json").read_text("utf-8"))
    nuove = []
    for f in fonti["fonti"]:
        nome, lingua, tipo, base = FONTI[f["id"]]
        feed = []
        sezioni = sorted({s for (fid, s) in gruppi if fid == f["id"]}) or [""]
        for s in sezioni:
            items = sorted(gruppi.get((f["id"], s), []), key=lambda v: v["d"], reverse=True)
            file = f"{f['id']}{'-' + s if s else ''}.{ 'atom' if tipo == 'atom' else 'xml'}"
            testo = (atom(nome, base, items) if tipo == "atom" else google(nome, items) if tipo == "google"
                     else rss(nome, base, items, rdf=(tipo == "rdf")))
            (QUI / file).write_text(testo, "utf-8")
            feed.append({"url": "prova:" + file, "lingua": lingua, "sezione": s, **({"google": True} if tipo == "google" else {})})
        nuove.append({**f, "feed": feed})
    (QUI / "fonti-prova.json").write_text(json.dumps({"fonti": nuove}, ensure_ascii=False, indent=1), "utf-8")
    print(len(vs), "voci in", len(gruppi), "feed")


if __name__ == "__main__":
    main()
