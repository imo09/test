"""Riga di comando del raccoglitore.

  python -m scia_raccoglitore giro --dati DIR --stato DIR [--prova] [--feed DIR] [--ora ISO]
  python -m scia_raccoglitore foglio-p2 --dati DIR --uscita file.csv
  python -m scia_raccoglitore foglio-p4 --dati DIR --uscita file.csv
"""
import argparse, json, sys

from . import giro, prove
from .util import RADICE, da_iso


def main(argv=None):
    a = argparse.ArgumentParser(prog="scia_raccoglitore")
    sub = a.add_subparsers(dest="cmd", required=True)
    g = sub.add_parser("giro")
    g.add_argument("--dati", required=True)
    g.add_argument("--stato", required=True)
    g.add_argument("--prova", action="store_true", help="modelli finti e feed della cartella di test")
    g.add_argument("--feed", help="cartella dei feed finti (indirizzi prova:)")
    g.add_argument("--fonti", help="fonti.json alternativo")
    g.add_argument("--ora", help="ora simulata, AAAA-MM-GGTHH:MM:SSZ")
    for nome in ("foglio-p2", "foglio-p4"):
        p = sub.add_parser(nome)
        p.add_argument("--dati", required=True)
        p.add_argument("--uscita", required=True)
        p.add_argument("--seme", type=int, default=7)
    x = a.parse_args(argv)
    if x.cmd == "giro":
        test = RADICE / "test"
        reg = giro.esegui(x.dati, x.stato, modello="prova" if x.prova else "vero",
                          tabella=test / "modello-prova.json",
                          feed_cartella=x.feed or (test / "feed" if x.prova else None),
                          fonti_file=x.fonti or (test / "feed" / "fonti-prova.json" if x.prova else None),
                          ora=da_iso(x.ora) if x.ora else None, simula=bool(x.ora))
        print(json.dumps({k: reg[k] for k in ("ora", "esito", "durata_s", "notizie", "storie")}, ensure_ascii=False))
        return 0
    if x.cmd == "foglio-p2":
        print(prove.foglio_p2(x.dati, x.uscita, x.seme))
    else:
        print(prove.foglio_p4(x.dati, x.uscita, x.seme))
    return 0


if __name__ == "__main__":
    sys.exit(main())
