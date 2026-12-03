"""Funzioni piccole condivise: tempo, file JSON, testo, vettori."""
import base64, hashlib, html, json, pathlib, re, unicodedata
from datetime import datetime, timedelta, timezone

import numpy as np

UTC = timezone.utc
RADICE = pathlib.Path(__file__).resolve().parent.parent


def ora_utc():
    return datetime.now(UTC).replace(microsecond=0)


def iso(d):
    return d.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def da_iso(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=UTC)


def ore_fa(d, ora):
    return (ora - d).total_seconds() / 3600


def sha1(s, n=16):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:n]


def leggi_json(p, predefinito=None):
    p = pathlib.Path(p)
    if not p.exists():
        return predefinito
    return json.loads(p.read_text("utf-8"))


def scrivi_json(p, dati, compatto=True):
    p = pathlib.Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    testo = json.dumps(dati, ensure_ascii=False, separators=(",", ":") if compatto else None,
                       indent=None if compatto else 1, sort_keys=False)
    p.write_text(testo, "utf-8")
    return testo


def configurazione(nome):
    return leggi_json(RADICE / nome)


# --- testo ---------------------------------------------------------------
_TAG = re.compile(r"<[^>]+>")
_SPAZI = re.compile(r"\s+")


def pulisci(s):
    s = html.unescape(_TAG.sub(" ", s or ""))
    s = html.unescape(s)  # doppia codifica frequente nei feed
    return _SPAZI.sub(" ", s).strip()


def taglia(s, n):
    if len(s) <= n:
        return s
    t = s[:n + 1]
    i = t.rfind(" ")
    return (t[:i] if i > n * 0.6 else s[:n]).rstrip(" ,;:.-") + "…"


def senza_accenti(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


PAROLA = re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9'’]*")
LEGANTI = {"di", "del", "della", "dei", "delle", "degli", "da", "de", "la", "le", "lo", "san", "e", "d'", "dell'"}
VUOTE = set("""il lo la i gli le un una uno di a da in con su per tra fra e o ma che non si del della dei delle degli al allo alla ai agli alle dal dalla dai dalle nel nella nei nelle sul sulla sui sulle è sono ha hanno anche come più dopo prima oggi ieri contro sotto sopra tutto tutti suo sua loro questo questa quello quella ci ne
the a an of to in on for with and or but is are was were be by at from as that this it its after over new says said will has have not what who how why when where here there watch live
le la les un une des de du et en au aux dans pour par sur avec est sont qui que ne pas plus
el la los las un una unos unas de del y en con por para se es son que al lo
der die das ein eine einer und in im mit von zu zum zur auf für ist sind nach bei dem den des nicht""".split())


def parole(s):
    return [p.strip("'’") for p in PAROLA.findall(s or "")]


def nomi_maiuscoli(titolo, inizio=False):
    """Gruppi di parole maiuscole non a inizio frase, con i leganti (Porto di Levante).
    Con inizio=True la prima parola vale se apre un gruppo di almeno due parole."""
    ps = parole(titolo)
    gruppi, cur = [], []
    for i, p in enumerate(ps):
        maiusc = (p[:1].isupper() and not p.isupper()) or (p.isupper() and len(p) > 1)
        primo_ok = i > 0 or (inizio and len(ps) > 1 and (ps[1][:1].isupper() or (ps[1].lower() in LEGANTI and len(ps) > 2 and ps[2][:1].isupper())))
        if maiusc and primo_ok:
            cur.append(p)
        elif cur and p.lower() in LEGANTI and i + 1 < len(ps) and ps[i + 1][:1].isupper():
            cur.append(p)
        else:
            if cur:
                gruppi.append(" ".join(cur))
            cur = []
    if cur:
        gruppi.append(" ".join(cur))
    return [g for g in gruppi if g.lower() not in VUOTE]


# --- vettori ---------------------------------------------------------------
def a_int8(v):
    v = np.asarray(v, dtype=np.float32)
    n = np.linalg.norm(v) or 1.0
    return np.clip(np.round(v / n * 127), -127, 127).astype(np.int8)


def b64(v):
    return base64.b64encode(a_int8(v).tobytes()).decode("ascii")


def da_b64(s):
    v = np.frombuffer(base64.b64decode(s), dtype=np.int8).astype(np.float32)
    n = np.linalg.norm(v) or 1.0
    return v / n


def norm(v):
    v = np.asarray(v, dtype=np.float32)
    n = np.linalg.norm(v)
    return v / n if n else v


def coseno(a, b):
    return float(np.dot(norm(a), norm(b)))


def giorno(d):
    return d.astimezone(UTC).strftime("%Y-%m-%d")


def chiave_ora(d):
    return d.astimezone(UTC).strftime("%Y-%m-%dT%H")


def giorni_fa(ora, n):
    return ora - timedelta(days=n)
