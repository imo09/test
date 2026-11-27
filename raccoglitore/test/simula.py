"""Simula i giri del raccoglitore sui feed finti, dal primo all'ultimo, con i modelli di prova.
Uso: python test/simula.py USCITA [--fino AAAA-MM-GGTHH:MMZ]
Crea USCITA/dati (file pubblici) e USCITA/stato (stato privato)."""
import json, pathlib, sys
from datetime import datetime, timedelta, timezone

QUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(QUI.parent))

from scia_raccoglitore import giro, modelli  # noqa: E402

FINE = datetime(2026, 11, 27, 12, 52, tzinfo=timezone.utc)


def orari(fino=FINE):
    dati = json.loads((QUI / "feed" / "notizie.json").read_text("utf-8"))
    tempi = set()
    for st in dati["storie"]:
        d0 = datetime.strptime(st["d"], "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc)
        for n in st["n"]:
            d = d0 + timedelta(minutes=n[4] if len(n) > 4 else 0)
            # primo giro utile dopo la pubblicazione (minuti 7, 22, 37, 52)
            m = next(x for x in (7, 22, 37, 52, 67) if x > d.minute)
            tempi.add(d.replace(minute=0, second=0) + timedelta(minutes=m))
    d = datetime(2026, 6, 7, 5, 7, tzinfo=timezone.utc)
    while d < fino:  # le domeniche, per i sotto-filoni figli
        tempi.add(d)
        d += timedelta(days=7)
    d = fino - timedelta(days=9)
    while d < fino:  # un giro al giorno negli ultimi giorni, per vivaio e sciolte
        tempi.add(d.replace(hour=4, minute=7, second=0, microsecond=0))
        d += timedelta(days=1)
    tempi.add(fino)
    return sorted(t for t in tempi if t <= fino)


def simula(uscita, fino=FINE, quiet=True):
    u = pathlib.Path(uscita)
    vett, trad = modelli.crea("prova", QUI / "modello-prova.json")
    registri = []
    for t in orari(fino):
        reg = giro.esegui(u / "dati", u / "stato", feed_cartella=QUI / "feed", fonti_file=QUI / "feed" / "fonti-prova.json",
                          ora=t, simula=True, vettori=vett, traduttore=trad)
        registri.append(reg)
        if not quiet:
            s = reg["sotto"]
            ev = [f"{k}:{[x.get('nome') for x in v]}" for k, v in s.items() if v]
            if reg["notizie"]["nuove"] or ev:
                print(t.isoformat()[:16], reg["notizie"]["nuove"], reg["storie"], ev)
    return registri


if __name__ == "__main__":
    fino = datetime.strptime(sys.argv[3], "%Y-%m-%dT%H:%MZ").replace(tzinfo=timezone.utc) if len(sys.argv) > 3 else FINE
    simula(sys.argv[1], fino, quiet=False)
