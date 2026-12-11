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

## 7. Sessione dell'11 dic 2026: raggruppamenti

Analisi sullo stato vero del raccoglitore (ramo `dati`, giro dell'11 dic 2026 alle 9:44 UTC: 3.538 storie, 218 sotto-filoni), senza export. Decisioni di Simo: rifare i sotto-filoni da zero (20a), correggere sia i gruppi misti sia lo stesso fatto diviso (19c). La specifica passa a v0.7 (punti 39, 41, 45, 45 bis).

32. **Diagnosi** [fatto]: un sotto-filone di 1.373 storie nato da 78 fusioni (Garlasco, meteo, programmi radio insieme), altri cinque fra 77 e 148 storie. Cause: fusioni sui centri (il centro di un gruppo grande e misto somiglia a tutto), nomi rari in quota del totale (con 1.300 storie in 7 giorni "raro" arrivava a 39 storie), stesso nome contato in due lingue, nomi di più parole contati due volte ("Wall Street"), un nome comune o un luogo che evitava il malus.
33. **Sotto-filoni e fusioni** [fatto]: ingresso e fusioni guardano la somiglianza media con le ultime 30 storie, non il centro; si fondono due gruppi che si somigliano quasi quanto le storie di ciascuno (0,85 della coesione, mai sotto 0,43).
34. **Nomi** [fatto]: rari in numero (fino a 6 storie in 7 giorni, comuni da 30); una chiave per nome (l'ultima parola, senza i luoghi); nomi dal titolo italiano, luoghi anche dall'originale; i nomi comuni (Efe) non contano e non danno il nome al sotto-filone.
35. **Malus** [fatto]: pieno senza nomi in comune; 0,10 se da una parte non ci sono nomi rari (la cronaca senza nomi si univa per tema: "Arresti", "Natale"); 0,05 se in comune ci sono solo luoghi o nomi comuni.
36. **Ricostruzione** [fatto]: `ricostruzione.versione` in `parametri.json`; il primo giro dopo l'unione in `main` rifà il pregresso (punto 46) a giri simulati di 4 ore e ripubblica tutte le storie. L'app toglie i nodi che non sono più nell'albero.
37. **Misure** [fatto]: `giro.json` ha ora `misure` (sotto-filoni, il più grande, quelli da 2, poco coesi, coesione media, quota di storie con più fonti).
38. **Risultato sullo stato vero** [fatto]: da 218 sotto-filoni con il più grande a 1.034 storie a 240 con il più grande a 57; coesione media da 0,59 a 0,62; su 60 sotto-filoni letti a caso circa 8 mescolano fatti diversi (13%, nella copia della 0.1 circa il 38%) e circa 11 non sono notizie (18%). Le storie dentro un sotto-filone scendono da 2.306 a 1.250: le altre restano sciolte nel filone.
39. **Soglie** [proposto, da tarare]: `assegna` sicura 0,65, incerta 0,55, più filoni 0,62; `fusioni` legame_min 0,43, rapporto 0,85, stesso nome 0,45; `nomi` rari_max 6, comuni_min 30, malus_luoghi 0,05, malus_senza_nomi 0,10. Scelte sullo stato vero e sulla copia del 27 nov.
40. **Orario in alto a destra** [fatto]: è l'ora dell'ultimo giro del raccoglitore (`indice.giro`), non dell'apertura dell'app. Il flusso chiede un giro ogni 15 minuti, ma GitHub ne esegue circa 2 al giorno (35 giri dal 27 nov all'11 dic).
41. **Giri rari** [aperto]: con giri ogni 12 ore il vivaio riceve molte storie insieme e i gruppi vengono peggio; nella prova sulla copia, giri simulati di 4 ore raggruppano meglio di giri di 8, 12 o 24 ore.
42. **Gruppi per tema** [aperto]: senza nomi propri in comune, storie di tema vicino restano unite (sulla copia ricostruita, l'attacco in Kuwait entra in un gruppo sulla sicurezza con Baltico e Libano; il test della ricostruzione per questo non controlla il nome).
43. **Non notizie** [fatto con il punto 48, da verificare]: meteo ("El tiempo matinal"), notiziari ("RG 07.00", "Telecanarias"), sport e titoli come "Libertadores - EFE" passano ancora i filtri e fanno sotto-filoni: circa il 18% del campione.
44. **Storie con più fonti** [vedi punto 47]: 4,64% sullo stato dell'11 dic (obiettivo 20%).
45. **Strumenti di misura** [proposto]: gli script usati stanno nello spazio di lavoro della sessione; `giro.json` porta le misure principali, il campione da leggere va rifatto a mano.

46. **Pregresso** [fatto]: la ricostruzione ora vale per tutte le 30 giornate dello stato: toglie le storie che i filtri di oggi scarterebbero, unisce le storie dello stesso fatto, ricalcola categoria e filone, poi rifà i sotto-filoni. Sullo stato dell'11 dic: 318 storie tolte o unite (3.538 diventano 3.220), 233 sotto-filoni, il più grande con 55 storie. Su Actions il giro con la ricostruzione può durare 10-15 minuti: il limite passa da 20 a 45 minuti.
47. **Storie con più fonti** [fatto, limite]: salgono solo dal 4,64% al 4,91%. Abbassare le soglie non conviene: già fra 0,80 e 0,85 di punteggio circa una coppia su 5 unisce fatti diversi. Il limite è nelle fonti: le 9 testate raccontano spesso fatti diversi.
48. **Filtri** [fatto]: `esclusioni.json` scarta anche Libertadores, Copa Davis, Copa del Rey, fútbol, Alcaraz, Sinner, Palmeiras, telenovele RTVE (La Promesa, Valle Salvaje), Premios Ídolo, notiziari RSI (RG, SEIDISERA, date con i punti), PODCAST Reuters, "20 ans de France 24", El Tiempo, Informativo. Sullo stato dell'11 dic nessun falso positivo fra le 55 storie in più scartate.
49. **Ora nella testata** [fatto]: accanto all'ora c'è il pulsante i: "È l'ora dell'ultimo giro su GitHub..."; se il giro non è di oggi compare la data.
50. **Giri esterni** [proposto]: GitHub esegue circa 2 giri al giorno; un servizio gratuito (cron-job.org) può chiedere un giro ogni ora con un token di Simo. Il repository è pubblico, quindi i minuti di Actions non si pagano.

### Cosa fa Simo

51. **Niente da unire**: la pull request è unita in `main` e il primo giro con la ricostruzione è partito l'11 dic.
52. **Dopo il giro**: apri l'app due volte (la prima scarica il nuovo albero); i sotto-filoni vecchi spariscono, e con loro rinomine, spostamenti e unioni fatti su di essi.
53. **Giro ogni ora** (facoltativo): token e cron-job.org, come nei passi della risposta dell'11 dic; il token non va mai scritto nel repository né in chat.
54. **Dopo 2 o 3 giorni**: guarda `misure` in `dati/giro.json` e segnala 3-5 sotto-filoni sbagliati, con il nome.

## 8. Sessione dell'11 dic 2026, sera: interfaccia della 0.3 (solo progetto)

55. **Richieste registrate** [fatto]: `docs/nodo-0.3-istruzioni.md` raccoglie le richieste di Simo sull'interfaccia (albero in apertura con i rami, riquadri liberi, clic fissato, stelle ovunque, telefono a elenco, nomi node e knot messi da parte) con le scelte 26a, 27a, 28a. Nessuna modifica al codice.
56. **Mock** [fatto]: canvas "nodo - mock 0.3 albero in apertura" con la struttura nuova nella grafica attuale e cinque identità visive (Carta, Bosco, Notte, Gomitolo, Atlante), ognuna con tessera dello stile, schermata del computer interattiva e telefono interattivo, sui titoli veri dell'11 dic.
57. **Identità** [deciso]: Bosco, Notte e Gomitolo, da scegliere nelle impostazioni, ognuna con il suo segno (sezione G delle istruzioni 0.3). Mock rifatti con il grafico visibile e le combinazioni di riquadri.
58. **Prossimo passo** [aperto]: scrivere la 0.3 quando Simo dà il via.
