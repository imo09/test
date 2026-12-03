# nodo (già scia) - handoff della versione 0.2

Stato al 3 dic 2026. La 0.2 realizza `docs/scia-0.2-istruzioni.md` con le decisioni di Simo del punto M; la specifica `docs/scia-istruzioni.md` è aggiornata a v0.6 e vince sempre. Quattro pull request su `imo09/test`, tutte unite in `main` con i test verdi su GitHub: #1 documenti, #2 raccoglitore, #3 app, #4 marchio e documenti.

## 1. Cosa fa

1. **Ingresso pulito** [fatto]: `raccoglitore/esclusioni.json` e `filtri.py` scartano sport (salvo parole di cronaca seria), programmi radio e tv, titoli sotto 5 parole; tolgono prefissi (EXCLUSIVE, FACTBOX, ANSA-BOX), suffissi per fonte (" - EFE") ed emoji. Il registro conta gli scarti per motivo con 10 esempi.
2. **Luoghi** [fatto]: `raccoglitore/luoghi.json`, 247 paesi generati da CLDR con `strumenti/luoghi.py` (nomi in 5 lingue, preposizione italiana, aggettivi e città principali, voci ambigue sensibili alle maiuscole), più Italia e Ue. Ogni storia ha `dove`.
3. **Mondo e filoni per paese** [fatto]: Esteri diventa Mondo (temi: Guerra in Ucraina, Medio Oriente, Organizzazioni internazionali, Difesa e conflitti). Politica, Cronaca, Giustizia e Mondo valgono per tutti i paesi: le storie estere vanno in "Altri paesi" e poi nel filone del paese, che nasce con 3 storie in 14 giorni.
4. **Storie e sotto-filoni** [fatto]: punteggio combinato coseno più nomi rari in comune (pesati per rarità, i luoghi a metà peso), malus se una storia ha nomi rari e non ne condivide nessuno. Il vivaio nasce da gruppi, non da coppie; dopo le nascite le storie rimaste riprovano i nuovi sotto-filoni. Fusioni anche fra filoni e categorie, con `fuso_da`.
5. **Nomi** [fatto]: regole con `raccoglitore/temi.json`: "Elezioni in Spagna", "Bilancio Ue", "Emanuela Orlandi", "Processo" per un figlio. Niente verbi, niente "dell'iran".
6. **Niente stati** [fatto]: tolte chiusura, riapertura, fermo, `parole-chiusura.json`, Aspetta fino al; i dati della 0.1 si convertono da soli (Esteri in Mondo, stati in attivo).
7. **App** [fatto]: albero degli eventi fisso in cima al centro sul computer, per categoria, con scala, frecce, trascinamento nel tempo, Oggi e Riduci; sul telefono dentro la categoria e come linea del sotto-filone. Navigatore con nuovo e letto (`visti`), Tutto letto, selezione multipla, Sposta in, Unisci, trascinamento con regole e Annulla. Divisori ridimensionabili da mouse e tastiera. Percorso solo nella testata. Storie per giorno. "Unito in automatico da" con Separa. Nuova finestra delle parole. Francese tradotto.
8. **Marchio** [fatto]: nome nodo, segno generato da `app/marchio/segno.py` (tronco, nodo, due rami; lo script controlla che nessun tratto ne tocchi un altro: spazio minimo 2,27 su 64), icone SVG e PNG, testata, apertura animata, manifest.

## 2. Scelte fatte in autonomia

9. **Mondo** [proposto]: ho letto la richiesta così: le categorie sono temi validi per ogni paese; Mondo raccoglie relazioni fra paesi, guerre e ciò che non ha un tema migliore; i filoni per paese nascono da soli in Politica, Cronaca, Giustizia e Mondo. Economia, Ambiente, Salute, Scienza e Società restano solo per tema.
10. **Paese della fonte** [proposto]: se una storia non cita luoghi, vale il paese della testata (`paese` in `fonti.json`: BBC Regno Unito, EFE e RTVE Spagna, RSI Svizzera); Euronews e Reuters non ne hanno.
11. **Soglie** [proposto, da tarare]: storie 0,75 di coseno oppure 0,85 combinato; malus 0,15; nomi rari sotto il 3% delle storie, comuni dal 15%; fusioni a 0,75 di coseno fra centri, o stesso nome e 0,60, o 2 nomi rari e 0,80; `figli.min_storie` da 12 a 10. Tutte in `parametri.json`, scelte sull'insieme di prova della copia.
12. **Primo giro** [proposto]: le frequenze dei nomi contano anche le notizie del giro in corso; senza, al primo giro ogni nome sembra raro e le storie si uniscono troppo.
13. **Separa** [proposto]: funziona per le fusioni fatte da ora in poi, perché `fuso_da` ora porta l'elenco delle storie.
14. **Nuovo e letto** [proposto]: il "nuovo" conta dal primo avvio (niente decine di etichette); Oggi invece guarda le aperture, così al primo avvio mostra comunque le storie degli ultimi giorni.
15. **Telefono** [proposto]: la selezione parte dal pulsante Seleziona nei Seguiti; la pressione lunga non c'è.
16. **Chiavi interne** [proposto]: archivio, chiavi del browser e indirizzo restano `scia`, per non perdere i dati di chi usa già l'app; le copie si importano sia `scia` sia `nodo`.
17. **Test con orologio fermo** [fatto]: i test dell'app fallivano su `main` da quando la data reale ha superato quella dei dati di prova; ora l'orologio è fermo al 27 nov 2026.

## 3. Prove

18. **Raccoglitore**: 30 test verdi, fra cui i nuovi di `test/test_02.py`: scarti sul titolo, prefissi e suffissi, luoghi ambigui, filoni per paese, punteggio combinato, nomi a regole, migrazione dalla 0.1, insieme di prova dalla copia.
19. **Insieme di prova** (`raccoglitore/test/copia-2026-11-27/`, solo storie e notizie): attacco in Kuwait in un solo sotto-filone (5 storie, anche quella prima in Cronaca), bilancio Ue e de Cos in al più due, nessuna delle coppie vietate insieme. Sulla copia nascono 49 sotto-filoni con 152 storie, contro 77 coppie della 0.1.
20. **App**: 13 test verdi (motore e schermate in jsdom), Chromium a 390 e 1440 px in chiaro e scuro con i dati della simulazione, console pulita.

## 4. Limiti noti

21. **Modello vero** [da verificare]: categorie e filoni sono provati solo con il modello finto; i raggruppamenti con i vettori veri della copia. Serve la prova P2 bis (punto 99 delle istruzioni 0.2).
22. **Google News** [da verificare]: la ricerca RTVE ora è `site:rtve.es/noticias`; se non restituisce nulla, restano i filtri sul titolo.
23. **Traduzione dal francese** [da verificare]: il confronto con il passaggio dall'inglese (punto 45) non è fatto, servono i modelli su Actions.
24. **Nomi deboli** [aperto]: senza tema né nome ricorrente resta l'inizio del titolo ("Il prezzo del gas apre in rialzo"); la rinomina locale vince.
25. **Indirizzo** [aperto]: l'app si chiama nodo ma è ancora su scia.nautargo.com.

## 5. Cosa fa Simo

26. **Niente da caricare**: il codice è già su `main`; il prossimo giro di Actions usa il raccoglitore nuovo e ripubblica.
27. **Primo giro**: Actions > giro > Run workflow e aspetta che finisca anche il passo deploy-pages (10-15 minuti). Il service worker della 0.1 serviva la pagina dalla cache: la prima riapertura può mostrare ancora scia, la seconda nodo. Dalla 0.2 la pagina arriva prima dalla rete e l'app si ricarica da sola quando c'è una versione nuova [fatto].
28. **Dopo 3 giorni**: esporta una copia nuova da Dati e copia di sicurezza e allegala in una sessione: si rifà l'analisi e si tarano le soglie (prova P2 bis).
29. **Indirizzo** (facoltativo): se vuoi nodo.nautargo.com, su Aruba un record CNAME `nodo` verso `imo09.github.io` e su GitHub Settings > Pages > Custom domain; prima dimmelo, perché cambia l'origine e l'archivio del browser ripartirebbe vuoto.

## 6. Punti aperti

30. **Indirizzo**: (a) resta scia.nautargo.com; (b) passa a nodo.nautargo.com con una pagina che spiega come esportare e reimportare la copia.
31. **Pressione lunga sul telefono**: (a) basta il pulsante Seleziona; (b) aggiungerla nella prossima versione.
