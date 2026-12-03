"""Genera raccoglitore/luoghi.json dai dati CLDR di Unicode (libreria Babel, licenza Unicode).
Si usa a mano, una volta: python raccoglitore/strumenti/luoghi.py  (serve `pip install babel`).
Preposizioni, aggettivi, città e voci ambigue sono scritti qui sotto a mano."""
import json, pathlib

from babel import Locale
from babel.core import get_global

QUI = pathlib.Path(__file__).resolve().parent.parent
LINGUE = ["it", "en", "fr", "es", "de"]
MEDIO_ORIENTE = {"IL", "PS", "IR", "IQ", "SY", "LB", "JO", "SA", "YE", "OM", "AE", "QA", "BH", "KW", "TR", "EG", "CY"}
PREP = {"US": "negli Stati Uniti", "GB": "nel Regno Unito", "NL": "nei Paesi Bassi", "PH": "nelle Filippine", "AE": "negli Emirati Arabi Uniti",
        "MV": "alle Maldive", "BS": "alle Bahamas", "SC": "alle Seychelles", "VA": "in Vaticano", "CZ": "in Cechia"}
ISOLE_CITTA = {"CU", "MT", "CY", "SG", "TW", "HT", "MC", "SM", "MU", "JM", "BH", "HK", "MO", "CV", "TT", "BB", "GD", "LC", "DM", "AG", "KN", "VC", "TO", "FJ", "WS", "PW", "NR", "TV", "KI", "ST", "KM", "PR"}
# aggettivi e abitanti più frequenti nei titoli (italiano, più qualche forma straniera)
AGGETTIVI = {
    "IT": ["italiano", "italiana", "italiani", "italiane", "Italian", "Italians", "italien", "italienne", "italiano", "italienisch"],
    "ES": ["spagnolo", "spagnola", "spagnoli", "spagnole", "Spanish", "espagnol", "español", "española", "españoles"],
    "FR": ["francese", "francesi", "French", "français", "française", "francés", "französisch"],
    "DE": ["tedesco", "tedesca", "tedeschi", "tedesche", "German", "allemand", "alemán", "deutsche", "deutschen"],
    "GB": ["britannico", "britannica", "britannici", "inglese", "British", "britannique", "británico", "britische"],
    "US": ["americano", "americana", "americani", "statunitense", "statunitensi", "Usa", "USA", "American", "américain", "estadounidense", "amerikanische"],
    "RU": ["russo", "russa", "russi", "russe", "Russian", "russe", "ruso", "rusa", "russische", "Cremlino", "Kremlin"],
    "UA": ["ucraino", "ucraina", "ucraini", "Ukrainian", "ukrainien", "ucraniano", "ukrainische", "Kiev", "Kyiv", "Kiew"],
    "CN": ["cinese", "cinesi", "Chinese", "chinois", "chino", "chinesische", "Pechino", "Beijing"],
    "IL": ["israeliano", "israeliana", "israeliani", "Israeli", "israélien", "israelí", "israelische", "Idf"],
    "PS": ["palestinese", "palestinesi", "Palestinian", "palestinien", "palestino", "Gaza", "Cisgiordania", "Hamas"],
    "IR": ["iraniano", "iraniana", "iraniani", "Iranian", "iranien", "iraní", "iranische", "Teheran", "Tehran"],
    "AL": ["albanese", "albanesi", "Albanian", "albanais", "albanés", "albanische", "Tirana"],
    "CH": ["svizzero", "svizzera", "svizzeri", "Swiss", "suisse", "suizo", "Schweizer", "Ticino", "Berna", "Ginevra", "Zurigo", "Lugano"],
    "VE": ["venezuelano", "venezuelana", "venezuelani", "Caracas"],
    "AR": ["argentino", "argentina", "argentini", "Buenos Aires"],
    "BR": ["brasiliano", "brasiliana", "brasiliani", "Brasilia"],
    "MX": ["messicano", "messicana", "messicani", "Mexican", "mexicano"],
    "TR": ["turco", "turca", "turchi", "Turkish", "turc", "Ankara", "Istanbul"],
    "KW": ["kuwaitiano", "kuwaitiani"],
    "JP": ["giapponese", "giapponesi", "Japanese", "Tokyo"],
    "IN": ["indiano", "indiana", "indiani", "Indian", "Nuova Delhi"],
    "NG": ["nigeriano", "nigeriana", "nigeriani", "Nigerian"],
    "PL": ["polacco", "polacca", "polacchi", "Polish", "Varsavia"],
    "HU": ["ungherese", "ungheresi", "Hungarian", "Budapest"],
    "BE": ["belga", "belgi", "Belgian"],
    "NZ": ["neozelandese", "neozelandesi"],
    "VA": ["vaticano", "vaticana", "Santa Sede"],
    "EG": ["egiziano", "egiziani", "Il Cairo", "Cairo"],
    "SY": ["siriano", "siriani", "Damasco"],
    "LB": ["libanese", "libanesi", "Beirut", "Hezbollah"],
    "YE": ["yemenita", "Houthi"],
    "LY": ["libico", "libici", "Tripoli"],
}
CITTA = {"ES": ["Madrid", "Barcellona", "Barcelona", "Ibiza", "El Hierro", "Canarie", "Catalogna", "Valencia"],
         "US": ["Washington", "Casa Bianca", "White House", "New York", "California"], "FR": ["Parigi", "Paris", "Marsiglia", "Eliseo"],
         "GB": ["Londra", "London", "Downing Street"], "DE": ["Berlino", "Berlin"], "BE": [], "RU": ["Mosca", "Moscow", "Moscou", "Moskau"],
         "IL": ["Gerusalemme", "Tel Aviv"], "GR": ["Atene"], "AT": ["Vienna", "Wien"], "PT": ["Lisbona"]}
AMBIGUI = {"ML", "TR", "GE", "JO", "TD", "NE", "GN", "CG", "CD", "DO", "DM", "SL", "CI", "GA", "TO", "CO"}
ITALIA = ["Italia", "Italy", "Italie", "Italien", "Palazzo Chigi", "Quirinale", "Viminale", "Montecitorio", "Palazzo Madama", "Farnesina",
          "Roma", "Milano", "Napoli", "Torino", "Palermo", "Genova", "Bologna", "Firenze", "Bari", "Venezia", "Lombardia", "Lazio", "Campania",
          "Sicilia", "Sardegna", "Piemonte", "Veneto", "Puglia", "Calabria", "Toscana", "Emilia-Romagna", "Liguria", "Marche", "Abruzzo",
          "Umbria", "Friuli Venezia Giulia", "Trentino", "Alto Adige", "Basilicata", "Molise", "Valle d'Aosta", "Fratelli d'Italia", "FdI",
          "Pd", "M5s", "Lega", "Forza Italia", "Avs", "Meloni", "Mattarella", "Tajani", "Salvini", "Schlein", "Giorgetti"]
UE = ["Unione europea", "European Union", "Union européenne", "Unión Europea", "Europäische Union", "Ue", "UE", "EU", "Commissione europea",
      "European Commission", "Commission européenne", "Comisión Europea", "Parlamento europeo", "European Parliament", "Consiglio Ue",
      "Consiglio europeo", "Bruxelles", "Brussels", "Strasburgo", "eurodeputati", "von der Leyen", "Kallas", "Bce", "BCE", "ECB", "Eurozona", "zona euro"]


def area(codice, zone):
    if codice in ("RU", "BY", "UA", "MD", "GE", "AM", "AZ"):
        return "europa"
    if codice in MEDIO_ORIENTE:
        return "medio-oriente"
    pref = [x.split("/")[0] for x in (zone or [])]
    z = max(set(pref), key=pref.count) if pref else ""
    return {"Europe": "europa", "America": "americhe", "Africa": "africa", "Asia": "asia", "Australia": "asia", "Pacific": "asia",
            "Indian": "africa", "Atlantic": "europa", "Arctic": "europa"}.get(z, "")


def main():
    zone = get_global("territory_zones")
    loc = {l: Locale(l).territories for l in LINGUE}
    paesi = []
    for c, nome_it in sorted(loc["it"].items()):
        if len(c) != 2 or not c.isalpha() or c in ("EU", "EZ", "UN", "ZZ", "QO", "XA", "XB") or c not in zone:
            continue
        nomi = sorted({loc[l][c] for l in LINGUE if c in loc[l]} | set(AGGETTIVI.get(c, [])) | set(CITTA.get(c, [])))
        prep = PREP.get(c) or (("a " if c in ISOLE_CITTA else "in ") + nome_it)
        p = {"id": c.lower(), "nome": nome_it, "in": prep, "area": area(c, zone.get(c)), "nomi": nomi}
        if c in AMBIGUI:
            p["ambiguo"] = True
        paesi.append(p)
    out = {"_nota": "Generato da strumenti/luoghi.py (CLDR di Unicode tramite Babel, più aggiunte a mano). Non modificare a mano: cambia lo script.",
           "paesi": paesi, "italia": ITALIA, "ue": UE}
    (QUI / "luoghi.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(len(paesi), "paesi")


if __name__ == "__main__":
    main()
