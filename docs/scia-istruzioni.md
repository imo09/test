# scia - istruzioni di realizzazione (v0.5, 27/11/2026)

App **nautargo** che mette in ordine da sola le notizie serie: politica, esteri, economia, giustizia, cronaca e pochi altri ambiti. Le raccoglie dai feed aperti delle testate, le raggruppa in storie e le appende a un albero di categorie, filoni e sotto-filoni, lungo una linea del tempo.

Lettori: chi realizza (tutto il documento) e Simo (sezioni A e T, più i passi a lui indirizzati).

Legenda: **[deciso]** scelto da Simo. **[proposto]** scelta di questo documento: chi esegue la realizza così finché Simo non la cambia. **[da verificare]** da controllare sulla fonte ufficiale o con una prova prima di fissarla nel codice.

Sostituisce `scia-progetto-0.1.md` e `scia-progetto-0.2.md`. Mock: canvas "scia - mock 0.4" (computer chiaro e scuro, undici schermate telefono chiare e scure). Marchio: pagina "Il marchio di scia" e file in `marchio/` (punto 2). Prima versione: `scia-handoff-avvio.md`. I dati dei mock sono inventati.

## A. Quadro

1. **Obiettivo** [deciso]: seguire nel tempo le notizie serie, dalla politica all'economia alla cronaca. Gerarchia verso il basso (Categoria > Filone > Sotto-filone > Storia), tempo verso destra.
2. **Nome e marchio** [deciso]: scia, minuscolo, senza sottotitolo. Marchio "Cambio di corsia": pallino acciaio = prima storia, una s che cambia corsia = il filone nel tempo, pallino ottone = oggi. Segno e icone in `marchio/`, avvio animato in `marchio/avvio.html` (traccia della s, poi i pallini, poi il nome; fermo con "riduci movimento").
3. **L'app lavora da sola** [deciso]: raggruppa, assegna, crea sotto-filoni, chiude e riapre. L'utente segue, mette stelle e corregge di rado, con gesti piccoli. L'operatività umana non deve prevalere.
4. **Storia d'uso (collaudo)**: "Apro scia la mattina: leggo che 4 filoni si sono mossi. Tocco Processo, vedo la storia di ieri raccontata da 3 fonti, confronto i titoli e apro l'articolo. Senza aver creato nulla a mano, trovo già il sotto-filone nuovo della passerella crollata. In 30 secondi so a che punto sono."
5. **Destinazione** [deciso]: personale ora, pubblica dopo le prove. **Prezzo** [deciso]: gratis, senza pubblicità.
6. **Due parti**: il raccoglitore, un programma che gira su GitHub Actions ogni 15 minuti, e l'app, una web app installabile con i dati sul dispositivo. Nessun server **nautargo**.
7. **Deviazione consapevole**: il raccoglitore usa due piccoli modelli aperti, uno per la somiglianza fra frasi e uno per la traduzione. Girano sulla macchina di GitHub: nessuna API, nessun account, nessun dato dell'utente.

## B. Cosa non c'è, di proposito

8. **Niente API con chiave o a pagamento, niente IA in cloud.**
9. **Niente articoli copiati**: solo titolo, breve estratto del feed e link alla testata.
10. **Niente immagini delle testate.**
11. **Niente sport, gossip, spettacolo e cinema** [deciso], **niente commenti, classifiche dei più letti, feed basati sui clic.**
12. **Niente opinioni**: commenti, editoriali e dirette vengono scartati.
13. **Niente account, niente statistiche** nella 1.0.
14. **Niente notifiche** nella web app: arrivano con la versione nativa.
15. **Niente riassunti scritti da un'IA**: i titoli sono sempre quelli veri di una fonte.

## C. Lessico [deciso]

16. **Categoria**: il grande tema, solo ambiti seri [deciso]. Nove predefinite, ognuna con il suo colore e la sua icona (punto 103); Giustizia e Cronaca sono separate [deciso]. Seguite all'avvio: Politica, Esteri, Economia [deciso], Giustizia, Cronaca; le altre quattro stanno in Esplora con Segui. Filoni di partenza [proposto]:
    - (a) Politica: Italia, Unione europea, Regioni e comuni, Referendum ed elezioni;
    - (b) Esteri: Europa, Americhe, Medio Oriente, Africa, Asia e Pacifico, Organizzazioni internazionali, Difesa e conflitti;
    - (c) Economia: Conti pubblici e legge di bilancio, Mercati e borsa, Imprese e fusioni, Lavoro, Energia, Banche e tassi;
    - (d) Giustizia: Inchieste, Processi, Riforme della giustizia, Corti supreme e internazionali;
    - (e) Cronaca: Fatti, Incidenti e disastri, Sicurezza, Criminalità organizzata;
    - (f) Ambiente e clima: Clima, Territorio e disastri naturali, Politiche ambientali;
    - (g) Salute: Sanità pubblica, Ricerca medica, Epidemie;
    - (h) Scienza e tecnologia: Spazio, Ricerca, Digitale e intelligenza artificiale, Sicurezza informatica;
    - (i) Società e diritti: Diritti civili, Istruzione e università, Migrazioni, Demografia e welfare.
17. **Filone**: un'area dentro la categoria (Italia, Unione europea, Mercati e borsa, Inchieste).
18. **Sotto-filone**: una vicenda precisa, per esempio una singola inchiesta come Garlasco. Può contenere altri sotto-filoni (Indagini, Processo, Risarcimenti); la profondità è libera.
19. **Storia**: un episodio, cioè le notizie di più fonti sullo stesso fatto. È il pallino sulla linea del tempo.
20. **Notizia**: titolo, breve estratto e link di una fonte.
21. **Fonte**: una testata, letta attraverso i suoi feed pubblici.
22. **Seguiti**: i rami dell'albero che l'utente segue. Oggi mostra solo questi. Chi segue un ramo segue anche i sotto-filoni che vi nasceranno.
23. **Preferiti**: stella su filoni, sotto-filoni e singole storie, anche di rami non seguiti.
24. **Esplora**: l'albero intero, seguito o no.
25. **Stati**: In corso, Fermo, Concluso. Chiusura e riapertura sono automatiche [deciso]: l'evento "riaperto" segnala un concluso che riceve una storia nuova.
26. **Parole nell'interfaccia**: "storia" e "notizia" non vanno mai confuse; nei testi si parla di filoni anche per i sotto-filoni quando il livello non conta ("4 filoni si sono mossi").

## D. Architettura

27. **Percorso dei dati**: feed delle testate → raccoglitore (GitHub Actions) → file statici su GitHub Pages (`scia.nautargo.com/dati/`) → app sullo stesso sito → IndexedDB del dispositivo.
28. **Perché così**: il browser non può leggere i feed di altri siti (CORS). È come il portiere di un palazzo che non apre a chi arriva da un altro palazzo. Il raccoglitore va a prenderli e li porta "in casa" dell'app.
29. **Repository** [proposto]: `scia`, pubblico, sull'account `imo09`. I minuti di Actions sono gratuiti per i repository pubblici [da verificare]; con uno privato un giro ogni 15 minuti supererebbe la quota gratuita.

    ```
    scia/
      CLAUDE.md
      docs/                  istruzioni, prove.md, handoff
      app/src/               00-util.js ... 80-app.js, style.css
      app/font/              Newsreader, Space Grotesk, Space Mono, Poppins (woff2)
      app/build.js           unisce i sorgenti in app/dist/
      raccoglitore/
        scia_raccoglitore/   codice Python
        fonti.json
        albero-base.json     categorie e filoni di partenza con i prototipi
        parole-chiusura.json
        parametri.json
        test/
      .github/workflows/
        giro.yml             raccoglitore ogni 15 minuti e pubblicazione
        prove.yml            test del raccoglitore e dell'app a ogni modifica
    ```

30. **Pubblicazione** [proposto]: GitHub Pages con sorgente GitHub Actions. Ogni giro legge lo stato dal ramo `dati` (un solo commit, riscritto a ogni giro), lavora, riscrive `dati` e pubblica un artefatto Pages composto da `app/dist/` e `dati/`. Limiti di Pages per pubblicazioni frequenti [da verificare nella prova P3].
31. **Calendario**: `cron: "7,22,37,52 * * * *"`, lontano dai minuti di punta, più avvio a mano (`workflow_dispatch`). Un solo giro alla volta (`concurrency`).
32. **Durata**: modelli e pacchetti in `actions/cache`; obiettivo sotto 4 minuti a giro [da verificare nella prova P3].
33. **Limiti noti di GitHub**: intervallo minimo 5 minuti, ritardi nei momenti di carico, flussi programmati sospesi dopo 60 giorni senza attività nei repository pubblici [da verificare se i giri contano come attività; rimedio: un giro mensile che aggiorna un file su `main`].

## E. Raccoglitore: il giro

34. **1. Leggi**: per ogni feed di `fonti.json`, richiesta condizionale (ETag, Last-Modified), timeout 20 secondi, User-Agent `scia/1.0 (+https://scia.nautargo.com)`. Una fonte che fallisce si riprova al giro dopo; lo stato (ultima lettura riuscita, errore) finisce in `dati/fonti-stato.json`.
35. **2. Normalizza**: id = sha1 dell'indirizzo senza parametri di tracciamento (`utm_*`, `fbclid`, `gclid`). Titolo ed estratto senza HTML; estratto al massimo di 280 caratteri, tagliato a fine parola. Data in UTC. Lingua presa dal feed (campo `lingua` di `fonti.json`).
36. **3. Scarta**: notizie già viste; notizie più vecchie di 72 ore al primo passaggio; percorsi di opinione e dirette (`/opinion/`, `/opinione/`, `/commento/`, `/commenti/`, `/editoriale/`, `/analysis/`, `/blog/`, `/live/`) e di ambiti esclusi (`/sport/`, `/spettacoli/`, `/cinema/`, `/people/`, `/gossip/`); notizie fuori tema, con somiglianza sotto 0,30 rispetto a tutte le categorie o più vicine ai prototipi esclusi (sport, gossip, spettacolo) che a qualsiasi categoria.
37. **4. Traduci**: titoli ed estratti non italiani vengono tradotti in italiano con i modelli OPUS-MT (`en-it`, `fr-it`, `es-it`, `de-it`) [da verificare disponibilità e qualità di ciascuno nella prova P4]. L'originale resta sempre; la traduzione va nel campo `it`.
38. **5. Vettori**: `paraphrase-multilingual-MiniLM-L12-v2` su "titolo. estratto" in lingua originale, normalizzati e salvati in int8 (384 byte). Analogia: ogni notizia diventa un punto su una mappa dei significati, e notizie con lo stesso senso, anche in lingue diverse, finiscono vicine.
39. **6. Storie**: una notizia entra nella storia più vicina se la somiglianza con il suo centro è almeno 0,75 e l'ultima notizia della storia ha meno di 36 ore; altrimenti apre una storia nuova. Il titolo della storia è quello della notizia più vicina al centro, preferendo l'italiano; si ricalcola quando entrano notizie nuove.
40. **7. Categoria e filone**: punteggio = 0,70 per la somiglianza con i prototipi + 0,30 per l'indizio della sezione del feed (per esempio, il feed Politica di ANSA indica Politica). I prototipi stanno in `albero-base.json`: una frase descrittiva e parole guida per filone (Unione europea: Commissione europea, Parlamento europeo, Consiglio Ue, Bruxelles, Strasburgo). Per Esteri un elenco di paesi, in 5 lingue, assegna l'area. Per Economia un elenco di società quotate e indici di borsa (Nvidia, FTSE MIB, DAX e simili) aiuta Mercati e borsa e Imprese e fusioni [proposto]. I filoni di secondo livello non nascono da soli: il raccoglitore annota nel registro i gruppi che non trovano posto.
41. **8. Sotto-filone**: punteggio con ogni sotto-filone attivo = somiglianza con il suo centro, +0,05 se la storia condivide un nome raro (parola maiuscola non a inizio frase, poco frequente nell'ultimo mese).
    - (a) da 0,70 in su: assegnazione sicura;
    - (b) fra 0,62 e 0,70: incerta, con contorno tratteggiato nell'app;
    - (c) sotto 0,62: la storia va nel vivaio.
42. **Più filoni** [deciso]: la storia entra anche in ogni altro sotto-filone con punteggio di almeno 0,66, al massimo 3 in tutto, anche di categorie diverse. Esempi: un referendum sulla giustizia in Giustizia e in Politica; la legge di bilancio in Economia e in Politica; un fatto di cronaca in Cronaca e in Giustizia › Inchieste.
43. **Vivaio**: storie senza casa, per 7 giorni. Nasce un sotto-filone nuovo quando 2 storie del vivaio si somigliano (almeno 0,62) oppure quando una storia ha almeno 3 fonti. Dopo 7 giorni le altre restano "storie sciolte" del filone, visibili in Esplora.
44. **Sotto-filoni figli**: ogni domenica, un sotto-filone con almeno 12 storie viene ricontrollato con un raggruppamento gerarchico (collegamento medio, soglia 0,55). Se escono almeno 2 gruppi da 4 storie o più, nascono i figli; le storie restano anche nel genitore.
45. **Fusioni**: due sotto-filoni dello stesso filone con centri simili almeno 0,82 si fondono; l'id vecchio diventa un alias, così l'app non perde stelle e scelte.
46. **Nomi**: un sotto-filone nuovo prende il gruppo di parole maiuscole più frequente nei titoli italiani ("Porto di Levante") più la parola più distintiva (c-TF-IDF sui titoli degli ultimi 30 giorni): "Porto di Levante, appalti". Il nome si fissa dopo 3 storie; la rinomina dell'utente è locale e vince sempre.
47. **Centro**: media dei vettori delle ultime 30 storie del sotto-filone.
48. **Conclusione automatica** [deciso]: se una storia sicura contiene parole di chiusura (`parole-chiusura.json`, in IT EN FR ES DE: sentenza definitiva, condannato, assolto, archiviata, firmato, ratificato, approvata definitivamente, verdict, convicted, acquitted, signed, ratified, e così via) ed è raccontata da almeno 2 fonti, il sotto-filone diventa Concluso, con data e storia di chiusura. Se dopo la chiusura arriva una storia sicura, il sotto-filone si riapre da solo: torna In corso, con l'evento "riaperto" in Oggi. Per entrambi gli eventi c'è Annulla nell'app.
49. **9. Scrivi**: aggiorna albero, stati e file. Conserva i pezzi orari per 7 giorni e i riassunti giornalieri per 180; i nodi senza storie da 365 giorni passano ad archiviati.
50. **10. Pubblica**: riscrive il ramo `dati` e pubblica su Pages.
51. **Registro del giro**: `dati/giro.json` con ora, fonti riuscite e fallite, notizie nuove, storie, sotto-filoni nati, fusi e conclusi, durata.
52. **Parametri**: tutti in `parametri.json`. I valori di questa sezione sono di partenza e si tarano nella prova P2.

## F. Formati dei file (JSON UTF-8)

53. **`dati/indice.json`**: `{v, giro, ore:[{id, sha}], giorni:[{id, sha}], albero:{sha}, fonti:{sha}}`. Pochi kB: è l'unico file che l'app scarica a ogni controllo.
54. **`dati/ore/AAAA-MM-GGTHH.json`**: `{notizie:[...], storie:[...]}` nuove o cambiate in quell'ora. Immutabile dopo l'ora chiusa.
55. **`dati/giorni/AAAA-MM-GG.json`**: lo stesso per un giorno intero, per chi torna dopo più di 2 giorni.
56. **Notizia**: `{id, f, l, u, t, e, it:{t, e}, d}` con fonte, lingua, indirizzo, titolo, estratto, traduzione, data.
57. **Storia**: `{id, t, tl, n:[id notizie], nf, p, u, v, s:[{id, c, m}], ch}` con titolo, lingua del titolo, notizie, numero di fonti, prima e ultima data, vettore in base64, sotto-filoni con fiducia e modo ("sicura" o "incerta"), indicazione di chiusura.
58. **`dati/albero.json`**: `{nodi:[{id, tipo, nome, gen, nato, alias:[], parole:[], ns, ultima, stato, chiuso_il}]}` con tipo (categoria, filone, sotto), genitore, data di nascita, parole del filone, numero di storie. I centri restano nello stato privato del raccoglitore e l'app non li scarica.
59. **`dati/fonti.json`**: `{id, nome, lingue, feed:[{url, lingua, sezione}], tipo, valutazione:{ente, giudizio, link}, predefinita}`.
60. **Peso stimato**: 300-500 storie al giorno, circa 0,80 kB l'una con vettore, quindi circa 0,40 MB al giorno [da verificare nella prova P3].

## G. App

61. **Tecnica** [proposto]: JavaScript semplice, nessuna libreria. Un solo `index.html` più service worker, manifest, icone e font, costruito da sorgenti numerati con `build.js`, come nembo. Regola di sicurezza (CSP) senza origini esterne: tutto sta sullo stesso sito.
62. **Moduli**: `00-util`, `10-dati` (indice, pezzi, cache), `20-archivio` (IndexedDB), `30-motore` (stati, fermo, viste, correzioni; nessun accesso al DOM, provato da solo), `40-albero`, `50-icone`, `60-ui`, `70-guida` (testi), `80-app`.
63. **Archivio**: notizie, storie, nodi, scelte (seguiti, stelle, rinomine, spostamenti, tolte, attese, note), impostazioni. Le storie dei rami seguiti o con stella restano per sempre, le altre 30 giorni.
64. **Aggiornamento**: all'apertura e ogni N minuti (impostazione) scarica `indice.json`, poi solo i pezzi mancanti; dopo più di 2 giorni di assenza usa i riassunti giornalieri. Periodic Background Sync dove esiste (Chrome con app installata, frequenza decisa dal browser); su iPhone all'apertura.
65. **Fermo**: ritmo = media degli intervalli fra le ultime 10 storie; soglia = doppio del ritmo, fra 14 e 45 giorni; con meno di 3 storie, 14 giorni. Impostazione generale: Automatico, 14 o 30 giorni. Per ogni nodo: "Aspetta fino al".
66. **Stato dei genitori**: In corso se almeno un figlio è in corso; Fermo se nessuno è in corso e almeno uno è fermo; Concluso se tutti sono conclusi.
67. **Correzioni piccole** [deciso: poco invasive]:
    - (a) "Giusto" sulla storia incerta: per te diventa sicura;
    - (b) "Sposta" su una storia: scegli il nodo, o sul computer la trascini sull'esploratore;
    - (c) "Togli da qui";
    - (d) nel menu dei nodi: Rinomina, Unisci con, Sposta in, Segui o Non seguire, Nascondi, Aspetta fino al, Esporta in Markdown;
    - (e) Annulla per chiusure e riaperture automatiche, in Oggi e nel nodo.
68. **Impara dalle correzioni** (sul dispositivo): una storia nuova con somiglianza di almeno 0,75 a una che hai spostato da A a B va anche lei in B; se somiglia a una che hai tolto da A, non entra in A.
69. **Oggi**: sotto-filoni seguiti con storie nuove dall'ultima apertura, dal più recente; eventi automatici (nuovo, concluso, riaperto) in righe piccole con Annulla dove serve. Frase in cima costruita dai dati: "4 filoni si sono mossi da ieri sera", oppure "Nessuna novità dalle 08:10".
70. **Ricerca**: nei nomi dei nodi e nei titoli delle storie salvate, anche in quelli tradotti.
71. **Copia di sicurezza**: esporta in JSON (scelte, note, storie salvate); importa con Sostituisci o Unisci; promemoria se l'ultima copia ha più di 30 giorni (rischio iPhone).
72. **Esporta un sotto-filone** in Markdown, leggibile da folio.

## H. Schermate

73. **Telefono** (prove a 360 x 640 e 390 x 844): barra in basso Oggi, Seguiti, Preferiti, Esplora; in alto il logo, l'ora dell'ultimo aggiornamento e Impostazioni.
74. **Oggi**: data, frase-risposta, schede dei sotto-filoni mossi (percorso, titolo della storia, ora, fonti, stella, "nuovo", "riaperto"), righe degli eventi automatici.
75. **Seguiti**: albero seguito con filtri (Tutti, In corso, Fermi, Conclusi, stella) e "Segui altro" verso Esplora.
76. **Esplora**: ricerca, "Nati oggi" (sotto-filoni nuovi, con stella e Segui), le nove categorie con icona colorata, conteggi e stato (seguita, in parte, Segui).
77. **Preferiti**: Tutti, Filoni, Storie; storie anche di rami non seguiti, con l'etichetta "non seguito".
78. **Sotto-filone con figli**: percorso, nome, conteggi, stella, frase-risposta, corsie dei figli con fascia dell'anno e mesi, ultime storie con la data completa (al massimo 5) e "Elenco completo".
79. **Sotto-filone**: stato con pulsante i del fermo, il punto e la mia nota, storie in verticale (la più recente in alto, poi "Elenco completo"), storie incerte con le micro-azioni, parole del filone.
    - **Elenco completo** [deciso]: Storie o Notizie, dalla più recente, a gruppi di 10, 30 o 50 (predefinito 10, la scelta resta salvata); raggruppate per mese con l'anno; in fondo "10 di 16" e "Mostra le altre N". Sul computer si apre al centro, al posto della linea del tempo.
80. **Storia**: data completa, titolo, filoni a cui appartiene e Sposta, estratto con la fonte, notizie con lingua, ora, link e traduzione segnalata, Togli da qui, stella.
81. **Impostazioni**: Cerca nuove storie, Lingue, Tema, Quando è fermo, Fonti, Guida, Dati e copia di sicurezza.
82. **Fonti**: elenco con lingue, giudizio o stato di errore, interruttore; Aggiungi un feed RSS.
83. **Guida**: Le parole di scia, poi i capitoli.
84. **Computer**: tre colonne (esploratore, centro, storia scelta); sotto 1024 px il dettaglio diventa un foglio laterale, sotto 700 px vale il telefono. Scala del tempo Settimane, Mesi, Anni; l'anno è sempre scritto: fascia dell'anno sopra i mesi, date complete nelle liste.

## I. Pulsanti i e Guida

85. **Regola** [deciso]: nessuna didascalia fissa. Le spiegazioni escono da un pulsante i: nuvoletta di 1-3 righe più "Apri la Guida".
86. **Pulsanti i e testi** [proposto]:
    - (a) Seguiti: "Qui ci sono i rami che segui. I sotto-filoni che nascono dentro un ramo seguito arrivano da soli.";
    - (b) Esplora: "Tutto quello che arriva dalle fonti, già in ordine. Segui un ramo per vederlo in Oggi.";
    - (c) Preferiti: "La stella tiene a portata di mano filoni e storie, anche di rami che non segui.";
    - (d) Linea del tempo: legenda dei pallini (più grande = più fonti; vuoto = anche in altri filoni; tratteggiato = messo qui in automatico, poco sicuro; pausa = fermo; spunta = concluso);
    - (e) Fermo: "Fermo vuol dire silenzio più lungo del solito: più del doppio del suo ritmo. Non vuol dire finito.";
    - (f) Parole del filone: "scia le ricava dai titoli. Modificarle aiuta a riconoscere le storie giuste.";
    - (g) Come nasce una storia: "Notizie di fonti diverse sullo stesso fatto, raggruppate in automatico. Il titolo è sempre quello di una fonte.";
    - (h) Aggiornamento: "Le fonti si leggono ogni 15 minuti. Ad app chiusa, Android aggiorna quando può; iPhone all'apertura.";
    - (i) Lingue: "Le lingue in originale restano come sono; le altre si traducono in automatico, sempre segnalate.";
    - (j) Fonti: criteri di scelta e significato dei giudizi.
87. **Guida**: capitoli a paragrafi fissi (A cosa serve, Come funziona, Opzioni, Esempio, Attenzione):
    - (a) 01 Le parole di scia: Categoria, Filone, Sotto-filone, Storia, Notizia, Fonte, con i testi del mock;
    - (b) 02 Come scia mette in ordine le notizie;
    - (c) 03 Stati, seguiti e preferiti;
    - (d) 04 Correggere una storia;
    - (e) 05 Lingue, fonti e aggiornamento.

## J. Impostazioni (valori predefiniti)

88. **Cerca nuove storie**: 15 min, 30 min (predefinito), 1 ora, 3 ore, 6 ore, a mano.
89. **Lingue**: in originale IT, EN, FR, ES; le altre: Traduci (predefinito), Originale, Nascondi.
90. **Tema**: Automatico (predefinito), Chiaro, Scuro.
91. **Quando è fermo**: Automatico (predefinito), 14 giorni, 30 giorni.
92. **Fonti**: tutte le predefinite accese tranne Reuters.
93. **Dati**: esporta, importa, cancella tutto (con conferma dentro l'app).

## K. Fonti

94. **Criteri**: servizi pubblici e agenzie di stampa; feed pubblici e attivi; ogni testata entra solo nella lingua in cui è fonte primaria [deciso], senza le sue edizioni tradotte (niente BBC Mundo, niente France 24 in spagnolo): le stesse notizie ci sono già; giudizio di AllSides o Media Bias/Fact Check mostrato per testata, come informazione e non come filtro.
95. **Predefinite** (feed da confermare tutti nella prova P1). Dove manca un feed ufficiale si usa la ricerca Google News limitata al sito della testata [deciso], con tre cautele [da verificare in P1]: il link passa da Google, il titolo porta in coda il nome della testata (da togliere), l'estratto può mancare.

| Fonte | Lingue | Feed | Giudizio | Stato |
|---|---|---|---|---|
| ANSA | IT | ansa.it/sito/ansait_rss.xml, mondo, politica; cronaca, economia [da verificare] | MBFC bias minimo, fattualità alta | accesa |
| RSI | IT | [feed da verificare], altrimenti Google News | non trovato | accesa |
| BBC News | EN | feeds.bbci.co.uk/news/world/rss.xml, europe, politics, business | AllSides centro | accesa |
| France 24 | FR | france24.com/fr/rss | MBFC bias minimo | accesa |
| Deutsche Welle | DE, tradotta | rss.dw.com/rdf/rss-de-all | AllSides centro (fiducia bassa); MBFC centro-sinistra | accesa |
| Euronews | EN | euronews.com/rss | MBFC centro-sinistra | accesa |
| EFE | ES | [feed da verificare], altrimenti Google News | MBFC bias minimo, fattualità alta | accesa |
| RTVE | ES | [feed da verificare], altrimenti Google News | non trovato | accesa |
| Reuters | EN | solo via ricerca Google News RSS | AllSides centro | spenta, facoltativa [deciso] |

96. **Riserva**: tagesschau, Deutschlandfunk, dpa (DE, MBFC bias minimo) [feed da verificare]; SWI swissinfo esce: al suo posto RSI, che nasce in italiano.
97. **Aggiungere una fonte** (versione personale) [proposto]: una riga in `raccoglitore/fonti.json` dal sito di GitHub; l'app ha un pulsante che apre la guida passo per passo. In versione pubblica diventa "Proponi una fonte".

## L. Lingue

98. **In originale** [deciso]: IT, EN, FR, ES. **Le altre** [deciso]: tradotte in italiano, oppure lasciate in originale o nascoste, a scelta.
99. **Segnalazione**: etichetta "DE tradotto" e titolo originale a un tocco; attributo `lang` sui titoli per i lettori di schermo.

## M. Aspetto

100. **Palette** (stessi ruoli nei due temi):

| Ruolo | Chiaro | Scuro |
|---|---|---|
| Fondo pagina | #E9EDEC | #0A1620 |
| Carta | #F9FBFA | #0E1D2A |
| Campo | #FFFFFF | #13263A |
| Linea | #D3DBDA | #22384A |
| Testo | #0E1D2A | #E9EDEC |
| Testo secondario | #586B7B | #9FB0BD |
| In corso (pallino, testo, fondo) | #2F9184, #1F6B60, #DDEEEA | #3FA597, #6CC3B6, #143A37 |
| Ottone (azioni, fermo) | #C99A4E, testo #7A5720, fondo #F3E8D5 | #E8A867, testo #E8A867, fondo #3A2E1C |
| Concluso | #586B7B | #8597A6 |
| Problema | #B4544A | #E0857A |

101. **Caratteri** [deciso: più da lettura]: Newsreader per i contenuti (titoli, storie, frasi-risposta, estratti, note), Space Grotesk per l'interfaccia, Space Mono per date e ore, Poppins 600 per il nome. Tutti con licenza OFL e incorporati come woff2, senza richieste esterne.
102. **Misure**: titoli di schermata 32 px, nome del sotto-filone 28 px, titoli delle storie 17-18 px, testo dell'interfaccia 13-15 px, etichette almeno 12 px.
103. **Icone** (a tratto, 24 px di griglia). Le categorie hanno un quadratino colorato con l'icona, perché il tema si riconosca a colpo d'occhio [deciso]; i colori servono solo alle categorie, gli stati restano verderame, ottone e acciaio. Contrasto del segno sul suo fondo almeno 4,5:1 nei due temi.

| Categoria | Icona | Chiaro (fondo, segno) | Scuro (fondo, segno) |
|---|---|---|---|
| Politica | colonnato | #DDE7F3, #2F5A8A | #1B2D45, #9DBDE3 |
| Esteri | globo | #E4E3F6, #4E4AA0 | #25244A, #ACA9EA |
| Economia | grafico che sale | #E9EDD5, #5E6B1F | #2B3115, #C3CF8A |
| Giustizia | bilancia | #EFE3F2, #74407F | #33203A, #D3A9DD |
| Cronaca | segnaposto | #F6E1EA, #9A3B5F | #3F1B2A, #E9A3BE |
| Ambiente e clima | foglia | #DCEEE2, #2E6B45 | #16321F, #8FD0A6 |
| Salute | croce | #D8EDF5, #1C6E8F | #0F3140, #8CCDE6 |
| Scienza e tecnologia | chip | #F0E5DA, #7A5230 | #3A2817, #DDB48E |
| Società e diritti | persone | #E3E7EB, #4A5866 | #222B33, #B3C0CC |

Altre icone: filone ramo, storia strati, notizia giornale, fonte segnale RSS, data calendario, ora orologio, stella, Oggi linea del polso, Esplora bussola, sposta freccia, togli meno, fine bandiera, riaperto freccia circolare, traduzione, informazioni.
104. **Stati a vista**: pallino pieno verderame = in corso; pausa ottone = fermo; spunta acciaio = concluso; pallino vuoto = anche in altri filoni; contorno tratteggiato = incerta. Sempre con la parola accanto.
105. **Movimento**: minimo (comparsa delle liste, apertura della nuvoletta); tutto spento con "riduci movimento".
106. **Accessibilità**: contrasto di almeno 4,5:1 in entrambi i temi; bersagli di almeno 44 px (le micro-azioni da 32 px hanno un'area di tocco di 44); pulsanti veri con etichette; `aria-current` sulla voce attiva.
107. **Testi**: italiano; mai lineetta lunga né punto mediano; date "25 nov 2026", ore a 24 ore.

## N. Diritti e privacy

108. **Estratti e link**: l'art. 43-bis LdA esclude collegamenti, singole parole, estratti molto brevi e usi privati non commerciali di singoli utenti. Prima della versione pubblica: estratto ridotto a 1-2 righe, nessuna immagine, verifica con un professionista.
109. **Privacy**: scelte, note e stelle non lasciano mai il dispositivo. Il raccoglitore non sa chi usa l'app.

## O. Prove tecniche (fase successiva) [deciso]

110. **P1, Feed**: raccoglitore minimo che legge tutte le fonti per 3 giorni. Misura: feed vivi, voci al giorno, presenza di estratti e date, indirizzi da verificare (ANSA cronaca ed economia, RSI, EFE, RTVE) e qualità della strada Google News.
111. **P2, Motore**: sugli stessi 3 giorni, storie e assegnazioni. Simo controlla in un foglio 50 storie e 100 assegnazioni. Obiettivi [proposto]: storie corrette almeno al 90%, assegnazioni sicure corrette almeno al 90%, incerte non oltre il 15%. Si tarano le soglie di `parametri.json`.
112. **P3, Pubblicazione**: durata reale del giro, ritardi del calendario, peso dei file al giorno, comportamento di Pages.
113. **P4, Traduzione**: 100 titoli per lingua (EN, FR, ES, DE), voto di Simo da 1 a 3, tempo per titolo.
114. **Esito**: `docs/prove.md` con 3 righe per prova (cosa funziona, cosa no, decisione) e i parametri tarati. Se una prova fallisce non si aggira con trucchi: si propone l'alternativa e si aspetta Simo.

## P. Sessioni e criteri "fatto quando"

115. **0.1, prima versione** [deciso]: raccoglitore, workflow e app completi in una sola chat, provati in sessione con feed finti e modelli finti (`scia-handoff-avvio.md`).
116. **Pubblicazione**: Simo carica il pacchetto; i primi giri veri fanno da prove P1, P3 e P4; P2 con il foglio di controllo.
117. **0.2**: soglie tarate, correzioni dalle prove, rifiniture su telefono vero.
118. **Dopo**: versioni successive per backlog, come le altre app nautargo.
119. **Riserva**: se la prima chat non basta, si consegna prima un pacchetto con raccoglitore e workflow, poi l'app.
120. **Ordine interno della 0.1**: verifica versioni e rete, raccoglitore, workflow, guscio dell'app, schermate telefono, computer, verifica finale.
121. **Fonte di verità**: questa specifica; l'handoff dice solo cosa fare in quella chat e in che ordine.
122. **Pubblicazione 1.0** su scia.nautargo.com quando valgono i criteri del punto 123.
123. **Fatto quando (1.0)**:
    - (a) la storia d'uso del punto 4 riesce per 5 mattine di fila;
    - (b) 7 giorni di giri senza buchi oltre i ritardi di GitHub;
    - (c) nessuna fonte silenziosa: ogni errore è visibile in Fonti;
    - (d) tema chiaro e scuro senza contrasti sotto 4,5:1;
    - (e) dopo una correzione, la storia simile successiva va al posto giusto;
    - (f) backup esportato e reimportato con Unisci senza doppioni.

## Q. Test

124. **Raccoglitore**: test con dati finti per normalizzazione, scarti, storie, assegnazione, vivaio, figli, fusioni, nomi e chiusura.
125. **App**: test del motore (fermo, stati dei genitori, correzioni), test delle schermate in jsdom, verifica in Chromium a 360, 390 e 1440 px in chiaro e scuro. Nessuna regressione fra una versione e l'altra.

## R. Contenuto di CLAUDE.md

126. Regole per chi esegue:
    - (a) leggere `docs/scia-istruzioni.md` e l'ultimo handoff prima di ogni sessione;
    - (b) fare solo ciò che la sessione chiede, nessuna modifica non sollecitata;
    - (c) a parità di risultato, la soluzione con meno codice;
    - (d) nessuna soglia nel codice: tutto in `parametri.json`;
    - (e) `30-motore` senza DOM; il raccoglitore senza dati dell'utente;
    - (f) nessuna libreria nell'app, nessuna chiave nel codice o nei commit;
    - (g) testi in italiano, senza lineetta lunga né punto mediano;
    - (h) test verdi prima di ogni commit su `main`;
    - (i) a fine sessione aggiornare l'handoff (etichette [fatto], [deciso], [proposto], [aperto], [da verificare]) e dire a Simo, per passi numerati, cosa deve fare lui.

## S. Prompt di avvio

Il prompt della prima versione è nella sezione 10 di `scia-handoff-avvio.md`.

## T. Cosa fa Simo

127. **Repository**: crea su GitHub il repository pubblico `scia` con README e collegalo allo strumento che esegue.
128. **Documenti**: carica questo file in `docs/scia-istruzioni.md`.
129. **Pages**: Settings > Pages > Source: GitHub Actions.
130. **Dominio**: su Aruba aggiungi un record CNAME `scia` che punta a `imo09.github.io`; su GitHub, Settings > Pages > Custom domain: `scia.nautargo.com`, poi spunta Enforce HTTPS [da verificare i nomi delle voci].
131. **Primo giro**: Actions > giro > Run workflow; controlla `scia.nautargo.com/dati/giro.json`.
132. **Prova P2**: compila il foglio di controllo che riceverai (giusto, sbagliato, dubbio).

## U. Rischi

133. **Raggruppamento impreciso**: storie spezzate o mescolate. Rimedio: soglie tarate in P2, marcatore incerto, correzioni che insegnano.
134. **Troppi sotto-filoni**: albero rumoroso. Rimedio: vivaio di 7 giorni, minimo 2 storie o 3 fonti, fusioni automatiche.
135. **Nomi goffi**: rimedio rinomina locale; il nome si fissa dopo 3 storie.
136. **Feed che cambiano o spariscono**: rimedio stato delle fonti visibile, P1 ripetibile.
137. **Limiti e ritardi di GitHub**: rimedio orari fuori dai minuti di punta, giro di mantenimento, nessuna promessa di tempo reale.
138. **Peso dei modelli e durata del giro**: rimedio cache e modelli quantizzati se serve.
139. **Diritti**: rimedio estratti brevi, nessuna immagine, verifica prima del pubblico.
140. **iPhone che svuota l'archivio**: rimedio promemoria di backup.

## V. Punti aperti

141. **Filoni di partenza**: (a) quelli proposti al punto 16, usati se non arriva altra indicazione; (b) li correggi tu.

## Fonti

- Reuters senza feed ufficiale: https://feeder.co/knowledge-base/rss-content/reuters-rss-feeds/
- BBC feed: https://feeder.co/knowledge-base/rss-content/bbc-rss-feeds/
- DW feed: https://feeder.co/ro/discover/site/dw.com
- France 24 feed: https://feeder.co/it/discover/fc5bfef4bb/en-rss
- ANSA feed: https://feeder.co/discover/site/ansa.it
- Euronews feed: https://rss.feedspot.com/euronews_rss_feeds/
- AllSides Reuters: https://allsides.com/news-source/reuters
- AllSides grafico v10: https://www.allsides.com/blog/brand-new-allsides-media-bias-chart-ahead-2024-election-version-10
- AllSides DW: https://www.allsides.com/news-source/deutsche-welle-media-bias
- MBFC DW, France 24, Euronews: https://mediabiasfactcheck.com/dw-news , https://mediabiasfactcheck.com/2019/12/20/daily-source-bias-check-france24/ , https://mediabiasfactcheck.com/euronews
- MBFC ANSA ed EFE: https://mediabiasfactcheck.com/agenzia-nazionale-stampa-associata-ansa/ , https://mediabiasfactcheck.com/agencia-efe-bias-and-credibility/
- Modello di somiglianza: https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2
- Traduzione OPUS-MT: https://huggingface.co/Helsinki-NLP/opus-mt-de-it
- Newsreader: https://productiontype.com/family/newsreader , https://github.com/productiontype/Newsreader
- GitHub Actions, calendario: https://cronuru.com/guides/github-actions-scheduled-workflows
- Periodic Background Sync: https://developer.chrome.com/docs/capabilities/periodic-background-sync
- Art. 43-bis LdA: https://www.avvocato.it/?p=389871
