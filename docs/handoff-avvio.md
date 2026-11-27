# scia - handoff di avvio della prima versione (0.1)

Stato al 27 novembre 2026. Serve per aprire una chat nuova del progetto nautargo e creare la prima versione di scia. La specifica completa è `claude/scia-istruzioni.md` v0.5 e vince sempre lei: questo file dice cosa fare in quella chat, con quali materiali e in che ordine.

## 1. Materiali

1. **Documenti del progetto** (la chat li legge da sola): `claude/scia-istruzioni.md` v0.5, questo handoff, `claude/nautargo-identita.md`.
2. **Pacchetto `scia-avvio.zip`** da allegare alla chat:
    - (a) `mock/`: 24 immagini, le 12 schermate in chiaro e in scuro (01 computer, 02-12 telefono);
    - (b) `mock/sorgenti/`: i file HTML dei mock, da cui copiare colori, misure e testi;
    - (c) `marchio/`: segno su fondo chiaro e scuro, icone SVG e PNG (192, 512, maschera 512, Apple 180), favicon, `avvio.html` con l'animazione di apertura;
    - (d) `scia-istruzioni.md` e questo handoff, come copia di riserva.
3. **Riferimenti online** (facoltativi, fra gli artifact di Simo): canvas "scia - mock 0.4" (`debfe813-5d9d-462e-b902-0d0a3b93b8ac`) e pagina "Il marchio di scia" (`a01d792b-0fb9-40fb-84ff-3377b58a9a44`).

## 2. Obiettivo della chat

4. **Consegna**: scia 0.1 completa in un solo pacchetto, cioè raccoglitore in Python con i workflow di GitHub Actions e app per telefono e computer, temi chiaro e scuro, pronta per il repository `scia`.
5. **Dopo la consegna**: Simo pubblica; i primi giri veri fanno da prove P1, P3 e P4, la P2 si fa con il foglio di controllo; le soglie si tarano nella 0.2. La 1.0 arriva quando valgono i criteri del punto 123 delle istruzioni.

## 3. Ambito della 0.1

6. **Dentro**: tutto ciò che le istruzioni descrivono nelle sezioni E (raccoglitore), F (formati), G (app), H (schermate), I (pulsanti i e Guida), J (impostazioni), K (fonti), L (lingue), M (aspetto), Q (test).
7. **Fuori**: notifiche, account, versione nativa, "Proponi una fonte" della versione pubblica.
8. **Strumenti per le prove**, dentro il raccoglitore:
    - (a) registro `dati/giro.json` completo (serve a P1 e P3);
    - (b) comando che prepara il foglio di controllo P2 (50 storie e 100 assegnazioni prese a caso) in CSV con `;`, virgola decimale e BOM, colonne giusto, sbagliato, dubbio;
    - (c) comando che prepara il foglio P4 (100 titoli per lingua, originale e traduzione, voto da 1 a 3);
    - (d) `docs/prove.md` con lo schema di 3 righe per prova.

## 4. Limiti della sessione e come gestirli

9. **Rete**: dalla sessione probabilmente non si raggiungono i feed delle testate né Hugging Face (rete con lista consentita, di solito solo pip, npm e GitHub). Va verificato subito con una prova; se è bloccata, non si cercano altre strade.
10. **Feed finti**: in `raccoglitore/test/feed/`, file RSS e Atom scritti a mano nel formato delle fonti reali, con i casi difficili: stesso fatto in 4 lingue, opinione da scartare, sport e spettacolo da scartare, chiusura e riapertura, storia incerta, storia in due categorie, voce da Google News con il nome della testata in coda al titolo.
11. **Somiglianza dietro un'interfaccia**: `Vettori` con due realizzazioni, quella vera (sentence-transformers, usata solo su Actions) e una di prova deterministica per i test (per esempio parole condivise più una piccola tabella di traduzioni dei termini dei feed finti). I test usano quella di prova, il workflow quella vera.
12. **Traduzione**: stessa regola, interfaccia `Traduttore` con OPUS-MT su Actions e una finta nei test.
13. **Robustezza**: una fonte o un modello che falliscono non fermano il giro; l'errore resta visibile in Fonti e nel registro.

## 5. Ordine di lavoro

14. **Passo 1, verifiche**: versioni correnti di Python, sentence-transformers, transformers, modelli OPUS-MT e azioni GitHub (checkout, setup-python, cache, upload-pages-artifact, deploy-pages) dalle pagine ufficiali; prova di rete del punto 9.
15. **Passo 2, raccoglitore**: lettura, normalizzazione, scarti, traduzione, vettori, storie, categoria e filone, sotto-filoni, più filoni, vivaio, figli, fusioni, nomi, chiusura e riapertura, scrittura dei file; test con i feed finti.
16. **Passo 3, workflow**: `giro.yml` (calendario, concorrenza, cache dei modelli, ramo `dati`, pubblicazione Pages) e `prove.yml`.
17. **Passo 4, guscio dell'app**: dati, archivio IndexedDB, aggiornamento, temi, caratteri incorporati, service worker, manifest con le icone di `marchio/`, apertura animata da `avvio.html`.
18. **Passo 5, schermate del telefono**: nell'ordine dei mock 02-12.
19. **Passo 6, computer**: tre colonne, Elenco completo al centro, trascinamento sull'esploratore.
20. **Passo 7, verifica finale**: test del motore e jsdom; Chromium a 360, 390 e 1440 px in chiaro e scuro; contrasti; console pulita; app servita in locale con i dati prodotti dal raccoglitore sui feed finti.
21. **Riserva**: se la chat si allunga troppo, a fine passo 3 si consegna un primo pacchetto funzionante (raccoglitore e workflow), lo si dice, e si prosegue con l'app.

## 6. Regole di lavoro

22. **Fedeltà ai mock**: le immagini sono il riferimento visivo, i sorgenti danno colori e misure. Differenze ammesse solo per accessibilità o per adattarsi ai dati veri, elencate a fine consegna.
23. **Marchio**: nei mock la testata ha ancora il segno provvisorio; nell'app va il segno di `marchio/scia-segno-su-chiaro.svg` e `marchio/scia-segno-su-scuro.svg`.
24. **Correzione già decisa ai mock**: in Fonti, RSI, EFE e RTVE mostrano "via Google News" quando manca il feed ufficiale (punto 95 delle istruzioni).
25. **Codice**: a parità di risultato, meno codice; nessuna libreria nell'app; soglie solo in `parametri.json`; `30-motore` senza DOM; caratteri woff2 con licenza OFL, nessuna richiesta esterna.
26. **Testi**: italiano, mai lineetta lunga né punto mediano, virgola decimale, date "25 nov 2026", ore a 24 ore.
27. **Modifiche e controlli**: helper `rep(vecchio, nuovo, n)` che verifica il numero di occorrenze; dopo ogni consegna controllo di sintassi (esbuild per JavaScript, `python -m py_compile` per Python).
28. **Decisioni**: i conflitti di realizzazione si risolvono in autonomia e si spiegano dopo la consegna; si chiede solo per scelte che cambiano il prodotto.

## 7. Cosa consegnare

29. **`scia-0.1-sorgente.zip`**: l'intero repository (struttura del punto 29 delle istruzioni), con `CLAUDE.md` (punto 126), `docs/scia-istruzioni.md`, `docs/handoff-0.1.md`, `docs/prove.md`, `marchio/` dentro `app/`. Se la chat ha accesso al repository `imo09/scia`, carica direttamente lì e consegna lo zip come copia.
30. **`claude/scia-handoff-0.1.md`** nel progetto, nello stile dei precedenti: cosa fa, scelte fatte in autonomia, architettura, prove, limiti, prossimi passi.
31. **Guida alla pubblicazione** per Simo, a passi numerati sul modello di `claude/iris-zeno-guida-pubblicazione.md`: repository, caricamento con i file nascosti (`.github`), Pages con sorgente Actions, dominio su Aruba, primo giro, dove leggere `giro.json`, come compilare i fogli P2 e P4.

## 8. Fatto quando (0.1, in sessione)

32. **Test**: tutti verdi, raccoglitore e app.
33. **Dati**: il raccoglitore sui feed finti produce una cartella `dati/` valida rispetto ai formati della sezione F.
34. **App**: servita in locale con quei dati, permette la storia d'uso del punto 4 delle istruzioni, in chiaro e in scuro, su telefono e computer, senza errori in console e senza contrasti sotto 4,5:1.
35. **Workflow**: `giro.yml` e `prove.yml` validi (controllo di sintassi YAML e dei nomi delle azioni con le versioni verificate al passo 1).

## 9. Cosa fa Simo prima di aprire la chat

36. **Repository**: su https://github.com/new crea `scia`, **Public**, senza README; se puoi, collega il repository alla chat.
37. **Allegato**: scarica `scia-avvio.zip` e allegalo al primo messaggio della chat nuova, dentro il progetto nautargo.
38. **Prompt**: incolla il testo della sezione 10.

## 10. Prompt per la chat nuova

```
Leggi nel progetto claude/scia-istruzioni.md (v0.5) e
claude/scia-handoff-avvio.md, poi le immagini, i sorgenti dei mock
e il marchio nello zip allegato.
Crea scia 0.1 completa seguendo l'handoff (sezioni 3-8),
nell'ordine del punto 14 e seguenti.
Procedi senza altre domande: risolvi i conflitti in autonomia
e spiegali dopo la consegna.
Alla fine consegnami lo zip del sorgente, l'handoff 0.1
e la guida alla pubblicazione.
```

## 11. Punti aperti

39. **Filoni di partenza**: (a) quelli proposti al punto 16 delle istruzioni; (b) li correggi tu. Senza altra indicazione la chat usa (a).
