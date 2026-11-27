# scia - analisi della copia del 27 nov 2026

Analisi della copia di sicurezza esportata dall'app 0.1 il 27 nov 2026 alle 15:51 (`scia-copia-2026-11-27.json`), fatta per la progettazione della 0.2. Serve a chi realizza la 0.2 (sezioni C e G di `scia-0.2-istruzioni.md`) e a Simo per capire perché l'albero sembra disordinato.

Legenda: **[misurato]** numero contato sulla copia. **[lettura]** giudizio fatto leggendo i titoli, approssimato. **[causa]** motivo trovato nel codice della 0.1.

## A. Cosa contiene la copia

1. **Contenuto** [misurato]: 482 storie e 558 notizie, dal 24 nov 2026 15:26 al 27 nov 2026 14:57 (ora italiana). Nessun nodo dell'albero: i nomi dei filoni vengono dalle schermate di Simo, le appartenenze dal campo `s` delle storie. Ogni storia porta il suo vettore, quindi le somiglianze si possono ricalcolare.
2. **Fonti** [misurato]: ANSA 236, EFE 79, RTVE 67, BBC News 42, RSI 30, Deutsche Welle 28, Reuters 28, Euronews 27, France 24 21.
3. **Lingue** [misurato]: IT 266, ES 146, EN 97, DE 28, FR 21. Tutte le notizie non italiane hanno la traduzione nel campo `it`.
4. **Impostazioni** [misurato]: lingue in originale IT, EN, FR, ES (il predefinito): per questo il francese compare in originale anche se la traduzione c'è.
5. **Strumenti usati**: script Python sul file (conteggi, coseno fra i vettori int8, prova di raggruppamento con nomi propri). Gli script stanno nello spazio di lavoro della sessione, non nel repository; la sezione G dice come rifarli come test.

## B. Storie: lo stesso fatto resta diviso

6. **Una sola fonte** [misurato]: 468 storie su 482 (97,10%) hanno 1 fonte, 13 ne hanno 2, 1 ne ha 4. La promessa "una storia raccontata da 3 fonti" non si vede quasi mai.
7. **Somiglianza fra fonti** [misurato]: lo stesso fatto in lingue diverse sta fra 0,60 e 0,77 di coseno (de Cos alla Bce: RTVE ed EFE 0,77; bilancio Ue: BBC ed EFE 0,76), spesso sotto la soglia di 0,75. Coppie di storie distinte entro 36 ore: 8 sopra 0,75, 38 sopra 0,70.
8. **Doppioni della stessa fonte** [lettura]: ANSA pubblica lo stesso fatto con due titoli diversi ("Temu si adegua alle norme Ue" e "Temu si piega alla Ue"; "Jindal rilancia l'offerta per l'ex Ilva" e "Jindal rilancia sull'ex Ilva"; le due versioni sul pentito Contorno; le due sul Black Friday di Confcom). Restano storie separate.
9. **Causa** [causa]: il vettore è fatto su "titolo. estratto" in lingua originale; per le fonti via Google News l'estratto manca (vedi punto 20), quindi si confrontano titoli brevi in lingue diverse. La soglia unica di 0,75 non distingue un titolo riformulato da un altro fatto.

## C. Sotto-filoni: coppie a caso e doppioni

10. **Tutti di 2 storie** [misurato]: 77 sotto-filoni, ognuno con esattamente 2 storie; nessuna storia è entrata dopo la nascita. 328 storie stanno nel vivaio, 154 sono "sicure" (cioè le 77 coppie), nessuna è "incerta".
11. **Fiducia finta** [misurato]: la fiducia delle storie nei sotto-filoni va da 0,90 a 0,99 anche per coppie sbagliate. È un effetto del calcolo: con 2 sole storie la somiglianza di ciascuna con il centro vale la radice di (1 + s) / 2, quindi una coppia a 0,62 dà 0,90.
12. **Somiglianza delle coppie** [misurato]: minima 0,62, mediana 0,67, massima 0,96. Coppie sbagliate stanno fra 0,62 e 0,74, cioè nella stessa fascia di coppie giuste: San Siro e un rapimento in Colombia 0,64; Garlasco e il timbro di Poste 0,67; allerta meteo e sondaggio sui sindaci 0,74; "Grigioni sera" e "El tiempo" 0,63.
13. **Bilancio delle 77 coppie** [lettura]: circa 15 coppie di fatti diversi senza nulla in comune; circa 14 coppie di non notizie (programmi radio e tv, meteo, sport); circa 48 coppie sensate, che però raccontano solo una trentina di vicende, perché 17 sono doppioni: elezioni in Spagna 8 sotto-filoni, bilancio Ue 5, De Gennaro 3, de Cos alla Bce 2, attacco in Kuwait 2, naufragio a Ibiza 2, tempesta negli Stati Uniti 2. Le coppie di fatti diversi, da usare come coppie vietate nell'insieme di prova:
    - (a) Senato, fiducia sul decreto ex Ilva + Camera, decreto scuola;
    - (b) Confapi, fatturato delle pmi + Confcom, Black Friday;
    - (c) San Siro, la Cassazione restituisce telefoni + rapimento in un supermercato in Colombia;
    - (d) Mar Baltico e Mediterraneo, guerra in Ucraina + misure di sicurezza per i militari italiani in Libia;
    - (e) Sánchez su de Cos + Sheinbaum sulla relazione fra Messico e Spagna;
    - (f) possibili elezioni in Venezuela nel 2027 + elezioni generali in Spagna;
    - (g) anziana morta dopo uno scippo a Torino + Chiara Tramontano su Giulia;
    - (h) accoltella un giovane alla gola + arresto in Cantabria per l'omicidio di Bullas;
    - (i) allerta arancione in Emilia-Romagna e Lazio + Youtrend sui sindaci;
    - (j) timbro di Poste contro la violenza sulle donne + Garlasco, Alberto Stasi;
    - (k) ergastolo al killer del capotreno + "Io annientata, la violenza non è solo esser picchiate";
    - (l) Anm contro Meloni + Sasso e Ascani in Aula;
    - (m) EssilorLuxottica, azionariato dei dipendenti + Cappellano sulla continuità produttiva;
    - (n) riesame a Caltanissetta + protezione al pentito Contorno;
    - (o) il Papa sulle guerre + il Papa sulla Cop31.
14. **Il caso Kuwait** [misurato]: "Kuwait, attacco" (Iran nega gli attacchi; italiani feriti) e "Tajani dell'iran" (le due dichiarazioni di Tajani) sono due sotto-filoni distinti dello stesso fatto in Esteri › Medio Oriente; "Saccoccio e Lo Russo, chi erano i due tecnici morti in Kuwait" è finita in Cronaca › Criminalità organizzata. Somiglianze fra le 4 storie: da 0,43 a 0,75.
15. **Causa delle coppie** [causa]: `vivaio()` prende la prima storia sopra 0,62 (non la migliore), forma solo coppie e le segna come usate; tutto nello stesso giro. Al primo giro tutte le storie arrivano insieme e il vivaio le accoppia a due a due. Non c'è nessun controllo sui nomi propri in comune.
16. **Causa dei doppioni** [causa]: le fusioni chiedono lo stesso genitore e centri simili almeno 0,82. I centri delle coppie sullo stesso fatto stanno fra 0,65 e 0,75: nessuna fusione scatta, e mai fra categorie diverse.
17. **Prova con i nomi propri** [misurato]: sugli stessi vettori, aggiungendo 0,12 per ogni nome proprio raro in comune (al massimo 2) e togliendo 0,10 se non ce n'è nessuno, con raggruppamento a collegamento medio e soglia 0,62, escono 53 gruppi da 2 o più storie (158 storie in tutto). Fra questi: bilancio Ue 11 storie in un gruppo, elezioni in Spagna 9 più 4, De Gennaro 7, El Hierro 6, de Cos alla Bce 6, attacco in Kuwait 5 (compresa la storia dei tecnici morti), Med Emre a Ibiza 4, tempesta negli Stati Uniti 4. Restano errori dove il nome in comune è troppo generico (Messico e Spagna; tre partite con "Spagna" ed "Europa"; tre storie con "Papa"): servono un elenco di nomi troppo comuni e il filtro dello sport.

## D. Nomi dei sotto-filoni

18. **Nomi dalle schermate** [misurato]: "Tajani dell'iran", "Vertice dell'UE, aggrappano", "Cassazione Colombia", "Kuwait, attacco", "Voto l'ultimo", "Sanchez, av…", "Critiche FACTBOX", "Partito cent…", "Abbiamo alc…", "Amnesty dis…", "Coesione C…", "Ue, alto", "Decreto ap…", "Ascani Assa…", "Baltico innal…", "Estremadur…", "MESI notizia…", "Aperto corpo", "Conto infor…", "Basket Fem…", "Pallamano b…".
19. **Causa** [causa]: `_nomina()` sceglie le frasi più distintive fra i titoli tradotti, ma con 2 soli titoli ogni parola è "distintiva": entrano verbi ("aggrappano", "abbiamo"), forme con l'apostrofo minuscole ("dell'iran"), parole di servizio di Reuters ("FACTBOX"), parole tradotte da nomi di programmi ("Cuerpo abierto" diventa "Aperto corpo"). Le "parole del filone" vengono dallo stesso calcolo, per questo sono "tajani, dell'iran, famiglie, invitiamo".

## E. Ingresso: cosa entra e non dovrebbe

20. **Google News** [misurato]: 204 notizie su 558 (36,56%) arrivano da Google News (EFE 79, RTVE 67, RSI 30, Reuters 28). Il link è opaco (`news.google.com/rss/articles/...`), quindi i filtri sui percorsi (`/sport/`, `/deportes/`, `/live/`, `/opinion/`) non vedono nulla. Mancano gli estratti di tutte le notizie RTVE, RSI e Reuters (125) e di altre 14.
21. **Programmi e servizi** [misurato]: 20 titoli sotto le 5 parole (RTVE 13, RSI 6, ANSA 1: "L'informatiu", "MEDIODÍA EN RNE", "España", "Noticias Murcia", "El tiempo", "Cuerpo abierto", "Frente Amplio", "Grigioni sera", "Radiogiornale", "Notiziario", "#AccadeOggi"); 30 titoli con schemi da programma o diretta ("en directo", "Episodio 955 | Ver ahora", "(3./5)", date come "26/11/2026", "Sorteo de la BonoLoto", "Ultimo bollettino di notizie").
22. **Sport** [lettura]: entrano dirette e partite RTVE (pallamano, waterpolo, basket, sorteggio Eurocopa), EFE (Real Madrid, Marc Márquez, Davis, Guardiola), RSI (Barça, Svizzera-Slovacchia, Juventus), DW (Formula 1 in Qatar, Mondiali in Brasile). Finiscono in filoni a caso: Economia › Banche e tassi, Esteri › Difesa e conflitti, Politica › Unione europea.
23. **Suffissi e prefissi** [misurato]: 74 titoli EFE su 79 tengono " - EFE" in coda, anche nella traduzione; restano "EXCLUSIVE:", "FACTBOX", "Watch:", ">ANSA-BOX/", "ANSA Newsroom |" e un'emoji in un titolo RTVE.

## F. Categorie e filoni

24. **Africa con l'Albania** [misurato]: in Esteri › Africa ci sono 10 storie, fra cui "perché 600.000 albanesi emigrano" (DW), "Haiti conferma la missione salvadoregna" (ANSA) e "Leone nelle parrocchie romane" (il Papa). L'Albania e Haiti non sono nell'elenco dei paesi, quindi decide solo la somiglianza col prototipo, che è debole.
25. **Elenco dei paesi incompleto** [causa]: `albero-base.json`, chiave `aree`, ha circa 60 paesi. Mancano fra gli altri Albania, Kosovo, Serbia, Kuwait, Haiti, Senegal, Uganda, Guinea-Bissau, Bangladesh, Thailandia, Armenia, Georgia, Nuova Zelanda, Perù, Ecuador, El Salvador, Paraguay, Costa Rica.
26. **Parole ambigue** [causa]: i paesi si cercano senza maiuscole: "Mali" coincide con "mali", "Turkey" con il tacchino. Due storie sul Ringraziamento ("tacchini del Ringraziamento", "rimbalzo del tacchino morto") sono in Esteri › Medio Oriente.
27. **Politica estera in Politica** [lettura]: in Politica › Italia ci sono almeno 8 storie sulle elezioni spagnole, una sulle primarie dei Democratici statunitensi, varie storie della politica britannica (BBC); in Politica › Referendum ed elezioni le elezioni in Nuova Zelanda e un difetto del sito elettorale indiano.
28. **Causa** [causa]: il prototipo di Politica ("governo, parlamento, partiti, leggi ed elezioni") vale per ogni paese; l'indizio di sezione aggiunge 0,30 a Politica anche per il feed politics della BBC, che parla del Regno Unito. Nessuna regola dice che Politica è la politica italiana ed europea.
29. **Filoni pattumiera** [misurato]: Cronaca › Criminalità organizzata ha 27 storie, quasi tutte estranee alla criminalità organizzata (un festival musicale, il nuovo vescovo di Lugano, un chatbot, le origini toscane del padre di Dario Amodei, il trapper Baby Gang). Giustizia › Inchieste contiene due storie sul Black Friday e "Attualità e archetipi di Pinocchio".
30. **Causa** [causa]: la soglia dei fuori tema è 0,30 e dentro la categoria vince comunque il filone più vicino, anche se lontano. Il punteggio del filone non viene salvato nelle storie del vivaio (`c` vale 0), quindi non si può tarare dalla copia.

## G. Stati

31. **Chiusura sbagliata** [misurato]: l'unico sotto-filone concluso è "Kuwait, attacco". La storia "Iran nega attacchi al Kuwait" ha 2 fonti; la traduzione dell'estratto di Euronews dice "Arabia Saudita, Bahrein, Qatar e Emirati Arabi Uniti hanno condannato l'attacco": "condannato" è nelle parole di chiusura. Condannare un attacco non chiude una vicenda.
32. **In corso ovunque** [misurato]: con 3 giorni di dati tutti gli altri 76 sotto-filoni sono "In corso"; la parola non distingue nulla.

## H. Traduzione

33. **Qualità** [lettura]: oltre al francese in originale per impostazione (punto 4), si vedono errori da tenere per la prova P4: "drone strike" tradotto "sciopero dei droni", "Kenyan" non tradotto, "l'ebdo" per "l'hebdo", "Von der Legen", "Luxon scrambles".

## I. Cosa ne segue per la 0.2

34. **Ingresso**: filtri sul titolo (sport, programmi, titoli corti, prefissi e suffissi) e query Google News limitate alle sezioni di notizie.
35. **Storie ed eventi**: punteggio che somma coseno e nomi propri rari in comune; nascita degli eventi per raggruppamento del vivaio, non a coppie; fusioni anche fra filoni e categorie.
36. **Nomi**: tema più luogo, con elenchi controllati; mai verbi né parole spezzate.
37. **Categorie**: elenco completo dei paesi con parole ambigue sensibili alle maiuscole; la politica di un paese estero va in Esteri; soglia minima di filone.
38. **Stati**: tolti dall'interfaccia e dal raccoglitore.
39. **Misure da conservare**: punteggio del filone sempre salvato; la copia di oggi diventa un insieme di prova (sezione G delle istruzioni) per verificare ogni modifica sugli stessi dati.
