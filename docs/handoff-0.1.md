# scia - handoff della versione 0.1

Stato al 27 novembre 2026. Prima versione completa: raccoglitore in Python, workflow di GitHub Actions, app per telefono e computer con temi chiaro e scuro. Specifica di riferimento: `docs/scia-istruzioni.md` v0.5, che vince sempre.

## 1. Cosa fa

1. **Raccoglitore** [fatto]: ogni 15 minuti legge i feed di `fonti.json`, normalizza, scarta opinioni, dirette, sport, spettacolo e fuori tema, traduce in italiano le lingue diverse dall'italiano, raggruppa le notizie in storie, assegna categoria, filone e sotto-filone (sicura, incerta, vivaio, sciolta, fino a 3 filoni), fa nascere sotto-filoni dal vivaio, crea i figli la domenica, fonde i doppioni, dà i nomi, chiude e riapre da solo. Scrive i file della sezione F e il registro `giro.json`.
2. **Workflow** [fatto]: `giro.yml` (calendario 7, 22, 37, 52, un giro alla volta, cache dei modelli, ramo `dati` con un solo commit, pubblicazione su Pages, segno di vita mensile su `main`); `prove.yml` (test a ogni modifica, più il comando a mano che prepara i fogli P2 e P4).
3. **App** [fatto]: Oggi, Seguiti, Preferiti, Esplora, sotto-filone con figli (corsie nel tempo), sotto-filone, storia, elenco completo, impostazioni, fonti, guida, dati e copia di sicurezza; computer a tre colonne con trascinamento delle storie sull'esploratore; archivio IndexedDB, service worker, manifest, caratteri incorporati, nessuna richiesta esterna.
4. **Richieste di Simo in questa sessione** [fatto]:
    - (a) aggiornamento all'apertura dell'app con interruttore in Impostazioni > Cerca nuove storie;
    - (b) apertura animata con interruttore in Impostazioni > Animazione di apertura (ferma con "riduci movimento");
    - (c) nuovo segno: tre corsie, la linea del tempo tenue al centro, la scia nasce più grossa in basso e con un solo tratto continuo attraversa la linea del tempo fino alla corsia alta e al pallino ottone. Generato da `app/marchio/segno.py`, usato in testata, apertura e icone.

## 2. Scelte fatte in autonomia

5. **Codice dell'app ripreso** [deciso in sessione]: nello spazio di lavoro c'era l'app scritta da una sessione precedente interrotta, con le richieste (a) e (b) già previste. L'ho ripresa e allineata al raccoglitore nuovo invece di riscriverla: parametri, unione delle versioni di una storia, etichetta "via Google News", nuovo segno.
6. **Ordine del giro** [proposto]: lo scarto dei fuori tema avviene dopo i vettori (serve la somiglianza) e la traduzione dopo lo scarto, per non tradurre ciò che si butta.
7. **Identificativi** [proposto]: notizia = primi 16 caratteri dello sha1 dell'indirizzo pulito; storie `s` + 12, sotto-filoni `n` + 10.
8. **Campi in più nei formati** [proposto]: nodi con `riaperto_il`, `ch` (storia di chiusura) e `prime` (storie assegnate a un figlio quando nasce, anche se uscite dallo stato del raccoglitore); `indice.json` con `fonti_stato`. L'app li usa, il resto della sezione F è invariato.
9. **Nome raro** [proposto]: "poco frequente" vale come al massimo l'1% dei titoli dell'ultimo mese (`nome_raro_quota`), perché un numero fisso non regge con 300-500 storie al giorno.
10. **Vivaio** [proposto]: a ogni giro le storie del vivaio vengono riprovate anche sui sotto-filoni nati dopo di loro.
11. **Nomi** [proposto]: si sceglie il gruppo di parole più distintivo (maiuscole o frasi di 2-4 parole presenti in almeno 2 titoli, pesate su quanto sono rare negli altri sotto-filoni), più la parola più distintiva; i figli prendono solo la parte che li distingue dal genitore (Processo, Procura).
12. **Storia nell'app** [proposto]: al primo avvio l'app scarica gli ultimi 30 giorni (`giorni_primo_avvio`); le storie più vecchie di un filone si scaricano a richiesta con "Scaricale" (nel filone e nell'elenco completo). Conteggi e stato usano comunque i numeri del raccoglitore, così una corsia senza storie scaricate non dice "0 storie".
13. **Traduzione dal francese** [deciso dalla verifica]: `Helsinki-NLP/opus-tatoeba-fr-it`, perché `opus-mt-fr-it` non esiste su Hugging Face.
14. **Reuters** [proposto]: il raccoglitore la legge sempre; l'app la tiene spenta finché Simo non la accende in Fonti.
15. **Fogli P2 e P4** [proposto]: invece di un comando da terminale, un pulsante su GitHub (Actions > prove > Run workflow) che restituisce i CSV pronti per Excel.

## 3. Architettura in breve

16. **Repository**: `raccoglitore/` (Python: `leggi`, `modelli`, `motore`, `scrivi`, `giro`, `prove`), `app/` (sorgenti numerati `00-util` ... `80-app`, `build.js` che produce `app/dist/index.html` con script e stile in linea e CSP a impronta), `.github/workflows/`, `docs/`.
17. **Somiglianza e traduzione dietro interfacce** [fatto]: `Vettori` e `Traduttore` con realizzazione vera (sentence-transformers e OPUS-MT, solo su Actions) e di prova (parole condivise, tabella di traduzioni e temi in `test/modello-prova.json`), usata dai test e dalla simulazione.
18. **Stato privato** [fatto]: `stato/stato.json` sul ramo `dati` (notizie degli ultimi 7 giorni con vettore, storie degli ultimi 30, centri e vettori dei sotto-filoni). È pubblico come tutto il repository, ma contiene solo dati delle testate.
19. **Robustezza** [fatto]: una fonte che fallisce resta in `fonti-stato.json` e in Fonti; se manca il modello di somiglianza il giro scrive il registro, rimette in coda le notizie e pubblica com'è; se manca un modello di traduzione restano gli originali.

## 4. Prove in sessione

20. **Raccoglitore**: 22 test verdi (normalizzazione, Google News, Atom e RDF, scarti, stesso fatto in 4 lingue, traduzioni, sotto-filoni, figli, chiusura e riapertura, incerte, vivaio e sciolte, fusioni, più filoni, formati, fonte e modelli che falliscono, fogli P2 e P4).
21. **Feed finti** [fatto]: `raccoglitore/test/feed/notizie.json`, 95 voci scritte a mano da giugno al 27 novembre, trasformate da `genera.py` nel formato reale di ogni fonte (RSS 2.0, RDF per DW, Atom per Euronews, Google News per RSI, EFE, RTVE e Reuters). `simula.py` esegue 125 giri e produce `app/test/dati`.
22. **App**: 13 test verdi (motore: fermo, stati, correzioni, seguiti, Oggi, lingue, ricerca, copia; schermate in jsdom su telefono e computer).
23. **Chromium** a 360, 390 e 1440 px in chiaro e scuro, servita in locale con i dati della simulazione: console senza errori né avvisi. Contrasti dei colori del tema tutti sopra 4,5:1 (minimo 4,68 in chiaro, 5,68 in scuro).
24. **Workflow**: YAML valido, azioni verificate sulle pagine ufficiali il 27 nov 2026: checkout v7, setup-python v7, setup-node v7, cache v5, upload-pages-artifact v5, deploy-pages v5, upload-artifact v7. Python 3.13; sentence-transformers 6.3.0, transformers 5.24.1, torch 2.15.0 da PyPI.

## 5. Limiti noti

25. **Rete della sessione** [da verificare]: feed delle testate, Hugging Face e indice CPU di PyTorch non raggiungibili da qui. Nessun feed reale né modello vero è stato provato: lo faranno i primi giri (P1, P3, P4).
26. **Soglie** [da verificare]: i valori di `parametri.json` sono quelli delle istruzioni; il modello di prova non dice nulla sulla loro bontà con il modello vero. Si tarano in P2.
27. **Storie più vecchie di 30 giorni** [aperto]: scaricarle richiede i riassunti giornalieri interi, pesanti con i volumi veri. Per la 0.2 propongo un archivio per sotto-filone pubblicato dal raccoglitore.
28. **Nomi** [aperto]: sui dati finti escono nomi come "Riforma degli appalti, governo" o "Passerella Valmora"; con i titoli veri vanno guardati in P2. La rinomina locale vince sempre.
29. **Periodic Background Sync** [da verificare]: registrato dove esiste (Chrome con app installata); su iPhone si aggiorna all'apertura.
30. **Calendario di GitHub** [da verificare]: ritardi nei momenti di carico e sospensione dopo 60 giorni senza attività; il job `mantieni` aggiorna `docs/mantenimento.txt` il primo del mese.

## 6. Differenze dai mock

31. **Testata**: nuovo segno al posto di quello provvisorio.
32. **Fonti**: RSI, EFE, RTVE e Reuters mostrano "via Google News" (punto 95).
33. **Impostazioni**: interruttori "All'apertura dell'app" e "Animazione di apertura" (richieste di Simo).
34. **Filone**: riga "Le storie prima del ... non sono ancora sul dispositivo. Scaricale" quando la storia di un filone è più lunga di ciò che è stato scaricato.
35. **Dati**: i contenuti mostrati vengono dalla simulazione, non dai mock (per esempio il sotto-filone figlio si chiama "Procura" invece di "Indagini").

## 7. Prossimi passi

36. **Simo**: pubblicazione secondo la guida (`claude/scia-guida-pubblicazione.md` nel progetto), primo giro, 3 giorni di giri, fogli P2 e P4, `docs/prove.md`.
37. **0.2**: soglie tarate, correzioni dalle prove, archivio per sotto-filone (punto 27), rifiniture su telefono vero.

## 8. Punti aperti

38. **Filoni di partenza**: usati quelli del punto 16 delle istruzioni (opzione a).
39. **Segno**: (a) va bene così; (b) altre correzioni (spessore dell'inizio, pallino d'acciaio della prima storia, che ora non c'è).

## 9. Sessione di progettazione della 0.2 (27 nov 2026)

40. **Richieste di Simo** [fatto]: analizzate le 11 richieste dopo il primo uso (linee del tempo, nome e marchio, francese, nomi e doppioni dei filoni, stati, pannelli, albero per categoria, parole del filone, selezione e trascinamento, percorso doppio, categorie incoerenti). Nessuna modifica al codice della 0.1.
41. **Documenti** [fatto]: `docs/scia-0.2-istruzioni.md` (progetto completo della 0.2, con prompt e punti aperti) e `docs/scia-0.2-analisi-copia.md` (numeri e cause dalla copia del 27 nov 2026).
42. **Mock** [fatto]: `docs/mock-0.2/scia-0.2-mock.html` (computer e telefono, cliccabile, storie vere di Esteri) e `docs/mock-0.2/scia-marchio-varianti.html` (cinque varianti di nome e segno).
43. **Cause principali trovate** [fatto]: sotto-filoni nati a coppie con la prima storia sopra 0,62 e mai fusi fra filoni; nomi presi da parole qualsiasi dei titoli tradotti; 37% delle notizie da Google News senza percorso né estratto, quindi sport e programmi non filtrati; elenco dei paesi incompleto e politica estera in Politica; chiusura scattata per "hanno condannato l'attacco".
44. **Prossimo passo** [aperto]: Simo sceglie il marchio e risponde ai punti aperti 120-125 delle istruzioni 0.2, poi apre la sessione di realizzazione con il prompt del punto 110.
