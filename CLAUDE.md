# nodo (già scia) - regole per chi lavora su questo repository

1. **Prima di ogni sessione**: leggi `docs/scia-istruzioni.md` e l'ultimo handoff (`docs/handoff-0.2.md`).
2. **Ambito**: fai solo ciò che la sessione chiede, nessuna modifica non sollecitata.
3. **Codice**: a parità di risultato, la soluzione con meno codice.
4. **Soglie**: nessuna soglia nel codice, tutto in `raccoglitore/parametri.json` (la sezione `app` arriva nell'app tramite `app/build.js`).
5. **Confini**: `app/src/30-motore.js` senza DOM; il raccoglitore senza dati dell'utente.
6. **Librerie**: nessuna libreria nell'app (jsdom ed esbuild servono solo alle prove); nessuna chiave nel codice o nei commit.
7. **Testi**: italiano, mai lineetta lunga né punto mediano, virgola decimale, date "25 nov 2026", ore a 24 ore.
8. **Test verdi prima di ogni commit su `main`**:
    - raccoglitore: `pip install -r raccoglitore/requirements.txt pytest` e `python -m pytest raccoglitore/test -q`
    - app: `cd app && npm ci && npm test`
    - sintassi: `python -m py_compile` sui file Python, esbuild sul JavaScript (già dentro `npm test`)
9. **Dati di prova**: `python raccoglitore/test/simula.py CARTELLA` simula i giri sui feed finti; copia `CARTELLA/dati` in `app/test/dati` quando cambia il formato. I feed finti si rigenerano con `python raccoglitore/test/feed/genera.py` da `notizie.json`.
10. **Marchio**: il segno di nodo si genera con `python app/marchio/segno.py` (controlla che i tratti non si tocchino); i tracciati vanno anche in `app/src/50-icone.js` (`SEGNO_D`, `SEGNO_CENTRO`, da `segno-dati.txt`); le icone PNG si rifanno dagli SVG.
11. **Fine sessione**: aggiorna l'handoff (etichette [fatto], [deciso], [proposto], [aperto], [da verificare]) e di' a Simo, per passi numerati, cosa deve fare lui.
